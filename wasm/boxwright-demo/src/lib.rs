//! Runs a Boxwright level model and the project's own Sokoban solver in one WASM module.
//!
//! The model is the 20M decoder from boxwright/model.py: RMSNorm, QK-norm, SwiGLU and
//! 2D axial RoPE where queries sit on the cell they are about to predict. Weights arrive
//! as 5-bit groups (see export.py), are widened to int8 on load, and are multiplied with
//! 14-bit activations, so nearly all the rounding error is in the download format.
//!
//! Plain C ABI, one model per instance: a worker owns one of these.

use core::arch::wasm32::*;
use std::cell::RefCell;

const D: usize = 384;
const LAYERS: usize = 12;
const HEADS: usize = 6;
const HD: usize = D / HEADS;
const FF: usize = 1024;
const VOCAB: usize = 21;
const SEQ: usize = 103;
const GROUP: usize = 32;
const ROPE_BASE: f32 = 100.0;
const SIZE: i32 = 10;
const TILES: &[u8; 7] = b"# @$.*+";
const BOS: usize = 8;
const BUCKET0: usize = 11;

/// Row-major int8 matrix with one scale per row.
struct Matrix {
    rows: usize,
    cols: usize,
    w: Vec<i8>,
    scale: Vec<f32>,
}

struct Block {
    attn_norm: Vec<f32>,
    q_norm: Vec<f32>,
    k_norm: Vec<f32>,
    mlp_norm: Vec<f32>,
    qkv: Matrix,
    proj: Matrix,
    gate_up: Matrix,
    down: Matrix,
}

struct Model {
    embed: Vec<f32>,
    head: Vec<f32>,
    norm: Vec<f32>,
    blocks: Vec<Block>,
    // (cos, sin) per sequence index
    q_rope: Vec<[f32; HD]>,
    k_rope: Vec<[f32; HD]>,
}

struct State {
    model: Model,
    /// [layer][head][position][HD], keys then values
    keys: Vec<f32>,
    vals: Vec<f32>,
    pos: usize,
    logits: [f32; VOCAB],
    rng: u64,
    out: Vec<u8>,
}

thread_local! {
    static STATE: RefCell<Option<State>> = const { RefCell::new(None) };
    static RESULT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
}

struct Reader<'a>(&'a [u8]);

impl Reader<'_> {
    fn bytes(&mut self, n: usize) -> &[u8] {
        let (a, b) = self.0.split_at(n);
        self.0 = b;
        a
    }

    fn floats(&mut self, n: usize) -> Vec<f32> {
        self.bytes(4 * n).chunks_exact(4).map(|c| f32::from_le_bytes(c.try_into().unwrap())).collect()
    }

    /// Row maxima (f32), group scales (u8, relative to the row maximum), then 5-bit values.
    fn matrix(&mut self, rows: usize, cols: usize) -> Matrix {
        let groups = cols / GROUP;
        let row_max = self.floats(rows);
        let rel = self.bytes(rows * groups).to_vec();
        let packed = self.bytes(rows * groups * 20);
        let mut w = vec![0i8; rows * cols];
        for g in 0..rows * groups {
            // group step in units of the row's int8 step
            let step = rel[g] as f32 / 255.0 / 15.0 * 127.0;
            let src = &packed[g * 20..g * 20 + 20];
            for i in 0..GROUP {
                let bit = i * 5;
                let lo = src[bit / 8] as u16;
                let hi = if bit / 8 + 1 < 20 { src[bit / 8 + 1] as u16 } else { 0 };
                let v = ((lo | hi << 8) >> (bit % 8) & 31) as i32 - 16;
                w[g * GROUP + i] = (v as f32 * step).round().clamp(-127.0, 127.0) as i8;
            }
        }
        Matrix { rows, cols, w, scale: row_max.iter().map(|m| m / 127.0).collect() }
    }
}

fn cell(j: usize) -> (i32, i32) {
    match j {
        0 | 1 => (-1, -1),
        2..=101 => ((j as i32 - 2) / SIZE, (j as i32 - 2) % SIZE),
        102 => (SIZE, 0),
        _ => (SIZE, 1),
    }
}

fn rope((row, col): (i32, i32)) -> [f32; HD] {
    let half = HD / 2;
    let axis = half / 2;
    let mut t = [0.0; HD];
    for i in 0..half {
        let p = if i < axis { row } else { col } as f32;
        let a = p * ROPE_BASE.powf(-((i % axis) as f32) / axis as f32);
        t[i] = a.cos();
        t[half + i] = a.sin();
    }
    t
}

fn rotate(x: &mut [f32], t: &[f32; HD]) {
    let half = HD / 2;
    for i in 0..half {
        let (a, b, c, s) = (x[i], x[half + i], t[i], t[half + i]);
        x[i] = a * c - b * s;
        x[half + i] = a * s + b * c;
    }
}

fn sum4(v: v128) -> f32 {
    f32x4_extract_lane::<0>(v) + f32x4_extract_lane::<1>(v) + f32x4_extract_lane::<2>(v) + f32x4_extract_lane::<3>(v)
}

fn dot(a: &[f32], b: &[f32]) -> f32 {
    assert!(a.len() == b.len() && a.len() % 4 == 0);
    let mut acc = f32x4_splat(0.0);
    for i in (0..a.len()).step_by(4) {
        // SAFETY: i + 4 <= len for both slices, checked above; v128_load is unaligned.
        unsafe {
            let x = v128_load(a.as_ptr().add(i) as *const v128);
            let y = v128_load(b.as_ptr().add(i) as *const v128);
            acc = f32x4_add(acc, f32x4_mul(x, y));
        }
    }
    sum4(acc)
}

fn rms_norm(x: &[f32], w: &[f32], out: &mut [f32]) {
    let k = 1.0 / (dot(x, x) / x.len() as f32 + f32::EPSILON).sqrt();
    for ((o, x), w) in out.iter_mut().zip(x).zip(w) {
        *o = x * k * w;
    }
}

impl Matrix {
    fn mul(&self, x: &[f32], out: &mut [f32]) {
        assert!(x.len() == self.cols && out.len() == self.rows && self.cols % 16 == 0 && self.cols <= 1024);
        let peak = x.iter().fold(0.0f32, |m, v| m.max(v.abs())).max(1e-20);
        // 14-bit activations: a full row of 1024 products still fits in i32.
        let k = 8191.0 / peak;
        let mut q = [0i16; 1024];
        for (q, x) in q.iter_mut().zip(x) {
            *q = (x * k).round() as i16;
        }
        for (r, out) in out.iter_mut().enumerate() {
            let row = &self.w[r * self.cols..(r + 1) * self.cols];
            let (mut a, mut b) = (i32x4_splat(0), i32x4_splat(0));
            for i in (0..self.cols).step_by(16) {
                // SAFETY: cols is a multiple of 16 and at most q.len(); loads are unaligned.
                unsafe {
                    let w = v128_load(row.as_ptr().add(i) as *const v128);
                    let lo = v128_load(q.as_ptr().add(i) as *const v128);
                    let hi = v128_load(q.as_ptr().add(i + 8) as *const v128);
                    a = i32x4_add(a, i32x4_dot_i16x8(i16x8_extend_low_i8x16(w), lo));
                    b = i32x4_add(b, i32x4_dot_i16x8(i16x8_extend_high_i8x16(w), hi));
                }
            }
            let s = i32x4_add(a, b);
            let total = i32x4_extract_lane::<0>(s)
                + i32x4_extract_lane::<1>(s)
                + i32x4_extract_lane::<2>(s)
                + i32x4_extract_lane::<3>(s);
            *out = total as f32 * self.scale[r] / k;
        }
    }
}

impl State {
    /// Feeds one token at the next position and refreshes `logits`.
    fn forward(&mut self, token: usize) {
        let (m, pos) = (&self.model, self.pos);
        assert!(pos < SEQ && token < VOCAB);
        let mut x = m.embed[token * D..(token + 1) * D].to_vec();
        let mut h = [0.0f32; D];
        let mut y = [0.0f32; D];
        let mut qkv = [0.0f32; 3 * D];
        let mut ff = [0.0f32; 2 * FF];
        for (l, b) in m.blocks.iter().enumerate() {
            rms_norm(&x, &b.attn_norm, &mut h);
            b.qkv.mul(&h, &mut qkv);
            y.fill(0.0);
            for hd in 0..HEADS {
                let part = |i: usize| i * D + hd * HD..i * D + (hd + 1) * HD;
                let base = (l * HEADS + hd) * SEQ * HD;
                let slot = base + pos * HD..base + (pos + 1) * HD;
                let mut q = [0.0f32; HD];
                rms_norm(&qkv[part(0)], &b.q_norm, &mut q);
                rotate(&mut q, &m.q_rope[pos]);
                let key = &mut self.keys[slot.clone()];
                rms_norm(&qkv[part(1)], &b.k_norm, key);
                rotate(key, &m.k_rope[pos]);
                self.vals[slot].copy_from_slice(&qkv[part(2)]);

                let mut att = [0.0f32; SEQ];
                for (p, a) in att[..=pos].iter_mut().enumerate() {
                    *a = dot(&q, &self.keys[base + p * HD..base + (p + 1) * HD]) / (HD as f32).sqrt();
                }
                softmax(&mut att[..=pos]);
                let out = &mut y[hd * HD..(hd + 1) * HD];
                for (p, a) in att[..=pos].iter().enumerate() {
                    for (o, v) in out.iter_mut().zip(&self.vals[base + p * HD..base + (p + 1) * HD]) {
                        *o += a * v;
                    }
                }
            }
            b.proj.mul(&y, &mut h);
            x.iter_mut().zip(&h).for_each(|(x, h)| *x += h);

            rms_norm(&x, &b.mlp_norm, &mut h);
            b.gate_up.mul(&h, &mut ff);
            let (gate, up) = ff.split_at_mut(FF);
            for (g, u) in gate.iter_mut().zip(up) {
                *g = *g / (1.0 + (-*g).exp()) * *u;
            }
            b.down.mul(gate, &mut h);
            x.iter_mut().zip(&h).for_each(|(x, h)| *x += h);
        }
        rms_norm(&x, &m.norm, &mut h);
        for (t, out) in self.logits.iter_mut().enumerate() {
            *out = dot(&h, &m.head[t * D..(t + 1) * D]);
        }
        self.pos += 1;
    }

    /// xorshift64*, uniform in [0, 1)
    fn uniform(&mut self) -> f32 {
        self.rng ^= self.rng >> 12;
        self.rng ^= self.rng << 25;
        self.rng ^= self.rng >> 27;
        (self.rng.wrapping_mul(0x2545F4914F6CDD1D) >> 40) as f32 / (1u64 << 24) as f32
    }
}

fn softmax(x: &mut [f32]) {
    let top = x.iter().fold(f32::MIN, |m, v| m.max(*v));
    let mut sum = 0.0;
    for v in x.iter_mut() {
        *v = (*v - top).exp();
        sum += *v;
    }
    x.iter_mut().for_each(|v| *v /= sum);
}

#[unsafe(no_mangle)]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    Box::leak(vec![0u8; len].into_boxed_slice()).as_mut_ptr()
}

/// Takes ownership of a buffer from `alloc` holding an exported model. Returns 1 on success.
///
/// # Safety
/// `ptr`/`len` must come from one `alloc` call and not be used afterwards.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn load(ptr: *mut u8, len: usize) -> u32 {
    let data = unsafe { Vec::from_raw_parts(ptr, len, len) };
    if len < 8 || &data[..8] != b"BOXW5B01" {
        return 0;
    }
    let mut r = Reader(&data[8..]);
    let embed = r.floats(VOCAB * D);
    let head = r.floats(VOCAB * D);
    let norm = r.floats(D);
    let blocks = (0..LAYERS)
        .map(|_| Block {
            attn_norm: r.floats(D),
            q_norm: r.floats(HD),
            k_norm: r.floats(HD),
            mlp_norm: r.floats(D),
            qkv: r.matrix(3 * D, D),
            proj: r.matrix(D, D),
            gate_up: r.matrix(2 * FF, D),
            down: r.matrix(D, FF),
        })
        .collect();
    let model = Model {
        embed,
        head,
        norm,
        blocks,
        q_rope: (0..SEQ).map(|j| rope(cell(j + 1))).collect(),
        k_rope: (0..SEQ).map(|j| rope(cell(j))).collect(),
    };
    let cache = LAYERS * HEADS * SEQ * HD;
    STATE.with_borrow_mut(|s| {
        *s = Some(State {
            model,
            keys: vec![0.0; cache],
            vals: vec![0.0; cache],
            pos: 0,
            logits: [0.0; VOCAB],
            rng: 1,
            out: Vec::new(),
        })
    });
    1
}

/// Starts a level for difficulty bucket 0..=9.
#[unsafe(no_mangle)]
pub extern "C" fn begin(bucket: usize, seed: u32) {
    STATE.with_borrow_mut(|s| {
        let s = s.as_mut().expect("model not loaded");
        s.pos = 0;
        s.out.clear();
        s.rng = (seed as u64 + 1).wrapping_mul(0x9E3779B97F4A7C15);
        s.forward(BOS);
        s.forward(BUCKET0 + bucket.min(9));
    });
}

/// Samples the next tile at temperature 1 and returns its character.
#[unsafe(no_mangle)]
pub extern "C" fn step() -> u32 {
    STATE.with_borrow_mut(|s| {
        let s = s.as_mut().expect("model not loaded");
        let mut p = [0.0f32; 7];
        p.copy_from_slice(&s.logits[..7]);
        softmax(&mut p);
        let mut u = s.uniform();
        let mut tile = 0;
        for (i, p) in p.iter().enumerate() {
            tile = i;
            u -= p;
            if u < 0.0 {
                break;
            }
        }
        s.out.push(TILES[tile]);
        if s.out.len() < 100 {
            s.forward(tile);
        }
        TILES[tile] as u32
    })
}

/// Feeds one token and returns a pointer to the 21 logits. For the parity test only.
#[unsafe(no_mangle)]
pub extern "C" fn debug_forward(token: usize, reset: u32) -> *const f32 {
    STATE.with_borrow_mut(|s| {
        let s = s.as_mut().expect("model not loaded");
        if reset != 0 {
            s.pos = 0;
        }
        s.forward(token);
        s.logits.as_ptr()
    })
}

/// Solves the level text in an `alloc` buffer (which it frees). Returns the number of
/// moves in the shortest solution, 0 if there is none within the budget. The solution
/// path is then at `path_ptr()`, `path_len()`.
///
/// # Safety
/// `ptr`/`len` must come from one `alloc` call and not be used afterwards.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn solve(ptr: *mut u8, len: usize, max_nodes: u32) -> u32 {
    let text = String::from_utf8(unsafe { Vec::from_raw_parts(ptr, len, len) }).unwrap_or_default();
    match boxwright_solver::solve_text(&text, max_nodes as u64) {
        Ok(s) if s.status == boxwright_solver::Status::Solved => {
            RESULT.set(s.path.into_bytes());
            s.moves
        }
        _ => {
            RESULT.set(Vec::new());
            0
        }
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn path_ptr() -> *const u8 {
    RESULT.with_borrow(|r| r.as_ptr())
}

#[unsafe(no_mangle)]
pub extern "C" fn path_len() -> usize {
    RESULT.with_borrow(|r| r.len())
}

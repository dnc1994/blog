/*
 * One worker = one level model plus the Sokoban solver, both inside engine.wasm
 * (source: wasm/boxwright-demo). Nothing leaves the page: the weights are
 * downloaded once and every level is sampled and solved here.
 */
let wasm
let job = 0
const MAX_TRIES = 40
const EDGES = [21, 25, 28, 32, 35, 39, 44, 50, 59]
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

function put(bytes) {
  const ptr = wasm.alloc(bytes.length)
  new Uint8Array(wasm.memory.buffer, ptr, bytes.length).set(bytes)
  return ptr
}

async function load(name) {
  const [engine, res] = await Promise.all([fetch('engine.wasm'), fetch(name + '.bin')])
  if (!engine.ok || !res.ok) throw new Error('download failed')
  const { instance } = await WebAssembly.instantiate(await engine.arrayBuffer(), {})
  wasm = instance.exports
  const chunks = []
  let got = 0
  for (const reader = res.body.getReader(); ; ) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    got += value.length
    postMessage({ type: 'progress', bytes: got })
  }
  const data = new Uint8Array(got)
  chunks.reduce((at, c) => (data.set(c, at), at + c.length), 0)
  if (!wasm.load(put(data), got)) throw new Error('bad model file')
  postMessage({ type: 'ready' })
}

function solve(tiles) {
  const text = new TextEncoder().encode(tiles.match(/.{10}/g).join('\n'))
  const moves = wasm.solve(put(text), text.length, 200000)
  const path = new TextDecoder().decode(new Uint8Array(wasm.memory.buffer, wasm.path_ptr(), wasm.path_len()))
  return { moves, path }
}

async function design({ id, bucket, retry, hold }) {
  let ms = 0
  for (let n = 1; n <= MAX_TRIES; n++) {
    let t = performance.now()
    wasm.begin(bucket, crypto.getRandomValues(new Uint32Array(1))[0])
    let tiles = ''
    for (let i = 0; i < 100; i++) {
      tiles += String.fromCharCode(wasm.step())
      if (i % 5 === 4 && i < 99) postMessage({ type: 'tiles', id, tiles })
    }
    const { moves, path } = solve(tiles)
    ms += performance.now() - t
    const hit = moves > 0 && EDGES.filter((e) => moves >= e).length === bucket
    const last = hit || !retry || n === MAX_TRIES
    postMessage({ type: 'try', id, n, tiles, moves, path, hit, ms, last })
    // Leave a rejected level up for a moment, and let a newer request in.
    await wait(last ? 0 : hold)
    if (last || id !== job) return
  }
}

onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') await load(data.name)
    else {
      job = data.id
      await design(data)
    }
  } catch (e) {
    postMessage({ type: 'error', message: String((e && e.message) || e) })
  }
}

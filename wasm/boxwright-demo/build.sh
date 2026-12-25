#!/bin/sh
# Rebuilds public/boxwright/v1/engine.wasm. Needs a Rust toolchain with the
# wasm32-unknown-unknown target, wasm-opt, and dnc1994/boxwright (see Cargo.toml for the path).
set -e
cd "$(dirname "$0")"
RUSTFLAGS="-C target-feature=+simd128,+bulk-memory" cargo build --release --target wasm32-unknown-unknown
mkdir -p ../../public/boxwright/v1
wasm-opt -O3 --all-features target/wasm32-unknown-unknown/release/boxwright_demo.wasm -o ../../public/boxwright/v1/engine.wasm
ls -l ../../public/boxwright/v1

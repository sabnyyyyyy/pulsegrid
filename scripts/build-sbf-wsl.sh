#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"

echo "=== Installed rustlib targets in platform-tools ==="
ls -la "$HOME/.cache/solana/"*/platform-tools/rust/lib/rustlib/ 2>/dev/null || true

cd "$HOME/pulsegrid-build"
# Run cargo-build-sbf with Solana CLI 3.1.10 default target (matches bundled rustlib)
cargo-build-sbf
ls -lh target/deploy/pulsegrid_native.so

echo "=== Deploying to Solana Devnet ==="
solana program deploy --url devnet target/deploy/pulsegrid_native.so

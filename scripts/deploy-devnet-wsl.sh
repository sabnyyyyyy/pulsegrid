#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"

echo "=== Upgrading Agave CLI to match Devnet 4.5.0 ==="
sh -c "$(curl -sSfL https://release.anza.xyz/v4.5.0/install)" || sh -c "$(curl -sSfL https://release.anza.xyz/beta/install)"
export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"
solana --version

cd "$HOME/pulsegrid-build"
echo "=== Deploying sBPFv3 (50K) to Solana Devnet 4.5.0 ==="
solana program deploy --url devnet target/deploy/pulsegrid_native.so

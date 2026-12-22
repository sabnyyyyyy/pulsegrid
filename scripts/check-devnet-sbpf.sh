#!/usr/bin/env bash
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
echo "=== Active sBPF features on Devnet ==="
solana feature status --url devnet | grep -i "sbpf" || true
echo "=== solana program deploy --help ==="
solana program deploy --help | grep -E "^\s+-" | head -n 35
echo "=== solana --version & cluster-version ==="
solana --version
solana cluster-version --url devnet

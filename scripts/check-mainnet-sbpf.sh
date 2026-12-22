#!/usr/bin/env bash
export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"
echo "=== Mainnet cluster version ==="
solana cluster-version --url mainnet-beta
echo "=== Mainnet sBPF features ==="
solana feature status --url mainnet-beta | grep -i "sbpf" || true

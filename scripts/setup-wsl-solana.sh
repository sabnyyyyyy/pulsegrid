#!/usr/bin/env bash
set -euo pipefail

echo "=== [1/4] Checking / installing Rust (rustup) ==="
if [ ! -x "$HOME/.cargo/bin/rustc" ]; then
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal
fi
# shellcheck disable=SC1091
source "$HOME/.cargo/env"
rustc --version

echo "=== [2/4] Checking / installing Agave / Solana CLI (sBPFv3) ==="
if [ ! -x "$HOME/.local/share/solana/install/active_release/bin/solana" ]; then
  sh -c "$(curl -sSfL https://release.anza.xyz/stable/install)"
fi
export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"
solana --version

echo "=== [3/4] Configuring Devnet & generating disposable Devnet keypair (public key only) ==="
solana config set --url devnet >/dev/null
mkdir -p "$HOME/.config/solana"
if [ ! -f "$HOME/.config/solana/id.json" ]; then
  solana-keygen new --no-bip39-passphrase --silent --outfile "$HOME/.config/solana/id.json"
fi

echo "=== [4/4] Ready! ==="
echo "DEVNET_PUBKEY=$(solana address)"
solana balance || true

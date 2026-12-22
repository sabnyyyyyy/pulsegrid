#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"

SO_PATH="/mnt/d/build.magicblock.app/programs/pulsegrid-native/dist/pulsegrid_mainnet_sbpfv3.so"
if [ ! -f "$SO_PATH" ]; then
  echo "Binary not found at $SO_PATH"
  exit 1
fi

echo "=== Solana Mainnet Deployer Pre-Check ==="
echo "Deployer Address: $(solana address)"
echo "Mainnet Balance:  $(solana balance --url mainnet)"
echo "Binary Size:      $(ls -lh "$SO_PATH" | awk '{print $5}')"
echo ""
echo "Deploying PulseGrid sBPFv3 to Solana Mainnet (requires ~0.40 SOL rent)..."
solana program deploy --url mainnet "$SO_PATH"

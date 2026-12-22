#!/usr/bin/env bash
set -euo pipefail
mkdir -p /mnt/d/build.magicblock.app/programs/pulsegrid-native/dist
cp "$HOME/pulsegrid-build/target/deploy/pulsegrid_native.so" \
   /mnt/d/build.magicblock.app/programs/pulsegrid-native/dist/pulsegrid_mainnet_sbpfv3.so
ls -lh /mnt/d/build.magicblock.app/programs/pulsegrid-native/dist/pulsegrid_mainnet_sbpfv3.so
readelf -h /mnt/d/build.magicblock.app/programs/pulsegrid-native/dist/pulsegrid_mainnet_sbpfv3.so | grep Flags || true
sha256sum /mnt/d/build.magicblock.app/programs/pulsegrid-native/dist/pulsegrid_mainnet_sbpfv3.so

#!/usr/bin/env bash
export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"
echo "Balance: $(solana balance)"
ls -lh "$HOME/.cache/solana" 2>/dev/null || echo "No cache dir yet"
ps aux | grep -E "cargo|rustc|curl" | grep -v grep | head -n 5 || true

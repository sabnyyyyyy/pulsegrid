# Pitch & Live Demo Script (≤ 3 Minutes) — PulseGrid

**Target Event:** Solana Blitz · V11 — *"Play the Market"* (Entertainment Finance)  
**Hard Time Limit:** **3:00 maximum** (speak authentically on mic; live working product required)

---

## 1. Pitch Structure (2:45 Target — 15s Safety Buffer)

### [0:00 – 0:25] Hook & The Problem
> "Hi, I'm building **PulseGrid** for Solana Blitz V11. Retail crypto traders love ultra-short 0DTE options and live price predictions, but onchain options today are broken for real-time play: you get complex order books, 400ms+ base-layer waits, and a wallet popup on every click. By the time a base-L1 transaction lands, a 5-second price move is already over."

### [0:25 – 0:55] The Solution & Why MagicBlock Ephemeral Rollups
> "**PulseGrid** turns live Pyth `SOL/USD`, `BTC/USD`, and `ETH/USD` feeds into a 2D price-×-time **Tap-to-Strike** micro-options arena. Using **MagicBlock Ephemeral Rollups** (`ConnectionMagicRouter` + Ephemeral Session Key), you delegate once, tap multiple price-×-time target cells in milliseconds with **zero wallet popups**, watch them resolve live as the curve crosses each 5-second column, and commit your final PnL atomically back to Solana Devnet."

### [0:55 – 2:05] Live Product Walkthrough (Screen Share)
1. **Landing Page (`/`):** Show the custom Zen WebGL shader hero and scroll briefly to the open editorial flow + interactive `SmokeWindFooter`, then click **Launch Arena**.
2. **Live Feed & Rapid Taps (`/arena`):**
   - Point out the live `PYTH LIVE` badge on `SOL/USD` and the active Ephemeral Session Key.
   - Rapidly tap **4–5 cells** across the `+5s`, `+10s`, and `+15s` columns — emphasize **zero wallet popups** and point to the measured millisecond ER latency in the feedback strip.
   - Hover a cell and open the **Math** tab (*Volatility Multiplier Inspector*) to show transparent Black-Scholes-inspired barrier pricing (`z-score`, window σ, implied probability, 2.5% spread).
3. **Live Resolution & ER Proof (`ER Proof` tab):**
   - Watch a column resolve (`HIT` or `MISS`) in real time.
   - Open **ER Proof** to show the live measured **MagicBlock Devnet Router** vs. **Solana Devnet L1** RPC latency and slot numbers.
   - Click **Commit to Solana** (with Devnet test wallet) to anchor the session receipt on Solana Devnet and open the **Solana Explorer** link (or click **Export Verifiable Round Receipt JSON**).

### [2:05 – 2:35] Technical Depth & Honest Boundaries
> "Under the hood, PulseGrid uses `@magicblock-labs/ephemeral-rollups-sdk` (`ConnectionMagicRouter`), live Pyth Hermes feeds, a Vitest-verified barrier pricing engine, and a complete Rust/Anchor Ephemeral Rollup program (`#[ephemeral]`, `delegate_session`, `place_strike`, `undelegate_session`) in `programs/pulsegrid`. We keep demo boundaries transparent: this build runs on Solana Devnet with paper credits and an optional labeled *Simulated Crowd Heatmap* — next step for Forge Mainnet is deploying the Anchor ER program with SPL USDC vaults."

### [2:35 – 2:45] Closing
> "That's **PulseGrid** — real-time Play the Market on Solana, powered by MagicBlock Ephemeral Rollups. Thanks for watching!"

---

## 2. Likely Judge Questions & Crisp Answers

1. **"How do you prevent house rigging on the multipliers?"**
   - Every cell's multiplier is computed deterministically from realized Pyth tick volatility (`src/lib/pricing.ts`) and exposed live in the **Math Inspector** tab. In production, the Anchor ER program validates multiplier bounds and resolves against Pyth Lazer / Hermes oracle feeds.
2. **"Why couldn't you just build this on Solana L1 without MagicBlock?"**
   - Multi-tap bursts (3–5 taps inside a 5-second window) require sub-50ms state updates and zero per-click wallet friction. On L1, 400ms+ block times plus wallet popups break the arcade feedback loop; MagicBlock ER gives instant session execution while preserving atomic Solana settlement.
3. **"What's next if you join MagicBlock Forge?"**
   - Deploy `programs/pulsegrid` to Devnet/Mainnet with real SPL USDC liquidity vaults, integrate Pyth Lazer sub-100ms feeds directly inside the ER validator, and add real multiplayer WebSocket heatmaps.

---

## 3. Live Demo Failure Fallback Plan

- **If Pyth Hermes is rate-limited/offline:** `/api/prices` automatically switches to labeled `FALLBACK DEMO` ticks so the 2D canvas and tap-to-strike flow continue working smoothly.
- **If Phantom/Solflare Devnet faucet is slow during recording:** Show the live `/api/telemetry` MagicBlock Devnet Router slot/blockhash proof + pre-verified Devnet Explorer transaction link + downloadable JSON Round Receipt.
- **Backup local run:** `npm install && npm run dev` at `http://localhost:3000`.

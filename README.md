# PulseGrid

**Real-Time Onchain "Tap-to-Strike" Micro-Options Arena on Solana + MagicBlock Ephemeral Rollups**  
Built for **Solana Blitz V11 — "Play the Market" (Entertainment Finance)** · [build.magicblock.app](https://build.magicblock.app/)

---

## Product Statement

**PulseGrid** lets Solana traders delegate a session balance into a **MagicBlock Ephemeral Rollup** and tap live 2D price-×-time target cells on streaming Pyth market feeds (`SOL/USD`, `BTC/USD`, `ETH/USD`) with zero wallet popups and sub-50ms responsiveness, then commit and settle their final PnL atomically back to Solana Devnet.

---

## Implemented & Planned Features

### Phase 1 — Core MVP & Public Landing Page
- **Responsive Public Landing Page (`/`)**: Adapted from the 21st.dev *Zen Customizable WebGL Shader* aesthetic with a custom interactive liquid-metal WebGL shader recolored for PulseGrid (`#06070B` obsidian, `#00F0C8` pulse cyan, `#8B5CF6` MagicBlock violet), open editorial layout without middle boxed cards, clear CTA to `/arena`, and the adapted `SmokeWindFooter` fluid-smoke WebGL footer directly below (non-functional subscribe form removed).
- **Live Tap-to-Strike Arena (`/arena`)**:
  - Real-time `SOL/USD`, `BTC/USD`, and `ETH/USD` live market feeds via **CoinGecko** public batch API (8s server-side cache to avoid rate limits, with automatic transparent fallback badge when offline).
  - Interactive **2D Price × Time Grid** (5 future time windows × 7 price bands) with dynamic volatility-adjusted multipliers.
  - **Ephemeral Session Key** (locally generated in-memory/session test keypair) enabling zero-popup, rapid-fire taps inside a MagicBlock Ephemeral Rollup session.
  - Real RPC integration with **MagicBlock Devnet Router** (`https://devnet-router.magicblock.app`) via `@magicblock-labs/ephemeral-rollups-sdk` and **Solana Devnet** (`https://api.devnet.solana.com`), plus Solana Wallet Adapter support (Phantom / Solflare / local Devnet test wallet).
  - Explicit labeling of any simulated/demo data (e.g., *Simulated Crowd Heatmap* and *Paper Session Credits* when wallet is not funded on Devnet).

### Phase 2 — Core Testing & Web3 Devnet Integration
- Unit & integration tests for multiplier math, strike resolution, session state, and API/RPC telemetry.
- Live Devnet & MagicBlock Devnet Router verification using a locally generated disposable test wallet (never committing or logging private keys).
- Explicit handling for rejected signatures, wrong network, insufficient Devnet SOL, and RPC timeouts.

### Phase 3 — Market-Informed Additions
- **ER vs. Solana L1 Live Latency Proof Panel**: Real-time measured round-trip comparison between MagicBlock Devnet Router and Solana Devnet L1 RPC.
- **Volatility Multiplier Inspector**: Transparent formula breakdown showing how realized volatility, distance from spot, and time-to-expiry price each grid cell.
- **Verifiable Round Receipt**: Exportable JSON receipt with Pyth feed ID, strike log, and Solana Explorer Devnet transaction links.

### Onchain Programs (Deployed on Solana Devnet + Anchor ER Contract)
- **Live Deployed Solana Devnet Program (`sBPFv3`, Agave `4.5.0`):**
  - **Program ID:** `8Gbe8KHGXRQRRRJ26VPAWMkx2axn7MJrYVuXk2rYZuW2`
  - **Explorer:** [View Program on Solana Devnet Explorer](https://explorer.solana.com/address/8Gbe8KHGXRQRRRJ26VPAWMkx2axn7MJrYVuXk2rYZuW2?cluster=devnet)
  - **Source:** `programs/pulsegrid-native/src/lib.rs` (`InitSession`, `PlaceStrike`, `ResolveStrike`)
- **Anchor Ephemeral Rollup Program (`programs/pulsegrid/src/lib.rs`):** Full Rust/Anchor contract using `ephemeral-rollups-sdk` (`#[ephemeral]`, `delegate_session`, `place_strike`, `resolve_strike`, `commit_and_undelegate`).

---

## Documentation

- [Product Specification](docs/product-spec.md) — Target user, user journey, 3-minute pitch flow, MVP vs. Phase 3 scope, acceptance criteria.
- [Architecture & Stack](docs/architecture.md) — TypeScript + Next.js + MagicBlock SDK stack, data flows, Anchor ER program, security posture.
- [UI References & Design System](docs/ui-references.md) — 21st.dev Zen WebGL adaptation, Dribbble references, palette, and `SmokeWindFooter` integration.
- [4-Phase Roadmap & Judging Rubric](docs/roadmap.md) — Blitz V11 timeline (Dec 22, 2026 17:00 WIB deadline), checkpoints, feature freeze, rubric matrix.
- [Architecture Decision Records](docs/decisions.md) — Dated log of product, technical, and scope decisions.

---

## Prerequisites

- **Node.js** 20.x+ (tested on Node `v24.13.1`)
- **npm** 10.x+ (tested on npm `11.8.0`)
- *(Optional for wallet testing)* Phantom or Solflare browser extension set to **Solana Devnet** with Devnet test SOL.

---

## Environment Variables

Copy `.env.example` to `.env.local` (never commit real secrets or private keys):

```bash
NEXT_PUBLIC_SOLANA_RPC_URL="https://api.devnet.solana.com"
NEXT_PUBLIC_MAGICBLOCK_ROUTER_URL="https://devnet-router.magicblock.app"
NEXT_PUBLIC_MAGICBLOCK_WS_URL="wss://devnet-router.magicblock.app"
NEXT_PUBLIC_PYTH_HERMES_URL="https://hermes.pyth.network"
```

---

## Setup, Run, Build & Test Commands

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Type-check, lint, and run unit/integration tests
npm run typecheck
npm run lint
npm test

# 4. Production build
npm run build
```

---

## Demo Instructions (≤ 3 Minutes)

1. Open `/` to view the PulseGrid Zen WebGL landing page and `SmokeWindFooter`, then click **Launch Arena**.
2. In `/arena`, observe the live Pyth `SOL/USD` feed and click **Start ER Session** (creates a local ephemeral session key & checks MagicBlock Devnet Router latency).
3. Rapidly tap 3–5 price×time cells on the live grid — notice instant zero-popup confirmation and live ER vs. L1 latency metrics.
4. Watch cells resolve in real time as the price line crosses each 5-second column, inspect the **Volatility Multiplier Inspector**, and click **Commit & Settle to Solana Devnet** to record a verifiable onchain receipt on Solana Explorer.

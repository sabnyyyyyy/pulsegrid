# Product Specification — PulseGrid

**Event:** Solana Blitz · V11 — *"Play the Market"* (Entertainment Finance)  
**Deadline:** December 22, 2026, 17:00 WIB (10:00 UTC)  
**Target Chain & Infra:** Solana Devnet + MagicBlock Ephemeral Rollups (`@magicblock-labs/ephemeral-rollups-sdk`)

---

## 1. One-Sentence Product Statement & Target User

- **Product Statement:** PulseGrid is a real-time onchain "Tap-to-Strike" micro-options arena on Solana where traders delegate a session to a MagicBlock Ephemeral Rollup, tap 2D price-×-time target cells on live Pyth price streams with zero gas and zero wallet popups, and atomically settle their PnL back to Solana.
- **Primary Target User:** Active Solana retail traders and Entertainment Finance / 0DTE options users (18–35) who trade memecoins, perps, or prediction markets and want high-frequency, intuitive 5–25 second market plays without complex options order books or L1 wallet-popup lag.

---

## 2. User Journey & 3-Minute Hackathon Demo Scenario

1. **Discover (`/`):** Visitor lands on PulseGrid's atmospheric WebGL shader hero, understands why base-L1 options fail at sub-second UX (400ms+ & signing friction) while MagicBlock ER unlocks instant tap trading, and clicks **Launch Arena**.
2. **Start Session (`/arena`):** User chooses a live asset (`SOL/USD`, `BTC/USD`, or `ETH/USD`), connects a Solana Devnet wallet (or uses the instant **Local Devnet Ephemeral Session** mode for frictionless testing), and initializes an Ephemeral Rollup session.
3. **Tap-to-Strike (Zero-Popup, Sub-50ms):** User selects stake size and rapidly taps 3–5 target cells across upcoming 5-second time columns. Each tap is signed instantaneously by the local ephemeral session key and dispatched with live ER latency telemetry.
4. **Live Resolution:** As the real-time Pyth price line enters each column, touched cells flash **HIT** and credit payout (`stake × multiplier`); missed cells settle cleanly as **MISS**.
5. **Atomic Commit & Proof:** User clicks **Commit & Settle to Solana Devnet** to anchor the session summary onchain via MagicBlock Devnet Router / Solana Devnet Memo settlement, receiving a verifiable Solana Explorer link and downloadable JSON Round Receipt.

---

## 3. Scope Breakdown (Phase 1 MVP vs. Phase 3 Additions vs. Out-of-Scope)

### Phase 1 — Core MVP (Must Ship)
- Responsive public landing page (`/`) adapted from 21st.dev Zen WebGL shader aesthetic (recolored, no middle boxed cards) + adapted `SmokeWindFooter.tsx` (subscribe form removed).
- Real-time Pyth Hermes price streaming (`/api/prices`) for `SOL/USD`, `BTC/USD`, `ETH/USD` with transparent fallback badge if upstream is unreachable.
- Interactive 2D Price×Time Tap-to-Strike canvas/grid with live price curve, 5 future columns × 7 price bands, and dynamic volatility multipliers.
- Ephemeral Session Key + MagicBlock Devnet Router (`ConnectionMagicRouter`) integration for real Devnet RPC telemetry and onchain session commit/settlement.
- Explicit loading, empty, error, and responsive states (desktop, tablet, mobile).
- Clear visual labeling of demo/simulated elements (*Simulated Crowd Heatmap*, *Devnet Paper Credits*).

### Phase 3 — Market-Informed Additions (Ranked by Value & Rubric Fit)
1. **ER vs. Solana L1 Live Latency Proof Panel** *(High rubric value — proves "what's possible on Solana + MagicBlock" with live measured RTT).*
2. **Volatility Multiplier Inspector** *(High user trust value — addresses Red-Team objection about "house rigging" by showing exact pricing math).*
3. **Verifiable Round Receipt & Explorer Proof Export** *(High demo value — lets judges inspect JSON + Devnet tx signature).*

### Out of Scope (Deferred Post-Hackathon)
- Real-money Mainnet USDC liquidity vaults / market-maker hedging contracts.
- Live WebSocket multiplayer state broadcast across external users (crowd heatmap in MVP is explicitly labeled as simulated demo data).
- Email newsletter / waitlist backend (subscribe form intentionally removed from footer).

---

## 4. Acceptance Criteria & Success Checks

- [ ] `/` renders smoothly with WebGL shader + fallback, zero middle boxed cards, working CTA to `/arena`, and adapted `SmokeWindFooter` without subscribe form.
- [ ] `/arena` streams live Pyth prices (or degrades gracefully with visible status), allows multi-tap strikes with zero wallet popups, resolves hits/misses accurately, and commits a real verifiable Devnet transaction via MagicBlock Router / Solana Devnet.
- [ ] `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` all pass cleanly.
- [ ] Responsive layout verified on desktop, tablet, and mobile viewports.
- [ ] Security & abuse checks pass with zero secrets committed or logged.

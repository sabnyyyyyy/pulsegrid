# 4-Phase Roadmap & Judging Rubric — PulseGrid

**Hackathon:** Solana Blitz · V11 ("Play the Market")  
**Official Deadline:** December 22, 2026 — **17:00 WIB (10:00 UTC)**  
**Current Status:** **ALL 4 PHASES COMPLETE & VERIFIED** (ready for user GitHub push & Blitz V11 submission)

---

## 1. Official Judging Rubric → Evidence Matrix

*Note: Per [build.magicblock.app](https://build.magicblock.app/), official criteria are published without numerical percentage weights.*

| Official Criterion | Concrete Feature / Evidence in PulseGrid | Verification Evidence |
| :--- | :--- | :--- |
| **Mandatory Eligibility: MagicBlock ER / VRF Integration on Solana** | `@magicblock-labs/ephemeral-rollups-sdk` (`ConnectionMagicRouter`) live-connected to `devnet-router.magicblock.app` + local Ephemeral Session Key + Solana Devnet Memo settlement + Rust/Anchor ER program (`programs/pulsegrid/src/lib.rs`) | Verified live via `node scripts/verify-devnet.mjs` (live ER blockhash + Devnet blockhash + signed 315-byte Memo tx) and `/arena` ER Proof tab |
| **Creativity ("Play the Market" Entertainment Finance)** | 2D Price×Time "Tap-to-Strike" micro-options grid turning live `SOL/BTC/ETH` price action into an instant zero-popup arcade market | Verified visually & functionally in browser on `/arena` (rapid taps arming strikes immediately) |
| **Technical Depth** | Volatility-adjusted Black-Scholes-inspired barrier pricing engine, custom WebGL shaders (Zen Hero + `SmokeWindFooter`), MagicBlock SDK, Anchor ER contract, 10 automated Vitest unit tests | `npm run typecheck`, `npm test` (10/10 passed), `npm run lint`, `npm run build` |
| **Showcase What's Possible on Solana** | Live side-by-side **ER vs. Solana L1 RPC Benchmark** + rapid multi-tap execution with zero wallet popups + atomic Solana Devnet Explorer commit | Verified live on `/api/telemetry` & `/arena` ER Proof tab |
| **Strongest Overall Build (Execution & UX)** | Responsive Zen WebGL landing page (no middle boxes) + `SmokeWindFooter` (no fake subscribe form) + task-driven `/arena` dashboard + desktop/tablet/mobile check + security audit + ≤3-min pitch script | Verified across `1440×900`, `768×1024`, `390×844` + mobile `min-w-0` fix applied |

---

## 2. Phase Checkpoints & Final Status

| Phase | Deliverables | Status |
| :--- | :--- | :--- |
| **Phase 1 — MVP & Landing Page** | Zen WebGL shader landing page (`/`, no middle boxes), adapted `SmokeWindFooter` (`PULSEGRID`, no subscribe form), `/arena` Tap-to-Strike MVP with live CoinGecko batch feed & MagicBlock Devnet Router | `done` |
| **Phase 2 — Core Testing & Web3 Integration** | 10 Vitest unit/security tests, live Devnet + MagicBlock Devnet Router verification (`scripts/verify-devnet.mjs`), fixed Magic Router `getLatestBlockhash` method & live price feed cascade | `done` |
| **Phase 3 — Market-Informed Additions** | Live **ER Proof** RPC benchmark tab, **Math** Volatility Multiplier Inspector tab, exportable **JSON Round Receipt** + Solana Explorer proof link | `done` |
| **Phase 4 — UI/UX Polish, Security Audit, Pitch & Demo** | Desktop/tablet/mobile visual verification + fixed mobile `min-w-0` overflow on `/arena`, security & abuse review + fixes (double-spend sync guard, 512-byte Memo cap, HTTP security headers), pitch & fallback script (`docs/pitch-and-demo.md`) | `done` |

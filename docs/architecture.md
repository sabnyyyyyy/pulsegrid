# Architecture & Technical Stack — PulseGrid

## 1. Chosen Stack & Rationale

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Web Framework** | **Next.js 16 (App Router) + React 19 + TypeScript** | Matches `SKILL.md` baseline and MagicBlock `/ideas` recommended stack; gives fast API routes (`/api/prices`, `/api/telemetry`) to avoid browser CORS issues and clean SSR/CSR separation for WebGL components. |
| **Styling** | **Tailwind CSS v4 + Custom CSS Variables** | Fast, consistent design tokens for dark obsidian/cyan/violet palette and crisp responsive layout across desktop, tablet, and mobile. |
| **Solana & MagicBlock SDK** | **`@magicblock-labs/ephemeral-rollups-sdk`**, **`@solana/web3.js`**, **`@solana/wallet-adapter-react`** | Directly satisfies Blitz V11 mandatory MagicBlock integration (`ConnectionMagicRouter` targeting `https://devnet-router.magicblock.app` + Solana Devnet settlement). |
| **Market Data** | **Pyth Hermes Public API (`https://hermes.pyth.network`)** | Live, authoritative, sub-second crypto price feeds (`SOL/USD`, `BTC/USD`, `ETH/USD`) used across Solana DeFi; proxied via Next.js route with graceful fallback. |
| **On-Chain Program** | **Rust / Anchor + `ephemeral-rollups-sdk`** (`programs/pulsegrid/src/lib.rs`) | Provides the full Ephemeral Rollup delegation, strike placement, resolution, and atomic commit/undelegate contract architecture (kept separate from Next.js; ready for `anchor build && anchor deploy` on Linux/WSL/Solana Playground). |
| **Testing** | **Vitest** | Fast TypeScript unit & integration tests for pricing math, strike resolution, session accounting, and telemetry validation. |

> **Local Environment Constraint (Verified Dec 22, 2026):** Local Windows host has Node `v24.13.1`, npm `11.8.0`, and `rustc 1.95.0`, without `solana` or `anchor` CLI installed. Therefore, the Anchor ER program is authored cleanly in `programs/pulsegrid/src/lib.rs`, while the live Next.js app executes real, verifiable RPC & Devnet transactions directly against `https://devnet-router.magicblock.app` and `https://api.devnet.solana.com` using `@magicblock-labs/ephemeral-rollups-sdk` and SPL Memo settlement.

---

## 2. System Data Flow

```mermaid
flowchart LR
    Pyth["Pyth Hermes API (SOL/BTC/ETH)"] --> API["Next.js /api/prices"]
    API --> Grid["PulseGrid 2D Canvas & Engine"]
    User["Trader / Browser"] -->|"1. Connect Wallet or Local Test Session"| Session["Ephemeral Session Key"]
    User -->|"2. Rapid Tap-to-Strike (0 popups)"| Grid
    Grid -->|"3. Sign & Dispatch"| Router["MagicBlock Devnet Router (ConnectionMagicRouter)"]
    Router -->|"Measured ER Latency & Blockhash"| Telemetry["/api/telemetry & Proof Rail"]
    Session -->|"4. Atomic Commit & Settle"| Devnet["Solana Devnet (Memo / Settlement Tx)"]
    Devnet --> Explorer["Solana Explorer Proof Link"]
```

---

## 3. Key Modules

- `src/app/page.tsx` — Public Zen WebGL landing page + `SmokeWindFooter`.
- `src/app/arena/page.tsx` — Full PulseGrid Tap-to-Strike Arena.
- `src/app/api/prices/route.ts` — Server-side Pyth Hermes fetcher with strict input validation, timeout, and structured fallback flag.
- `src/app/api/telemetry/route.ts` — Server-side live latency probe comparing MagicBlock Devnet Router (`getSlot`/`getLatestBlockhash`) vs. Solana Devnet L1 RPC.
- `src/lib/pricing.ts` — Pure mathematical engine for grid band generation, realized volatility calculation, Black-Scholes-inspired barrier hit probability, fair multiplier calculation, and strike resolution.
- `src/lib/magicblock.ts` — `@magicblock-labs/ephemeral-rollups-sdk` (`ConnectionMagicRouter`) client, local ephemeral session key manager, and Solana Devnet settlement builder.
- `src/components/ZenShaderHero.tsx` — Custom procedural WebGL liquid-metal shader hero with pointer/scroll response and reduced-motion/no-WebGL fallback.
- `src/components/SmokeWindFooter.tsx` — Adapted fluid-smoke WebGL footer (`PULSEGRID` wordmark, brand palette, no subscribe form).
- `src/components/PulseGridCanvas.tsx` — High-FPS interactive 2D price-×-time canvas and clickable strike grid.
- `programs/pulsegrid/src/lib.rs` — Reference Anchor Ephemeral Rollup program (`#[ephemeral]`, `delegate`, `place_strike`, `resolve_strike`, `commit_session`).

---

## 4. Security & Wallet Posture

- **Zero Secrets in Repo/Logs:** Never store, print, or commit private keys or seed phrases.
- **Testnet Only:** Strictly bound to Solana Devnet and MagicBlock Devnet Router.
- **Ephemeral Session Key:** Generated client-side in memory for Devnet demo taps only; explicitly displayed as a disposable Devnet test session key with no mainnet funds.
- **Input Validation & Rate Safety:** All API routes validate query parameters, enforce upstream fetch timeouts, and cap stake/input bounds on client & engine.

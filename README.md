<div align="center">

<img src="./public/images/pulsegrid-emblem.jpg" alt="PulseGrid Logo" width="140" style="border-radius: 24px;" />

# PULSEGRID

**Real-Time Onchain "Tap-to-Strike" Micro-Options Arena on Solana + MagicBlock Ephemeral Rollups**

[![Solana Blitz V11](https://img.shields.io/badge/Solana%20Blitz%20V11-Play%20the%20Market-c8ff2e?style=for-the-badge&logo=solana&logoColor=090612)](https://build.magicblock.app/)
[![MagicBlock ER](https://img.shields.io/badge/Powered%20by-MagicBlock%20ER-ff3d9a?style=for-the-badge)](https://build.magicblock.app/)
[![Devnet Program Live](https://img.shields.io/badge/Devnet%20sBPFv3-LIVE-38bdf8?style=for-the-badge)](https://explorer.solana.com/address/8Gbe8KHGXRQRRRJ26VPAWMkx2axn7MJrYVuXk2rYZuW2?cluster=devnet)
[![TypeScript + Next.js](https://img.shields.io/badge/Next.js%2015-TypeScript-090612?style=for-the-badge)](https://nextjs.org/)

*Tap the live curve. Strike in milliseconds. Settle on Solana.*

</div>

---

## 1. What is PulseGrid?

**PulseGrid** is an **Entertainment Finance ("Play the Market")** application built on **Solana** and accelerated by **MagicBlock Ephemeral Rollups**.

Instead of intimidating options order books, margin forms, and slow base-layer wallet popups, PulseGrid turns live **SOL/USD**, **BTC/USD**, and **ETH/USD** market streams into an electric **2D Price × Time arcade grid**:

- Watch the live price curve move in real time on the left.
- **Tap any future Price × Time target tile** (`+5s` to `+25s`) on the right—or fire **1-Tap Onchain Combos** (*Breakout Up*, *Breakdown Down*, *Volatility Straddle*).
- If the live price enters your target band during that 5-second window, you **HIT** and earn the transparent, volatility-adjusted multiplier (**1.15x up to 18.00x**) recorded onchain!

---

## 2. The Problem

Retail crypto traders love ultra-short 0DTE micro-options and high-frequency market predictions, yet existing onchain venues break the real-time experience:

1. **Signing Friction Kills Momentum:** On standard Solana L1, every single click triggers a wallet approval popup and ~400ms+ confirmation wait. By the time a base-layer transaction lands, a 5-second breakout is already gone.
2. **Complex Derivatives UX:** Traditional DeFi options bury retail users in Greeks, strike chains, and multi-step margin deposits.
3. **Opaque Pricing:** Many gamified trading apps hide how multipliers are calculated, leaving users wondering whether odds are rigged by the house.

---

## 3. Our Solution

PulseGrid combines **MagicBlock Ephemeral Rollups**, an **Ephemeral Session Key**, a **deployed Solana `sBPFv3` smart contract**, and a **transparent Black-Scholes-inspired barrier pricing engine**:

- **Sign Once, Tap Infinitely (Zero Popups):** Players sign **one** `Start Onchain Session` transaction in Phantom to initialize their onchain `PulseSessionAccount` and fund a disposable Ephemeral Session Key with `0.05 Devnet SOL` gas. After that, every `PlaceStrike` and `ResolveStrike` executes **100% onchain with zero Phantom popups**.
- **MagicBlock Router Integration:** Uses `@magicblock-labs/ephemeral-rollups-sdk` (`ConnectionMagicRouter`) connected to `devnet-router.magicblock.app` (and `router.magicblock.app` on Mainnet) with a live **ER Proof** RPC benchmark tab comparing MagicBlock Router vs. Solana L1 latency.
- **100% Transparent Math:** Every cell's multiplier is computed deterministically from realized market tick volatility (`src/lib/pricing.ts`) and exposed live in the **Math Inspector** tab (`z-score`, window σ, implied touch probability, and `3%` protocol spread).
- **Sustainable Onchain Revenue Model:** A transparent **3% protocol fee** is routed directly onchain to the configured Protocol Treasury Wallet (`ExDgxvaAMG4rtt86pjRcufiTW31SVpwSyaQ2QGcui83T`) on session initialization and strike execution.

---

## 4. Complete User Flow & System Flowchart

### End-to-End User Journey

```mermaid
flowchart TD
    A["1. Landing Page (/)<br/>Zen WebGL Hero + Editorial Flow + SmokeWindFooter"] --> B["Click 'Launch Tap-to-Strike Arena'"]
    B --> C["2. Enter Arena (/arena)<br/>Stream Live SOL / BTC / ETH Spot Feed"]
    C --> D{"Connect Phantom Wallet<br/>(Solana Devnet / Mainnet)"}
    D --> E["3. Click 'Start Onchain Session'<br/>(1x Phantom Signature)"]
    E --> F["Onchain Tx: Create 56B PulseSessionAccount<br/>+ InitSession on 8Gbe8K...ZuW2<br/>+ Fund Ephemeral Session Key (0.05 SOL)<br/>+ Route 2.5% Fee to Treasury Wallet"]
    F --> G["4. Tap-to-Strike Gameplay (Zero Popups)"]
    G --> H["Tap Grid Tile OR 1-Tap Onchain Combo<br/>(Breakout Up / Breakdown Down / Straddle)"]
    H --> I["Ephemeral Session Key Signs & Broadcasts<br/>PlaceStrike + 2.5% Fee + MagicBlock ER Probe"]
    I --> J{"Live Price Enters Target Band<br/>During 5s Window?"}
    J -->|"YES — HIT!"| K["Onchain ResolveStrike (hit=true)<br/>Credit Stake x Multiplier + Streak + Arcade SFX"]
    J -->|"NO — Window Expired"| L["Onchain ResolveStrike (hit=false)<br/>Update Losses in PulseSessionAccount"]
    K --> M["5. Inspect & Verify"]
    L --> M
    M --> N["Tx History Tab (Every Explorer Link)<br/>ER Proof Tab (Live ER vs L1 RTT)<br/>Math Tab (Volatility Formula Inspector)"]
    N --> O["Optional: Commit Receipt to Solana<br/>+ Export Verifiable JSON Round Receipt"]
```

### Onchain & Offchain Architecture Sequence

```mermaid
sequenceDiagram
    participant U as Player (Browser + Phantom)
    participant A as PulseGrid Next.js App
    participant M as Live Spot API (/api/prices)
    participant ER as MagicBlock Router SDK
    participant SC as PulseGrid Program (8Gbe8K...ZuW2)
    participant T as Treasury Wallet (ExDgxv...83T)

    M-->>A: Stream live SOL / BTC / ETH ticks
    U->>A: Click "Start Onchain Session"
    A->>U: Request 1x Phantom signature
    U->>SC: Create PulseSessionAccount + InitSession
    U->>T: Transfer 2.5% protocol fee
    loop Rapid-Fire Gameplay (Zero Phantom Popups)
        U->>A: Tap Price x Time Cell (or 1-Tap Combo)
        A->>ER: Probe ConnectionMagicRouter blockhash & RTT
        A->>SC: Session Key signs & sends PlaceStrike
        A->>T: Transfer 2.5% strike fee
        Note over A,SC: 5-second window closes
        A->>SC: Session Key signs & sends ResolveStrike (HIT / MISS)
    end
    U->>A: Click "Commit Receipt"
    U->>SC: Anchor verifiable session summary & view on Solana Explorer
```

---

## 5. Deployed Onchain Proof & Verification

| Component | Details / Verification Link |
| :--- | :--- |
| **Live Deployed Program (Solana Devnet, `sBPFv3`, Agave `4.5.0`)** | [`8Gbe8KHGXRQRRRJ26VPAWMkx2axn7MJrYVuXk2rYZuW2`](https://explorer.solana.com/address/8Gbe8KHGXRQRRRJ26VPAWMkx2axn7MJrYVuXk2rYZuW2?cluster=devnet) |
| **Program Deployment Transaction** | [`qJkVwjBiiXU5...GQ798R`](https://explorer.solana.com/tx/qJkVwjBiiXU5KaKtRiWYPDZm4NVQEQsRNsg8t1kBVVdHuTSJR4ZK4dRNGDAr6LYnNHF28wYSVrkwFwicyGQ798R?cluster=devnet) |
| **Compiled Mainnet-Ready `sBPFv3` Binary (50 KB, `Flags: 0x3`)** | `programs/pulsegrid-native/dist/pulsegrid_mainnet_sbpfv3.so` (ready for `scripts/deploy-mainnet-wsl.sh`) |
| **Anchor Ephemeral Rollup Reference Contract** | `programs/pulsegrid/src/lib.rs` (`#[ephemeral]`, `delegate_session`, `place_strike`, `resolve_strike`, `undelegate_session`) |
| **Protocol Treasury Wallet (3% Fee Recipient)** | [`ExDgxvaAMG4rtt86pjRcufiTW31SVpwSyaQ2QGcui83T`](https://explorer.solana.com/address/ExDgxvaAMG4rtt86pjRcufiTW31SVpwSyaQ2QGcui83T?cluster=devnet) |
| **MagicBlock Routers Integrated** | `https://devnet-router.magicblock.app` (Devnet) & `https://router.magicblock.app` (Mainnet) |

---

## 6. Key Features

- **Atmospheric Public Landing Page (`/`):** Custom pointer-reactive WebGL liquid-metal hero (`ZenShaderHero`), clean open editorial flow with zero boxed filler cards, and interactive fluid-smoke `SmokeWindFooter` (`PULSEGRID`).
- **Live 2D Tap-to-Strike Grid (`/arena`):** Real-time streaming `SOL/USD`, `BTC/USD`, and `ETH/USD` curves with 5 future time buckets × 7 price bands, color-coded multiplier tiers (Sky → Hot Magenta → Solar Gold), and tactile pop animations.
- **100% Onchain Zero-Popup Execution:** One-time Phantom setup creates your `PulseSessionAccount` and funds the Ephemeral Session Key so every tap (`PlaceStrike`) and outcome (`ResolveStrike`) executes onchain without interrupting gameplay.
- **1-Tap Onchain Combos & Arcade Feedback:** Fire *Breakout Up*, *Breakdown Down*, or *Volatility Straddle* (2 simultaneous onchain strikes in 1 click), complete with synthesized Web Audio arcade SFX (mutable), HIT celebration bursts, win-rate tracking, and dynamic Session Ranks (*Rookie → Scalper → Grid Sniper → Pulse Legend*).
- **Full Transparency & Auditability:** Dedicated **Tx** (persistent onchain transaction history with Explorer links), **ER Proof** (live MagicBlock Router vs. Solana L1 RPC latency benchmark + deployed program card + JSON receipt export), and **Math** (*Volatility Multiplier Inspector*) tabs.
- **Dual Network Ready:** Switch seamlessly between **Devnet** (free testing with live deployed program) and **Mainnet** (`router.magicblock.app` + Mainnet Memo Commit + ready-to-deploy `sBPFv3` binary).

---

## 7. Tech Stack

- **Frontend & API:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, WebGL/GLSL Shaders, Web Audio API
- **Blockchain & Rollups:** `@magicblock-labs/ephemeral-rollups-sdk` (`ConnectionMagicRouter`), `@solana/web3.js`, `@solana/wallet-adapter-react` (Phantom & Solflare)
- **Smart Contracts:** Rust Native Solana Program (`solana-program` + `borsh`, compiled to `sBPFv3` on Agave `4.5.0`) + Rust Anchor Ephemeral Rollup Program (`ephemeral-rollups-sdk`)
- **Market Data:** Real-time public spot ticker cascade (Gate.io live orderbook mid-price → CoinGecko live fallback)
- **Testing:** Vitest (11 automated unit tests covering pricing math, strike resolution, Borsh instruction encoding, and Memo payload bounds)

---

## 8. Local Setup, Run, Build & Test

### Prerequisites
- **Node.js** 20.x+ and **npm** 10.x+
- Phantom or Solflare browser wallet set to **Solana Devnet** (free test SOL from [faucet.solana.com](https://faucet.solana.com))

### Environment Variables
Copy `.env.example` to `.env.local` (never commit real secrets or private keys):

```bash
cp .env.example .env.local
```

### Commands

```bash
# 1. Install dependencies
npm install

# 2. Run local development server (http://localhost:3000)
npm run dev

# 3. Type-check, lint, and run unit tests
npm run typecheck
npm run lint
npm test

# 4. Production build
npm run build
```

---

## 9. Project Structure

```text
├── public/images/pulsegrid-emblem.jpg         # Custom 3D PulseGrid brand emblem
├── programs/
│   ├── pulsegrid/src/lib.rs                   # Anchor Ephemeral Rollup reference contract
│   └── pulsegrid-native/
│       ├── src/lib.rs                         # Deployed Solana Devnet sBPFv3 program
│       └── dist/pulsegrid_mainnet_sbpfv3.so   # Verified 50 KB Mainnet-ready sBPFv3 binary
├── src/
│   ├── app/
│   │   ├── page.tsx                           # Public Zen WebGL landing page + SmokeWindFooter
│   │   ├── arena/page.tsx                     # 100% Onchain Tap-to-Strike Arena
│   │   └── api/
│   │       ├── prices/route.ts                # Live spot price API
│   │       └── telemetry/route.ts             # Live MagicBlock ER vs Solana L1 RPC probe
│   ├── components/
│   │   ├── ZenShaderHero.tsx                  # Interactive WebGL liquid-metal hero shader
│   │   ├── SmokeWindFooter.tsx                # Interactive fluid-smoke WebGL footer
│   │   ├── PulseGridCanvas.tsx                # 2D Price x Time live curve & strike grid
│   │   └── SolanaWalletProvider.tsx           # Solana Wallet Adapter context
│   └── lib/
│       ├── pricing.ts                         # Volatility & barrier multiplier math engine
│       ├── magicblock.ts                      # MagicBlock SDK, Borsh encoders & onchain txs
│       └── sound.ts                           # Zero-dependency Web Audio arcade SFX
├── docs/                                      # Product spec, architecture, roadmap, pitch script
└── scripts/                                   # Live Devnet verification & Mainnet deploy scripts
```

---

## 10. Additional Documentation

- [Product Specification](docs/product-spec.md)
- [Architecture & Stack](docs/architecture.md)
- [4-Phase Roadmap & Judging Rubric](docs/roadmap.md)
- [Architecture Decision Records](docs/decisions.md)
- [UI References & Design System](docs/ui-references.md)
- [3-Minute Pitch & Live Demo Script](docs/pitch-and-demo.md)

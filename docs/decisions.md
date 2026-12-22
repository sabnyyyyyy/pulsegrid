# Architecture Decision Records — PulseGrid

## ADR-001: Select PulseGrid (Tap-to-Strike Micro-Options) for Blitz V11
- **Date:** 2026-12-22
- **Context:** Solana Blitz V11 ("Play the Market") closes in ~5 hours 20 minutes. Prior editions (v9–v10) were heavily saturated with gacha/card-pack apps and slow trading battle royales.
- **Decision:** Build **PulseGrid**, a real-time 2D price-×-time Tap-to-Strike micro-options arena powered by live Pyth feeds and MagicBlock Ephemeral Rollups.
- **Consequences:** Immediate 15-second demo clarity, undeniable need for sub-50ms gasless Ephemeral Rollups, and realistic MVP scope inside a 5-hour sprint.

## ADR-002: Next.js + TypeScript + npm + Dual-Layer Devnet Integration
- **Date:** 2026-12-22
- **Context:** Local Windows environment has Node `v24.13.1`, npm `11.8.0`, and `rustc 1.95.0`, but lacks `pnpm`, `solana`, and `anchor` CLIs.
- **Decision:** Use **Next.js 16 + TypeScript + npm** with `@magicblock-labs/ephemeral-rollups-sdk` (`ConnectionMagicRouter`) connected directly to `https://devnet-router.magicblock.app` and `https://api.devnet.solana.com`, while shipping the complete Anchor Ephemeral Rollup program in `programs/pulsegrid/src/lib.rs`.
- **Consequences:** Avoids burning 2+ hours on Windows Rust/Solana BPF toolchain installation while still delivering real, verifiable Devnet & MagicBlock Router RPC/transaction execution and a complete Anchor contract.

## ADR-003: Remove Non-Functional Subscribe Form from SmokeWindFooter
- **Date:** 2026-12-22
- **Context:** The starter `templates/SmokeWindFooter.tsx` contains a client-only email subscribe form with no real consent-based backend.
- **Decision:** Remove the email subscribe form from the adapted `src/components/SmokeWindFooter.tsx`, replace it with a clean direct CTA to `/arena`, and adapt colors/wordmark to `PULSEGRID`.
- **Consequences:** Honest UX with zero dead forms or fake data collection.

## ADR-004: Explicit Labeling of Simulated Demo Layers
- **Date:** 2026-12-22
- **Context:** Live multi-user WebSocket pools and Mainnet liquidity vaults are out of scope for a 5-hour hackathon MVP.
- **Decision:** Use real live **Pyth Hermes** prices and real **MagicBlock Devnet Router / Solana Devnet** RPC & settlement transactions, while clearly labeling the optional crowd-density overlay as `Simulated Crowd (Demo)` and default non-funded credits as `Devnet Paper Credits`.
- **Consequences:** Zero fabricated metrics or deceptive claims during judging.

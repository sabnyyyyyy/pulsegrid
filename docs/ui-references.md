# UI References & Design System — PulseGrid

## 1. Researched UI References

1. **21st.dev (Required Starting Reference):**
   - **Zen — Customizable WebGL Shader Agency Template** by `@lyanchouss` (`https://21st.dev/community/templates?preview=%2F%40lyanchouss%2Ftemplates%2Fzen-customizable-webgl-shader-agency-template`)
   - **Patterns Adapted:** Full-viewport procedural liquid-metal WebGL shader hero with pointer/scroll reactivity, blurred minimal sticky header, bold editorial typography, high-contrast dark canvas, and smooth vertical flow.
   - **Intentional Modifications:** Recolored to PulseGrid's obsidian + electric cyan + MagicBlock violet palette; **all middle boxed/card elements removed** per user request and replaced with open hairline-ruled editorial rows and typographic metrics; zero agency/portfolio copy retained.

2. **Dribbble References (Real-Time Dark Trading & Prediction UIs):**
   - *Polymarket & Web3 Prediction Platform Concepts* (`dribbble.com/search/prediction-market`) — high-contrast dark probability/odds contrast and clean settlement states.
   - *TradeX / Crypto Trading Dark Mode UIs* (`dribbble.com/search/crypto-trading-platform`) — monospace tabular-nums for live prices, crisp neon accent hierarchy on obsidian backgrounds, minimal chrome around the active chart canvas.

3. **Animated Footer Component:**
   - Local template `templates/SmokeWindFooter.tsx` adapted into `src/components/SmokeWindFooter.tsx` with wordmark `PULSEGRID`, `#06070B` background, cyan-tinted smoke lighting, real internal/doc links, graceful 2D/reduced-motion fallback, and **email subscribe form removed**.

---

## 2. Design Tokens & Visual System

- **Canvas Void:** `#06070B`
- **Elevated Surface:** `#0D111C`
- **Primary Pulse Accent (ER Active / Hit / Primary CTA):** `#00F0C8`
- **Secondary Accent (MagicBlock Delegation / Solana Layer):** `#8B5CF6`
- **Warning / Bear / Expiry Heat:** `#FF5A79`
- **Primary Ink:** `#F2F5FA`
- **Muted Ink:** `#8E97AD`
- **Hairline Divider:** `rgba(255, 255, 255, 0.09)`
- **Typography:** `Space Grotesk` (display/headings), `Inter` (UI prose), `JetBrains Mono` (live prices, multipliers, millisecond latency, tx hashes with `tabular-nums`).

---

## 3. Screen Structure & User Flows

- **Landing Page (`/`):**
  - Sticky blurred header → Full-screen Zen WebGL Hero with live pulse badge & primary CTA → Open Editorial Problem/Edge Spec Rows (no boxes) → 3-Step Hairline-Ruled Flow (`01 Delegate`, `02 Tap`, `03 Settle`) → Architecture & Honesty Band → `SmokeWindFooter`.
- **Arena (`/arena`):**
  - Top Decision Rail: Asset switcher (`SOL/USD`, `BTC/USD`, `ETH/USD`), live spot price + feed badge, stake selector, Session/Wallet control, Commit & Settle button.
  - Main Workspace: 72% Interactive 2D Price×Time Tap-to-Strike Canvas + 28% Execution/Telemetry/Inspector Rail (stacks cleanly on tablet/mobile).
  - Explicit states: Loading skeleton for first price tick, Empty state in strike history before first tap, Error banner with retry when RPC/Pyth fails.

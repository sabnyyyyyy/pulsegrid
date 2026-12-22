import Link from "next/link";
import { ArrowUpRight, Flame, Radio, Zap } from "lucide-react";
import { ZenShaderHero } from "@/components/ZenShaderHero";
import SmokeWindFooter from "@/components/SmokeWindFooter";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#090612] text-[#faf8ff]">
      {/* Blurred minimal sticky header — Zen template pattern */}
      <header className="sticky top-0 z-40 border-b border-white/[0.09] bg-[#090612]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link
            href="/"
            className="font-display flex items-center gap-2.5 text-sm font-extrabold tracking-[0.2em] text-[#faf8ff] uppercase"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/pulsegrid-emblem.jpg"
              alt="PulseGrid emblem"
              className="h-7 w-7 rounded-lg border border-white/15 object-cover shadow-[0_0_16px_rgba(200,255,46,0.35)]"
            />
            PulseGrid
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-sm font-semibold text-[#a69ec4] md:flex"
          >
            <a href="#edge" className="transition-colors hover:text-[#c8ff2e]">
              Why Ephemeral Rollups
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-[#ff3d9a]">
              How It Works
            </a>
            <a href="#architecture" className="transition-colors hover:text-[#ff9f1c]">
              Architecture
            </a>
          </nav>

          <Link
            href="/arena"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#c8ff2e] px-5 py-2 text-xs font-extrabold tracking-wide text-[#090612] uppercase transition-all hover:scale-[1.03] hover:bg-[#dcff70] hover:shadow-[0_0_28px_rgba(200,255,46,0.5)] sm:text-sm sm:normal-case"
          >
            Play Arena
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main>
        {/* Full-viewport Solar Arcade Zen WebGL Shader Hero */}
        <section className="relative flex min-h-[calc(100vh-4rem)] items-end overflow-hidden border-b border-white/[0.09] pb-16 pt-24 sm:pb-24">
          <ZenShaderHero />

          <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8">
            <div className="mb-8 inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#ff3d9a]/35 bg-[#130e24]/75 px-4 py-1.5 text-xs font-semibold text-[#f5efff] backdrop-blur-md">
              <Radio className="h-3.5 w-3.5 text-[#c8ff2e]" />
              <span>Solana Blitz V11 · Play the Market</span>
              <span className="text-white/25">|</span>
              <span className="font-mono-num font-bold text-[#c8ff2e]">MagicBlock Devnet ER</span>
            </div>

            <h1 className="font-display max-w-5xl text-5xl font-extrabold leading-[0.95] tracking-[-0.04em] text-[#faf8ff] sm:text-7xl lg:text-[5.75rem]">
              Tap the live curve.
              <br />
              <span className="bg-gradient-to-r from-[#c8ff2e] via-[#ff9f1c] to-[#ff3d9a] bg-clip-text text-transparent">
                Strike in milliseconds.
              </span>
            </h1>

            <div className="mt-10 flex flex-col justify-between gap-8 border-t border-white/15 pt-8 lg:flex-row lg:items-end">
              <p className="max-w-xl text-base leading-relaxed text-[#cfc8e6] sm:text-lg">
                PulseGrid turns live Solana, Bitcoin, and Ethereum price action into an electric
                2D price-×-time arcade. Delegate once to a{" "}
                <span className="font-bold text-[#faf8ff]">MagicBlock Ephemeral Rollup</span>, tap
                high-multiplier target bands with zero wallet popups, and commit your final PnL
                atomically back to Solana.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/arena"
                  className="animate-pg-glow inline-flex items-center gap-2 rounded-full bg-[#c8ff2e] px-7 py-3.5 text-sm font-extrabold text-[#090612] transition-all hover:scale-[1.03] hover:bg-[#dcff70]"
                >
                  <Zap className="h-4 w-4 fill-current" />
                  Launch Tap-to-Strike Arena
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#ff3d9a]/45 bg-[#130e24]/50 px-6 py-3.5 text-sm font-bold text-[#faf8ff] backdrop-blur-sm transition-all hover:border-[#ff3d9a] hover:text-[#ff3d9a]"
                >
                  <Flame className="h-4 w-4 text-[#ff9f1c]" />
                  See how it plays
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Open Editorial Problem & Edge Section — ZERO boxed/card elements */}
        <section id="edge" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono-num text-xs font-bold tracking-[0.2em] text-[#ff3d9a] uppercase">
                01 / Why Ephemeral Rollups
              </p>
              <h2 className="font-display mt-4 text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-5xl">
                Base-layer signing kills the arcade rush.
              </h2>
            </div>

            <div className="lg:col-span-7">
              <p className="text-base leading-relaxed text-[#b9b1d4] sm:text-lg">
                Retail traders love ultra-short 0DTE plays and live price predictions, yet
                traditional DeFi options drown the fun in order books, 400ms+ L1 waits, and a
                wallet signature popup on every tap. By the time a base-layer transaction lands,
                the 5-second price breakout is already over.
              </p>

              {/* Hairline typographic spec rows — no boxes, no cards */}
              <div className="mt-12 divide-y divide-white/10 border-y border-white/10">
                <div className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-3 sm:items-baseline">
                  <span className="font-mono-num text-xs font-bold uppercase tracking-wider text-[#a69ec4]">
                    Execution Feel
                  </span>
                  <span className="font-mono-num text-sm text-[#ff3d9a]">
                    Base L1: ~400ms + popup / tap
                  </span>
                  <span className="font-mono-num text-sm font-bold text-[#c8ff2e]">
                    MagicBlock ER: sub-50ms, 0 popups
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-3 sm:items-baseline">
                  <span className="font-mono-num text-xs font-bold uppercase tracking-wider text-[#a69ec4]">
                    Live Markets
                  </span>
                  <span className="font-mono-num text-sm text-[#a69ec4]">
                    Real-time spot batch feed
                  </span>
                  <span className="font-mono-num text-sm font-bold text-[#ff9f1c]">
                    SOL/USD · BTC/USD · ETH/USD
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-3 sm:items-baseline">
                  <span className="font-mono-num text-xs font-bold uppercase tracking-wider text-[#a69ec4]">
                    Real Ownership
                  </span>
                  <span className="font-mono-num text-sm text-[#a69ec4]">
                    Zero custodial Web2 lock-in
                  </span>
                  <span className="font-mono-num text-sm font-bold text-[#38bdf8]">
                    Atomic commit to Solana Devnet
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Step Open Typographic Flow — ZERO middle boxes */}
        <section
          id="how-it-works"
          className="border-t border-white/[0.09] py-24 sm:py-32"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono-num text-xs font-bold tracking-[0.2em] text-[#ff9f1c] uppercase">
                  02 / Three-Step Session Flow
                </p>
                <h2 className="font-display mt-3 text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl">
                  Delegate once. Tap fast. Settle on Solana.
                </h2>
              </div>
              <Link
                href="/arena"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#c8ff2e] transition-colors hover:text-white"
              >
                Jump into Devnet Arena
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <ol className="mt-14 divide-y divide-white/10 border-t border-white/10">
              <li className="group grid gap-4 py-9 transition-colors hover:bg-white/[0.02] md:grid-cols-12 md:items-baseline">
                <span className="font-mono-num text-sm font-bold text-[#c8ff2e] md:col-span-2">
                  STEP 01
                </span>
                <h3 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[#faf8ff] md:col-span-4">
                  Delegate Session to MagicBlock ER
                </h3>
                <p className="text-sm leading-relaxed text-[#b9b1d4] sm:text-base md:col-span-6">
                  Connect Phantom or Solflare on Solana Devnet, or play instantly with an
                  ephemeral Devnet session key. Your session routes rapid-fire strikes through{" "}
                  <code className="font-mono-num text-xs font-bold text-[#c8ff2e]">
                    ConnectionMagicRouter
                  </code>{" "}
                  with zero modal interruptions.
                </p>
              </li>

              <li className="group grid gap-4 py-9 transition-colors hover:bg-white/[0.02] md:grid-cols-12 md:items-baseline">
                <span className="font-mono-num text-sm font-bold text-[#ff3d9a] md:col-span-2">
                  STEP 02
                </span>
                <h3 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[#faf8ff] md:col-span-4">
                  Tap Glowing Price × Time Targets
                </h3>
                <p className="text-sm leading-relaxed text-[#b9b1d4] sm:text-base md:col-span-6">
                  Chase the live curve across five 5-second columns. Near-spot bands pay steady
                  multipliers (~1.3x–2.8x), breakout bands glow hot magenta (3x–7x), and moonshot
                  targets light up solar gold (up to 18x). Tap multiple cells to sculpt your own
                  payoff wave.
                </p>
              </li>

              <li className="group grid gap-4 py-9 transition-colors hover:bg-white/[0.02] md:grid-cols-12 md:items-baseline">
                <span className="font-mono-num text-sm font-bold text-[#ff9f1c] md:col-span-2">
                  STEP 03
                </span>
                <h3 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[#faf8ff] md:col-span-4">
                  Chain Streaks &amp; Settle Atomically
                </h3>
                <p className="text-sm leading-relaxed text-[#b9b1d4] sm:text-base md:col-span-6">
                  Watch hits light up in real time, verify every cell&apos;s math in the{" "}
                  <span className="font-bold text-[#faf8ff]">Math Inspector</span>, compare live
                  MagicBlock ER vs. L1 telemetry, and click{" "}
                  <span className="font-bold text-[#c8ff2e]">Commit to Solana</span> for a
                  verifiable Solana Explorer receipt.
                </p>
              </li>
            </ol>
          </div>
        </section>

        {/* Honest Architecture & Transparency Strip — ZERO boxes */}
        <section
          id="architecture"
          className="border-t border-white/[0.09] py-20 sm:py-28"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <p className="font-mono-num text-xs font-bold tracking-[0.2em] text-[#38bdf8] uppercase">
              03 / Verified Stack &amp; Demo Boundaries
            </p>

            <div className="mt-8 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
              <div className="border-t border-[#c8ff2e]/40 pt-5">
                <p className="font-mono-num text-xs font-bold uppercase text-[#c8ff2e]">
                  Rollup SDK
                </p>
                <p className="font-display mt-2 text-lg font-bold text-[#faf8ff]">
                  @magicblock-labs/ephemeral-rollups-sdk
                </p>
                <p className="mt-2 text-sm text-[#a69ec4]">
                  Live RPC routing &amp; latency probes to{" "}
                  <span className="font-mono-num text-xs text-[#e3dcf8]">
                    devnet-router.magicblock.app
                  </span>
                  .
                </p>
              </div>

              <div className="border-t border-[#ff3d9a]/40 pt-5">
                <p className="font-mono-num text-xs font-bold uppercase text-[#ff3d9a]">
                  Live Market Data
                </p>
                <p className="font-display mt-2 text-lg font-bold text-[#faf8ff]">
                  Real SOL, BTC &amp; ETH Feeds
                </p>
                <p className="mt-2 text-sm text-[#a69ec4]">
                  Live public spot API with 8s server cache and transparent fallback badge if
                  offline.
                </p>
              </div>

              <div className="border-t border-[#ff9f1c]/40 pt-5">
                <p className="font-mono-num text-xs font-bold uppercase text-[#ff9f1c]">
                  Anchor Program
                </p>
                <p className="font-display mt-2 text-lg font-bold text-[#faf8ff]">
                  Rust ER Session Contract
                </p>
                <p className="mt-2 text-sm text-[#a69ec4]">
                  Includes <span className="font-mono-num text-xs">#[ephemeral]</span>,{" "}
                  <span className="font-mono-num text-xs">delegate_session</span>, and atomic{" "}
                  <span className="font-mono-num text-xs">undelegate_session</span>.
                </p>
              </div>

              <div className="border-t border-[#38bdf8]/40 pt-5">
                <p className="font-mono-num text-xs font-bold uppercase text-[#38bdf8]">
                  Honest Demo Scope
                </p>
                <p className="font-display mt-2 text-lg font-bold text-[#faf8ff]">
                  Devnet Only · Clearly Labeled
                </p>
                <p className="mt-2 text-sm text-[#a69ec4]">
                  Paper session credits and optional crowd heatmap are clearly labeled as demo
                  simulations — zero fabricated claims.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Adapted SmokeWindFooter placed directly below landing page — no subscribe form */}
      <SmokeWindFooter />
    </div>
  );
}

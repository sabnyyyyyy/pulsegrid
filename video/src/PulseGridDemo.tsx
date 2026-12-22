import React from "react";
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export const FPS = 30;
export const TOTAL_FRAMES = 2700; // 90 seconds (1:30 — well within Blitz V11 3-min limit)

const COLORS = {
  bg: "#090612",
  surface: "#130e24",
  surface2: "#1c1534",
  lime: "#c8ff2e",
  pink: "#ff3d9a",
  gold: "#ff9f1c",
  sky: "#38bdf8",
  ink: "#faf8ff",
  muted: "#a69ec4",
};

const BG_STYLE: React.CSSProperties = {
  backgroundColor: COLORS.bg,
  backgroundImage:
    "radial-gradient(60% 50% at 15% 15%, rgba(255,61,154,0.16), transparent 60%), radial-gradient(55% 45% at 85% 80%, rgba(200,255,46,0.13), transparent 60%)",
  color: COLORS.ink,
  fontFamily: '"Segoe UI", system-ui, -apple-system, sans-serif',
};

const Pill: React.FC<{ children: React.ReactNode; color?: string }> = ({
  children,
  color = COLORS.lime,
}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      padding: "10px 22px",
      borderRadius: 999,
      border: `1px solid ${color}66`,
      backgroundColor: `${color}18`,
      color,
      fontSize: 22,
      fontWeight: 700,
      letterSpacing: "0.06em",
      textTransform: "uppercase",
    }}
  >
    {children}
  </div>
);

/* ---------------- SCENE 1: HERO & HOOK (0:00 - 0:12) ---------------- */
const Scene1Hero: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoScale = spring({ frame, fps, config: { damping: 12, stiffness: 120 } });
  const titleOpacity = interpolate(frame, [18, 42], [0, 1], { extrapolateRight: "clamp" });
  const titleY = interpolate(frame, [18, 42], [36, 0], { extrapolateRight: "clamp" });
  const subOpacity = interpolate(frame, [45, 70], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        ...BG_STYLE,
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        padding: 90,
        textAlign: "center",
      }}
    >
      <div style={{ transform: `scale(${logoScale})`, marginBottom: 32 }}>
        <Img
          src={staticFile("pulsegrid-emblem.jpg")}
          style={{
            width: 170,
            height: 170,
            borderRadius: 36,
            border: "2px solid rgba(200,255,46,0.5)",
            boxShadow: "0 0 60px rgba(200,255,46,0.35)",
          }}
        />
      </div>

      <Pill color={COLORS.lime}>Solana Blitz V11 · Play the Market</Pill>

      <h1
        style={{
          marginTop: 28,
          marginBottom: 18,
          fontSize: 104,
          fontWeight: 900,
          letterSpacing: "-0.04em",
          lineHeight: 1.0,
          opacity: titleOpacity,
          transform: `translateY(${titleY}px)`,
        }}
      >
        PULSEGRID
        <br />
        <span
          style={{
            background: "linear-gradient(90deg, #c8ff2e, #ff9f1c, #ff3d9a)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Tap the Live Curve.
        </span>
      </h1>

      <p
        style={{
          fontSize: 34,
          color: COLORS.muted,
          maxWidth: 1120,
          lineHeight: 1.4,
          opacity: subOpacity,
        }}
      >
        100% Onchain 2D Tap-to-Strike Micro-Options Arena on Solana,
        <br />
        powered by <strong style={{ color: COLORS.ink }}>MagicBlock Ephemeral Rollups</strong>.
      </p>
    </AbsoluteFill>
  );
};

/* ---------------- SCENE 2: THE PROBLEM VS SOLUTION (0:12 - 0:27) ---------------- */
const Scene2Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const leftSlide = spring({ frame: Math.max(0, frame - 15), fps, config: { damping: 14 } });
  const rightSlide = spring({ frame: Math.max(0, frame - 45), fps, config: { damping: 14 } });

  return (
    <AbsoluteFill style={{ ...BG_STYLE, padding: 90, justifyContent: "center" }}>
      <Pill color={COLORS.pink}>01 / Why Ephemeral Rollups Matter</Pill>
      <h2
        style={{
          fontSize: 68,
          fontWeight: 800,
          letterSpacing: "-0.03em",
          marginTop: 24,
          marginBottom: 48,
        }}
      >
        Base-layer popups kill real-time market play.
      </h2>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40 }}>
        {/* Old Way */}
        <div
          style={{
            background: "rgba(255,61,154,0.08)",
            border: "1px solid rgba(255,61,154,0.35)",
            borderRadius: 28,
            padding: 44,
            opacity: leftSlide,
            transform: `translateY(${(1 - leftSlide) * 40}px)`,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 700, color: COLORS.pink, marginBottom: 18 }}>
            TRADITIONAL ONCHAIN OPTIONS
          </div>
          <ul style={{ fontSize: 30, lineHeight: 1.7, color: "#e5defa", paddingLeft: 28 }}>
            <li>Wallet signature popup on EVERY click</li>
            <li>~400ms+ L1 confirmation lag</li>
            <li>Intimidating order books &amp; Greeks</li>
            <li>Missed price breakouts</li>
          </ul>
        </div>

        {/* PulseGrid Way */}
        <div
          style={{
            background: "rgba(200,255,46,0.09)",
            border: "2px solid rgba(200,255,46,0.55)",
            borderRadius: 28,
            padding: 44,
            opacity: rightSlide,
            transform: `translateY(${(1 - rightSlide) * 40}px)`,
            boxShadow: "0 0 50px rgba(200,255,46,0.16)",
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 700, color: COLORS.lime, marginBottom: 18 }}>
            PULSEGRID + MAGICBLOCK ER
          </div>
          <ul style={{ fontSize: 30, lineHeight: 1.7, color: COLORS.ink, paddingLeft: 28 }}>
            <li>Sign ONCE → Ephemeral Session Key</li>
            <li>Zero Phantom popups on rapid taps</li>
            <li>Visual 2D Price × Time arcade grid</li>
            <li>100% Onchain on deployed sBPFv3 program</li>
          </ul>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- SCENE 3: LIVE 2D TAP-TO-STRIKE DEMO (0:27 - 0:48) ---------------- */
const Scene3GridDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Animated price curve progress (0..1)
  const curveT = interpolate(frame, [20, 420], [0, 1], { extrapolateRight: "clamp" });
  const tapped1 = frame >= 75;
  const tapped2 = frame >= 120;
  const hitNow = frame >= 280;

  const hitPop = spring({
    frame: Math.max(0, frame - 280),
    fps,
    config: { damping: 10, stiffness: 160 },
  });

  const mults = [
    ["12.40x", "11.20x", "9.80x", "8.60x", "7.90x"],
    ["6.17x", "5.40x", "4.85x", "4.40x", "4.10x"],
    ["3.25x", "3.10x", "2.95x", "2.80x", "2.70x"],
    ["1.85x", "2.15x", "2.45x", "2.75x", "3.05x"],
    ["3.25x", "3.10x", "2.95x", "2.80x", "2.70x"],
  ];

  // Build SVG live curve path rising smoothly into row 1 (6.17x HIT!)
  const points: string[] = [];
  const totalPts = 40;
  const visiblePts = Math.max(2, Math.floor(curveT * totalPts));
  for (let i = 0; i < visiblePts; i++) {
    const x = (i / (totalPts - 1)) * 100;
    const progress = i / (totalPts - 1);
    const wave = Math.sin(progress * 11) * 5;
    const climb = interpolate(progress, [0, 0.55, 1], [62, 54, 28]);
    const y = climb + wave;
    points.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }

  return (
    <AbsoluteFill style={{ ...BG_STYLE, padding: "64px 84px", justifyContent: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
        <div>
          <Pill color={COLORS.lime}>02 / Live 2D Tap-to-Strike Arena</Pill>
          <h2 style={{ fontSize: 54, fontWeight: 800, marginTop: 16 }}>
            Tap targets. Chain combos. Watch real-time hits.
          </h2>
        </div>
        <div
          style={{
            background: COLORS.surface,
            border: "1px solid rgba(255,255,255,0.14)",
            borderRadius: 999,
            padding: "14px 28px",
            fontFamily: "monospace",
            fontSize: 28,
            fontWeight: 700,
            color: COLORS.lime,
          }}
        >
          SOL/USD $56.895 ▲ · 3m–15m Grid
        </div>
      </div>

      {/* Simulated Arena Grid */}
      <div
        style={{
          position: "relative",
          display: "grid",
          gridTemplateColumns: "340px 1fr",
          borderRadius: 28,
          overflow: "hidden",
          border: hitNow ? `2px solid ${COLORS.lime}` : "1px solid rgba(255,255,255,0.14)",
          background: COLORS.surface,
          boxShadow: hitNow ? "0 0 60px rgba(200,255,46,0.35)" : "0 20px 60px rgba(0,0,0,0.5)",
          height: 540,
        }}
      >
        {/* Left Live Curve */}
        <div style={{ position: "relative", borderRight: "1px solid rgba(255,255,255,0.12)", background: "#0e0a1b" }}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: "100%", height: "100%" }}>
            <path d={points.join(" ")} fill="none" stroke={COLORS.lime} strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>

        {/* Right 5x5 Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gridTemplateRows: "repeat(5, 1fr)" }}>
          {mults.map((row, r) =>
            row.map((m, c) => {
              const isArmed1 = tapped1 && r === 1 && c === 0;
              const isArmed2 = tapped2 && r === 2 && c === 1;
              const isArmed = isArmed1 || isArmed2;
              const isHot = r <= 1;
              return (
                <div
                  key={`${r}-${c}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRight: "1px solid rgba(255,255,255,0.08)",
                    borderBottom: "1px solid rgba(255,255,255,0.08)",
                    background: isArmed
                      ? "rgba(200,255,46,0.22)"
                      : isHot
                        ? "rgba(255,61,154,0.06)"
                        : "transparent",
                    boxShadow: isArmed ? "inset 0 0 0 2px #c8ff2e" : "none",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "monospace",
                      fontSize: 28,
                      fontWeight: 800,
                      color: isArmed ? COLORS.lime : r === 0 ? COLORS.gold : isHot ? COLORS.pink : COLORS.sky,
                    }}
                  >
                    {m}
                  </span>
                  {isArmed && (
                    <span
                      style={{
                        marginTop: 6,
                        padding: "3px 12px",
                        borderRadius: 999,
                        background: COLORS.lime,
                        color: COLORS.bg,
                        fontFamily: "monospace",
                        fontSize: 16,
                        fontWeight: 800,
                      }}
                    >
                      0.10 SOL · ONCHAIN
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* HIT Celebration Toast */}
        {hitNow && (
          <div
            style={{
              position: "absolute",
              right: 36,
              top: 32,
              transform: `scale(${hitPop})`,
              background: "#090612",
              border: `2px solid ${COLORS.lime}`,
              color: COLORS.lime,
              borderRadius: 999,
              padding: "16px 32px",
              fontSize: 30,
              fontWeight: 900,
              boxShadow: "0 0 40px rgba(200,255,46,0.55)",
            }}
          >
            ⚡ BOOM! +0.62 SOL HIT (6.17x) · ResolveStrike Confirmed
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- SCENE 4: TRANSPARENT MATH & 3% REVENUE (0:48 - 1:05) ---------------- */
const Scene4MathRevenue: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 25], [0, 1], { extrapolateRight: "clamp" });

  const rows = [
    ["Deposit Model", "1:1 Onchain (0.10 SOL → 0.10 SOL Session)"],
    ["Time Horizon", "3m · 6m · 9m · 12m · 15m Buckets"],
    ["Pricing Engine", "Realized Volatility Barrier Formula (Math Tab)"],
    ["Protocol Fee", "3.0% Routed Onchain to Treasury Wallet"],
    ["Withdraw SOL", "1-Click Zero-Popup Sweep Back to Phantom"],
  ];

  return (
    <AbsoluteFill style={{ ...BG_STYLE, padding: 90, justifyContent: "center", opacity }}>
      <Pill color={COLORS.gold}>03 / Transparent Economics &amp; Sustainability</Pill>
      <h2 style={{ fontSize: 64, fontWeight: 800, marginTop: 22, marginBottom: 42 }}>
        No black-box rigging. Real onchain 3% revenue.
      </h2>

      <div
        style={{
          background: COLORS.surface,
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 28,
          overflow: "hidden",
        }}
      >
        {rows.map(([k, v], i) => (
          <div
            key={k}
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "28px 40px",
              borderBottom: i < rows.length - 1 ? "1px solid rgba(255,255,255,0.08)" : "none",
              fontSize: 28,
            }}
          >
            <span style={{ color: COLORS.muted, fontWeight: 600 }}>{k}</span>
            <span style={{ color: i === 3 ? COLORS.lime : COLORS.ink, fontFamily: "monospace", fontWeight: 700 }}>
              {v}
            </span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- SCENE 5: VERIFIED ONCHAIN PROOF (1:05 - 1:20) ---------------- */
const Scene5Proof: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 24], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ ...BG_STYLE, padding: 90, justifyContent: "center", opacity }}>
      <Pill color={COLORS.sky}>04 / Verified Onchain Proof (Solana Devnet 4.5.0)</Pill>
      <h2 style={{ fontSize: 62, fontWeight: 800, marginTop: 22, marginBottom: 38 }}>
        Deployed sBPFv3 Smart Contract + MagicBlock SDK
      </h2>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
        <div
          style={{
            background: COLORS.surface,
            border: "1px solid rgba(56,189,248,0.45)",
            borderRadius: 26,
            padding: 38,
          }}
        >
          <div style={{ fontSize: 20, color: COLORS.sky, fontWeight: 700 }}>
            DEPLOYED SOLANA DEVNET PROGRAM (sBPFv3)
          </div>
          <div
            style={{
              marginTop: 18,
              fontFamily: "monospace",
              fontSize: 24,
              color: COLORS.ink,
              wordBreak: "break-all",
              fontWeight: 700,
            }}
          >
            8Gbe8KHGXRQRRRJ26VPAWMkx2axn7MJrYVuXk2rYZuW2
          </div>
          <p style={{ marginTop: 20, fontSize: 24, color: COLORS.muted, lineHeight: 1.5 }}>
            Executes real <strong style={{ color: COLORS.ink }}>InitSession</strong>,{" "}
            <strong style={{ color: COLORS.ink }}>PlaceStrike</strong>, and{" "}
            <strong style={{ color: COLORS.ink }}>ResolveStrike</strong> onchain.
          </p>
        </div>

        <div
          style={{
            background: COLORS.surface,
            border: "1px solid rgba(200,255,46,0.45)",
            borderRadius: 26,
            padding: 38,
          }}
        >
          <div style={{ fontSize: 20, color: COLORS.lime, fontWeight: 700 }}>
            MAGICBLOCK ROUTER &amp; TREASURY FEE
          </div>
          <div style={{ marginTop: 18, fontFamily: "monospace", fontSize: 23, color: COLORS.ink, lineHeight: 1.7 }}>
            • devnet-router.magicblock.app
            <br />• router.magicblock.app (Mainnet)
            <br />• Treasury: ExDgxv…cui83T (3% Fee)
            <br />• 11/11 Automated Unit Tests Passed
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- SCENE 6: CLOSING CTA (1:20 - 1:30) ---------------- */
const Scene6Closing: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scale = spring({ frame, fps, config: { damping: 12 } });

  return (
    <AbsoluteFill
      style={{
        ...BG_STYLE,
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        textAlign: "center",
        padding: 90,
      }}
    >
      <div style={{ transform: `scale(${scale})` }}>
        <Img
          src={staticFile("pulsegrid-emblem.jpg")}
          style={{
            width: 150,
            height: 150,
            borderRadius: 34,
            border: "2px solid rgba(200,255,46,0.5)",
            boxShadow: "0 0 60px rgba(200,255,46,0.35)",
          }}
        />
      </div>

      <h2 style={{ fontSize: 88, fontWeight: 900, marginTop: 28, letterSpacing: "-0.04em" }}>
        PLAY THE MARKET WITH{" "}
        <span style={{ color: COLORS.lime }}>PULSEGRID</span>
      </h2>

      <div
        style={{
          marginTop: 26,
          fontFamily: "monospace",
          fontSize: 32,
          color: COLORS.sky,
          fontWeight: 700,
        }}
      >
        github.com/sabnyyyyyy/pulsegrid
      </div>

      <p style={{ marginTop: 22, fontSize: 26, color: COLORS.muted }}>
        Built for Solana Blitz V11 · Powered by MagicBlock Ephemeral Rollups
      </p>
    </AbsoluteFill>
  );
};

export const PulseGridDemo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <Sequence from={0} durationInFrames={360}>
        <Scene1Hero />
      </Sequence>
      <Sequence from={360} durationInFrames={450}>
        <Scene2Problem />
      </Sequence>
      <Sequence from={810} durationInFrames={630}>
        <Scene3GridDemo />
      </Sequence>
      <Sequence from={1440} durationInFrames={510}>
        <Scene4MathRevenue />
      </Sequence>
      <Sequence from={1950} durationInFrames={450}>
        <Scene5Proof />
      </Sequence>
      <Sequence from={2400} durationInFrames={300}>
        <Scene6Closing />
      </Sequence>
    </AbsoluteFill>
  );
};

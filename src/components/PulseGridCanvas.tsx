"use client";

import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  ASSETS,
  BUCKET_SECONDS,
  GRID_COLS,
  GRID_ROWS,
  formatPrice,
  type AssetSymbol,
  type GridCellSpec,
  type PriceTick,
  type StrikeOrder,
} from "@/lib/pricing";

interface PulseGridCanvasProps {
  asset: AssetSymbol;
  ticks: PriceTick[];
  cells: GridCellSpec[];
  orders: StrikeOrder[];
  nowMs: number;
  stake: number;
  sessionReady: boolean;
  selectedCellId: string | null;
  hitBanner: { text: string; key: number } | null;
  onHoverCell: (cell: GridCellSpec | null) => void;
  onTapCell: (cell: GridCellSpec) => void;
}

export function PulseGridCanvas({
  asset,
  ticks,
  cells,
  orders,
  nowMs,
  stake,
  sessionReady,
  selectedCellId,
  hitBanner,
  onHoverCell,
  onTapCell,
}: PulseGridCanvasProps) {
  const [poppedCellId, setPoppedCellId] = useState<string | null>(null);
  const latestPrice =
    ticks.length > 0 ? ticks[ticks.length - 1].price : ASSETS[asset].fallbackPrice;

  const { minPrice, maxPrice, colHeaders, rowBands } = useMemo(() => {
    if (cells.length === 0) {
      return {
        minPrice: latestPrice * 0.998,
        maxPrice: latestPrice * 1.002,
        colHeaders: [] as { colIndex: number; label: string; windowStartMs: number }[],
        rowBands: [] as { rowIndex: number; bandLow: number; bandHigh: number; bandMid: number }[],
      };
    }

    let lo = Infinity;
    let hi = -Infinity;
    for (const c of cells) {
      if (c.bandLow < lo) lo = c.bandLow;
      if (c.bandHigh > hi) hi = c.bandHigh;
    }

    const headers: { colIndex: number; label: string; windowStartMs: number }[] = [];
    for (let col = 0; col < GRID_COLS; col++) {
      const sample = cells.find((c) => c.colIndex === col);
      if (sample) {
        const secsAhead = Math.max(1, Math.round((sample.windowEndMs - nowMs) / 1000));
        const mins = Math.floor(secsAhead / 60);
        const remSecs = secsAhead % 60;
        const label =
          mins >= 1
            ? remSecs > 0
              ? `+${mins}m ${String(remSecs).padStart(2, "0")}s`
              : `+${mins}m`
            : `+${secsAhead}s`;
        headers.push({
          colIndex: col,
          label,
          windowStartMs: sample.windowStartMs,
        });
      }
    }

    const bands: { rowIndex: number; bandLow: number; bandHigh: number; bandMid: number }[] = [];
    for (let row = 0; row < GRID_ROWS; row++) {
      const sample = cells.find((c) => c.rowIndex === row && c.colIndex === 0);
      if (sample) {
        bands.push({
          rowIndex: row,
          bandLow: sample.bandLow,
          bandHigh: sample.bandHigh,
          bandMid: sample.bandMid,
        });
      }
    }

    return { minPrice: lo, maxPrice: hi, colHeaders: headers, rowBands: bands };
  }, [cells, latestPrice, nowMs]);

  const { pathD, areaD, latestYPercent } = useMemo(() => {
    const span = Math.max(maxPrice - minPrice, 0.0001);
    const clampedY = (p: number) => {
      const norm = 1 - (p - minPrice) / span;
      return Math.min(97, Math.max(3, norm * 100));
    };

    if (ticks.length < 2) {
      const y = clampedY(latestPrice);
      return {
        pathD: `M 0 ${y} L 100 ${y}`,
        areaD: `M 0 ${y} L 100 ${y} L 100 100 L 0 100 Z`,
        latestYPercent: y,
      };
    }

    const recent = ticks.slice(-36);
    const pts = recent.map((t, idx) => {
      const x = (idx / Math.max(recent.length - 1, 1)) * 100;
      const y = clampedY(t.price);
      return { x, y };
    });

    const line = pts
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
      .join(" ");
    const area = `${line} L 100 100 L 0 100 Z`;
    return {
      pathD: line,
      areaD: area,
      latestYPercent: pts[pts.length - 1].y,
    };
  }, [ticks, minPrice, maxPrice, latestPrice]);

  const ordersByCell = useMemo(() => {
    const map = new Map<string, StrikeOrder[]>();
    for (const o of orders) {
      if (o.asset !== asset) continue;
      for (const c of cells) {
        if (
          c.windowStartMs === o.colWindowStartMs &&
          Math.abs(c.bandLow - o.bandLow) < Math.max(c.bandHigh - c.bandLow, 0.001) * 0.45
        ) {
          const list = map.get(c.id) ?? [];
          list.push(o);
          map.set(c.id, list);
          break;
        }
      }
    }
    return map;
  }, [orders, cells, asset]);

  const bucketMs = BUCKET_SECONDS * 1000;
  const bucketProgressPct = ((nowMs % bucketMs) / bucketMs) * 100;
  const totalSecsLeft = Math.max(1, Math.ceil((bucketMs - (nowMs % bucketMs)) / 1000));
  const minsLeft = Math.floor(totalSecsLeft / 60);
  const secsRem = totalSecsLeft % 60;
  const countdownLabel = `${minsLeft}m ${String(secsRem).padStart(2, "0")}s`;

  const handleCellClick = (cell: GridCellSpec) => {
    setPoppedCellId(cell.id);
    setTimeout(() => setPoppedCellId((cur) => (cur === cell.id ? null : cur)), 240);
    onTapCell(cell);
  };

  return (
    <div
      className={`relative flex w-full min-w-0 flex-col overflow-hidden rounded-3xl border bg-[#130e24] transition-shadow duration-300 ${
        hitBanner
          ? "border-[#c8ff2e]/80 shadow-[0_0_50px_rgba(200,255,46,0.32)]"
          : "border-white/12 shadow-[0_20px_60px_rgba(0,0,0,0.45)]"
      }`}
    >
      {/* Celebratory floating HIT burst badge */}
      {hitBanner && (
        <div
          key={hitBanner.key}
          className="animate-pg-pop pointer-events-none absolute right-5 top-14 z-30 rounded-full border border-[#c8ff2e] bg-[#090612]/90 px-4 py-1.5 font-display text-xs font-extrabold tracking-wide text-[#c8ff2e] shadow-[0_0_28px_rgba(200,255,46,0.55)] backdrop-blur-md sm:text-sm"
        >
          ⚡ {hitBanner.text}
        </div>
      )}
      {/* Arcade Sub-header strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#18112e] px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#c8ff2e]/15 px-2.5 py-0.5 font-mono-num text-[11px] font-bold text-[#c8ff2e]">
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#c8ff2e]" />
            {ASSETS[asset].pair}
          </span>
          <span className="text-[#b9b1d4]">
            Next 3m wave in{" "}
            <strong className="font-mono-num text-[#ff9f1c]">{countdownLabel}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[#b9b1d4]">
          <span className="font-semibold">
            {sessionReady ? (
              <>
                Tap a tile to execute{" "}
                <strong className="font-mono-num text-[#c8ff2e]">{stake.toFixed(2)} SOL</strong>{" "}
                onchain
              </>
            ) : (
              <span className="text-[#ff9f1c]">
                Initialize Onchain Session above to unlock live strikes
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Vibrant Rainbow-Arcade Progress Bar */}
      <div className="h-[3px] w-full bg-white/[0.06]">
        <div
          className="h-full bg-gradient-to-r from-[#ff3d9a] via-[#ff9f1c] to-[#c8ff2e] transition-all duration-150"
          style={{ width: `${bucketProgressPct.toFixed(1)}%` }}
        />
      </div>

      {/* Main horizontal split: Price Axis | Live Neon Curve | 5×7 Arcade Tap Grid */}
      <div className="overflow-x-auto">
        <div className="grid min-w-[680px] grid-cols-[96px_215px_1fr]">
          {/* Header Row */}
          <div className="border-b border-r border-white/[0.08] bg-[#0e0a1b] px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#a69ec4]">
            Target ($)
          </div>
          <div className="flex items-center justify-between border-b border-r border-white/[0.08] bg-[#0e0a1b] px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#a69ec4]">
            <span>Live Curve</span>
            <span className="font-mono-num font-bold text-[#c8ff2e]">
              ${formatPrice(latestPrice, asset)}
            </span>
          </div>
          <div className="grid grid-cols-5 border-b border-white/[0.08] bg-[#0e0a1b]">
            {colHeaders.map((h) => (
              <div
                key={h.colIndex}
                className="border-r border-white/[0.07] px-2 py-2.5 text-center font-mono-num text-xs font-bold text-[#e5defa] last:border-r-0"
              >
                {h.label}
              </div>
            ))}
          </div>

          {/* Price Axis */}
          <div className="grid grid-rows-7 border-r border-white/[0.08] bg-[#0e0a1b]/80">
            {rowBands.map((b) => {
              const isSpotBand = latestPrice >= b.bandLow && latestPrice <= b.bandHigh;
              return (
                <div
                  key={b.rowIndex}
                  className={`flex h-[56px] flex-col justify-center border-b border-white/[0.05] px-3 text-right font-mono-num text-xs last:border-b-0 ${
                    isSpotBand
                      ? "bg-[#c8ff2e]/15 font-bold text-[#c8ff2e]"
                      : "text-[#9c94bc]"
                  }`}
                >
                  <span>{formatPrice(b.bandMid, asset)}</span>
                </div>
              );
            })}
          </div>

          {/* Live Neon Price Curve */}
          <div className="relative h-[392px] border-r border-white/10 bg-gradient-to-b from-[#120c24] via-[#0c0818] to-[#120c24]">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="h-full w-full"
              aria-label={`Live ${ASSETS[asset].pair} price curve`}
            >
              <defs>
                <linearGradient id="pgArcadeFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c8ff2e" stopOpacity="0.34" />
                  <stop offset="65%" stopColor="#ff3d9a" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#090612" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {Array.from({ length: GRID_ROWS - 1 }).map((_, idx) => {
                const y = ((idx + 1) / GRID_ROWS) * 100;
                return (
                  <line
                    key={idx}
                    x1="0"
                    y1={y}
                    x2="100"
                    y2={y}
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth="0.35"
                  />
                );
              })}

              <path d={areaD} fill="url(#pgArcadeFill)" />
              <path
                d={pathD}
                fill="none"
                stroke="#c8ff2e"
                strokeWidth="1.6"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1="0"
                y1={latestYPercent}
                x2="100"
                y2={latestYPercent}
                stroke="rgba(200,255,46,0.55)"
                strokeDasharray="2 2"
                strokeWidth="0.6"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* Pulsing Volt Lime Beacon */}
            <div
              className="pointer-events-none absolute right-[-6px] h-3 w-3 -translate-y-1/2 rounded-full bg-[#c8ff2e] shadow-[0_0_18px_#c8ff2e,0_0_32px_rgba(200,255,46,0.8)]"
              style={{ top: `${latestYPercent}%` }}
            />
          </div>

          {/* 5×7 Interactive Arcade Tap Grid */}
          <div className="relative grid h-[392px] grid-cols-5 grid-rows-7">
            <div
              className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-[#c8ff2e]/45"
              style={{ top: `${latestYPercent}%` }}
            />

            {Array.from({ length: GRID_ROWS }).map((_, row) =>
              Array.from({ length: GRID_COLS }).map((__, col) => {
                const cell = cells.find((c) => c.rowIndex === row && c.colIndex === col);
                if (!cell) return <div key={`${row}-${col}`} />;

                const cellOrders = ordersByCell.get(cell.id) ?? [];
                const activeCount = cellOrders.filter((o) => o.status === "active").length;
                const totalStakedHere = cellOrders.reduce((s, o) => s + o.stake, 0);
                const isSelected = selectedCellId === cell.id;
                const isPopped = poppedCellId === cell.id;
                const mult = cell.breakdown.multiplier;
                const isJackpot = mult >= 8.0;
                const isHot = mult >= 3.0 && mult < 8.0;

                return (
                  <button
                    key={cell.id}
                    type="button"
                    disabled={!sessionReady}
                    onMouseEnter={() => onHoverCell(cell)}
                    onFocus={() => onHoverCell(cell)}
                    onClick={() => handleCellClick(cell)}
                    aria-label={`Strike ${ASSETS[asset].pair} around ${formatPrice(
                      cell.bandMid,
                      asset
                    )} in +${cell.breakdown.timeToExpirySec}s at ${mult}x`}
                    className={`group relative flex flex-col items-center justify-center border-b border-r border-white/[0.07] px-1 text-center transition-all duration-150 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-[#c8ff2e] disabled:cursor-not-allowed disabled:opacity-50 ${
                      isPopped ? "animate-pg-pop" : ""
                    } ${
                      activeCount > 0
                        ? "bg-[#c8ff2e]/20 ring-2 ring-inset ring-[#c8ff2e] shadow-[inset_0_0_24px_rgba(200,255,46,0.25)]"
                        : isSelected
                          ? "bg-[#ff3d9a]/18"
                          : isJackpot
                            ? "bg-[#ff9f1c]/[0.04] hover:bg-[#ff9f1c]/16"
                            : isHot
                              ? "bg-[#ff3d9a]/[0.03] hover:bg-[#ff3d9a]/16"
                              : "bg-transparent hover:bg-[#38bdf8]/14"
                    }`}
                  >
                    <span
                      className={`relative z-10 flex items-center gap-0.5 font-mono-num text-xs font-bold sm:text-sm ${
                        activeCount > 0
                          ? "text-[#c8ff2e]"
                          : isJackpot
                            ? "text-[#ffb84d] group-hover:text-[#ffd280]"
                            : isHot
                              ? "text-[#ff6eb4] group-hover:text-[#ff9ed0]"
                              : "text-[#7dd3fc] group-hover:text-[#c8ff2e]"
                      }`}
                    >
                      {isJackpot && activeCount === 0 && (
                        <Sparkles className="h-2.5 w-2.5 text-[#ff9f1c]" />
                      )}
                      {mult.toFixed(2)}x
                    </span>

                    {activeCount > 0 ? (
                      <span className="relative z-10 mt-0.5 rounded-full bg-[#c8ff2e] px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#090612] shadow-sm">
                        {totalStakedHere.toFixed(2)} SOL
                      </span>
                    ) : (
                      <span className="relative z-10 font-mono-num text-[10px] text-[#837aa3] group-hover:text-[#e5defa]">
                        {cell.breakdown.impliedProbability}%
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

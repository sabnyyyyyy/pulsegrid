import { describe, expect, it } from "vitest";
import {
  ASSETS,
  GRID_COLS,
  GRID_ROWS,
  MAX_MULTIPLIER,
  MIN_MULTIPLIER,
  buildStrikeGrid,
  computeCellMultiplier,
  estimatePerSecondVol,
  evaluateStrike,
  normalCdf,
  type StrikeOrder,
} from "./pricing";

describe("PulseGrid pricing & strike engine", () => {
  it("normalCdf returns accurate symmetric probabilities", () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 4);
    expect(normalCdf(1.96)).toBeCloseTo(0.975, 2);
    expect(normalCdf(-1.96)).toBeCloseTo(0.025, 2);
  });

  it("prices far out-of-the-money bands with higher multipliers than at-the-money bands", () => {
    const atm = computeCellMultiplier({
      spotPrice: 180,
      bandLow: 179.9,
      bandHigh: 180.1,
      timeToExpirySec: 10,
      perSecVol: 0.0004,
    });
    const otm = computeCellMultiplier({
      spotPrice: 180,
      bandLow: 180.7,
      bandHigh: 180.9,
      timeToExpirySec: 10,
      perSecVol: 0.0004,
    });

    expect(otm.multiplier).toBeGreaterThan(atm.multiplier);
    expect(atm.multiplier).toBeGreaterThanOrEqual(MIN_MULTIPLIER);
    expect(otm.multiplier).toBeLessThanOrEqual(MAX_MULTIPLIER);
  });

  it("builds a complete 5x7 strike grid with valid increasing time buckets", () => {
    const nowMs = 1_700_000_002_000;
    const cells = buildStrikeGrid({
      asset: "SOL",
      spotPrice: 188.4,
      anchorPrice: 188.4,
      nowMs,
      perSecVol: 0.0005,
    });

    expect(cells).toHaveLength(GRID_COLS * GRID_ROWS);
    const col0 = cells.find((c) => c.colIndex === 0 && c.rowIndex === 3)!;
    const col4 = cells.find((c) => c.colIndex === 4 && c.rowIndex === 3)!;
    expect(col4.windowStartMs).toBeGreaterThan(col0.windowStartMs);
    expect(col0.bandHigh).toBeGreaterThan(col0.bandLow);
  });

  it("estimates non-zero bounded volatility from flat or volatile ticks", () => {
    const flatVol = estimatePerSecondVol(
      [
        { ts: 1000, price: 100 },
        { ts: 2000, price: 100 },
        { ts: 3000, price: 100 },
        { ts: 4000, price: 100 },
      ],
      ASSETS.SOL.baseStepPct
    );
    expect(flatVol).toBeGreaterThan(0);

    const highVol = estimatePerSecondVol(
      [
        { ts: 1000, price: 100 },
        { ts: 2000, price: 101.2 },
        { ts: 3000, price: 99.1 },
        { ts: 4000, price: 102.0 },
      ],
      ASSETS.SOL.baseStepPct
    );
    expect(highVol).toBeGreaterThan(flatVol);
  });

  it("resolves a strike as HIT when price enters the target band during the window, and MISS after expiry", () => {
    const baseOrder: StrikeOrder = {
      id: "stk-1",
      asset: "SOL",
      colWindowStartMs: 10_000,
      colWindowEndMs: 15_000,
      bandLow: 188.0,
      bandHigh: 189.0,
      entrySpot: 187.5,
      stake: 0.25,
      multiplier: 3.2,
      potentialPayout: 0.8,
      status: "active",
      payout: 0,
      placedAtMs: 8_000,
      erLatencyMs: 24,
      txMode: "magicblock-er-rpc",
    };

    // Before window starts — stays active even if price passes through
    const before = evaluateStrike(baseOrder, 188.5, 9_500);
    expect(before.status).toBe("active");

    // Inside window and inside band — HIT
    const hit = evaluateStrike(baseOrder, 188.5, 12_000);
    expect(hit.status).toBe("hit");
    expect(hit.payout).toBeCloseTo(0.8, 4);

    // After window ends without touching — MISS
    const miss = evaluateStrike(baseOrder, 187.2, 15_500);
    expect(miss.status).toBe("miss");
    expect(miss.payout).toBe(0);
  });
});

export type AssetSymbol = "SOL" | "BTC" | "ETH";

export interface AssetConfig {
  symbol: AssetSymbol;
  pair: string;
  name: string;
  /** Official Pyth Network Hermes Price Feed ID (hex without 0x) */
  pythFeedId: string;
  /** Base step in USD used to calibrate grid row height */
  baseStepPct: number;
  /** Fallback reference price if Pyth Hermes is temporarily unreachable */
  fallbackPrice: number;
  decimals: number;
}

export const ASSETS: Record<AssetSymbol, AssetConfig> = {
  SOL: {
    symbol: "SOL",
    pair: "SOL/USD",
    name: "Solana",
    pythFeedId: "ef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d",
    baseStepPct: 0.0035,
    fallbackPrice: 57.91,
    decimals: 3,
  },
  BTC: {
    symbol: "BTC",
    pair: "BTC/USD",
    name: "Bitcoin",
    pythFeedId: "e62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43",
    baseStepPct: 0.0022,
    fallbackPrice: 45609.0,
    decimals: 1,
  },
  ETH: {
    symbol: "ETH",
    pair: "ETH/USD",
    name: "Ethereum",
    pythFeedId: "ff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
    baseStepPct: 0.0028,
    fallbackPrice: 1492.88,
    decimals: 2,
  },
};

export const ASSET_LIST: AssetConfig[] = [ASSETS.SOL, ASSETS.BTC, ASSETS.ETH];

export const GRID_ROWS = 7; // 3 above spot, 1 at spot, 3 below spot
export const GRID_COLS = 5; // 5 future time buckets
export const BUCKET_SECONDS = 360; // 6 minutes minimum per column (+6m .. +30m)
export const HOUSE_EDGE = 0.03; // 3.0% transparent protocol spread
export const MIN_MULTIPLIER = 1.15;
export const MAX_MULTIPLIER = 8.5; // Capped to protect pool solvency against tail-risk spikes

export interface PriceTick {
  ts: number; // ms epoch
  price: number;
}

export interface MultiplierBreakdown {
  multiplier: number;
  impliedProbability: number;
  zScore: number;
  sigmaWindowUsd: number;
  distanceUsd: number;
  timeToExpirySec: number;
  houseEdgePct: number;
}

export interface GridCellSpec {
  id: string;
  colIndex: number; // 0..GRID_COLS-1
  rowIndex: number; // 0..GRID_ROWS-1 (0 = highest price)
  windowStartMs: number;
  windowEndMs: number;
  bandLow: number;
  bandHigh: number;
  bandMid: number;
  breakdown: MultiplierBreakdown;
  /** Explicitly simulated demo crowd heat (0..1) — never claimed as real users */
  simulatedCrowdHeat: number;
}

export type StrikeStatus = "active" | "hit" | "miss";

export interface StrikeOrder {
  id: string;
  asset: AssetSymbol;
  colWindowStartMs: number;
  colWindowEndMs: number;
  bandLow: number;
  bandHigh: number;
  entrySpot: number;
  stake: number;
  multiplier: number;
  potentialPayout: number;
  status: StrikeStatus;
  settledPrice?: number;
  payout: number;
  placedAtMs: number;
  erLatencyMs: number;
  txMode: "magicblock-er-rpc" | "local-er-session";
  erBlockhash?: string;
}

/**
 * Standard normal cumulative distribution approximation (Abramowitz & Stegun 7.1.26).
 */
export function normalCdf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * absX);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf = 1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-absX * absX);
  return 0.5 * (1 + sign * erf);
}

/**
 * Computes realized per-second log-return volatility from recent price ticks,
 * floored to a sane baseline so flat ticks never cause division-by-zero.
 */
export function estimatePerSecondVol(ticks: PriceTick[], baseStepPct: number): number {
  const floorVol = Math.max(baseStepPct * 0.45, 0.00012);
  if (ticks.length < 4) return floorVol;

  let sumSq = 0;
  let count = 0;
  for (let i = 1; i < ticks.length; i++) {
    const dtSec = Math.max((ticks[i].ts - ticks[i - 1].ts) / 1000, 0.2);
    if (ticks[i].price > 0 && ticks[i - 1].price > 0) {
      const r = Math.log(ticks[i].price / ticks[i - 1].price);
      sumSq += (r * r) / dtSec;
      count++;
    }
  }
  if (count === 0) return floorVol;
  const realized = Math.sqrt(sumSq / count);
  // Clamp to reasonable micro-window volatility bounds
  return Math.min(Math.max(realized, floorVol), baseStepPct * 4.0);
}

/**
 * Computes realistic barrier-touch probability using the Brownian Motion Reflection Principle:
 * P(touch barrier at distance d within T) = 2 * (1 - Phi(|d| / sigma_T)),
 * adjusted for the band width and 3% protocol edge + OTM tail-risk skew so ATM cells
 * can NEVER be exploited with inflated multipliers.
 */
export function computeCellMultiplier(params: {
  spotPrice: number;
  bandLow: number;
  bandHigh: number;
  timeToExpirySec: number;
  perSecVol: number;
}): MultiplierBreakdown {
  const { spotPrice, bandLow, bandHigh, timeToExpirySec, perSecVol } = params;
  const safeSpot = Math.max(spotPrice, 0.0001);
  const safeTime = Math.max(timeToExpirySec, 1);

  // Calibrated volatility over the target window
  const sigmaWindowUsd = Math.max(safeSpot * perSecVol * Math.sqrt(safeTime), safeSpot * 0.0005);
  const bandMid = (bandLow + bandHigh) / 2;

  // Distance to the nearest edge of the target band (0 if spot is already inside the band)
  const edgeDistanceUsd =
    safeSpot < bandLow ? bandLow - safeSpot : safeSpot > bandHigh ? safeSpot - bandHigh : 0;

  const absZ = edgeDistanceUsd / sigmaWindowUsd;

  // Reflection principle first-passage touch probability: 2 * (1 - Phi(|z|))
  // Slightly discounted for time-window entry (entering during the 3m bucket, not before it)
  const rawTouchProb = 2 * (1 - normalCdf(absZ)) * 0.84;
  const touchProb = Math.min(Math.max(rawTouchProb, 0.08), 0.84);

  // Add slight OTM tail-risk skew (0% ATM up to +4% far OTM) on top of 3% base protocol edge
  const tailSkew = Math.min(0.04, absZ * 0.015);
  const effectiveEdge = HOUSE_EDGE + tailSkew;
  const fairMult = (1 - effectiveEdge) / touchProb;
  const clampedMult = Number(
    Math.min(Math.max(fairMult, MIN_MULTIPLIER), MAX_MULTIPLIER).toFixed(2)
  );

  return {
    multiplier: clampedMult,
    impliedProbability: Number((touchProb * 100).toFixed(1)),
    zScore: Number(((bandMid - safeSpot) / sigmaWindowUsd).toFixed(2)),
    sigmaWindowUsd: Number(sigmaWindowUsd.toFixed(4)),
    distanceUsd: Number((bandMid - safeSpot).toFixed(4)),
    timeToExpirySec: Number(safeTime.toFixed(1)),
    houseEdgePct: Number((effectiveEdge * 100).toFixed(1)),
  };
}

/**
 * Generates deterministic simulated crowd heat (0..1) for demo visual density.
 * Explicitly labeled in UI as "Simulated Crowd (Demo)".
 */
export function computeSimulatedCrowdHeat(colIndex: number, rowIndex: number, anchorBucket: number): number {
  const centerDist = Math.abs(rowIndex - Math.floor(GRID_ROWS / 2));
  const wave = Math.sin((colIndex + 1) * 1.7 + rowIndex * 2.3 + (anchorBucket % 19) * 0.6);
  const base = Math.max(0.08, 0.72 - centerDist * 0.16);
  return Number(Math.min(0.95, Math.max(0.06, base + wave * 0.22)).toFixed(2));
}

/**
 * Builds the 5-column × 7-row Tap-to-Strike grid anchored to the current 5-second bucket.
 */
export function buildStrikeGrid(params: {
  asset: AssetSymbol;
  spotPrice: number;
  anchorPrice: number;
  nowMs: number;
  perSecVol: number;
}): GridCellSpec[] {
  const { asset, spotPrice, anchorPrice, nowMs, perSecVol } = params;
  const cfg = ASSETS[asset];
  const bucketMs = BUCKET_SECONDS * 1000;
  const currentBucketStart = Math.floor(nowMs / bucketMs) * bucketMs;
  const anchorBucket = Math.floor(currentBucketStart / bucketMs);

  const rowHeight = Math.max(anchorPrice * cfg.baseStepPct, 0.001);
  const halfRows = Math.floor(GRID_ROWS / 2);

  const cells: GridCellSpec[] = [];
  for (let col = 0; col < GRID_COLS; col++) {
    // Columns represent +1..+5 buckets ahead of the current active bucket
    const windowStartMs = currentBucketStart + (col + 1) * bucketMs;
    const windowEndMs = windowStartMs + bucketMs;
    const timeToExpirySec = Math.max((windowEndMs - nowMs) / 1000, 1);

    for (let row = 0; row < GRID_ROWS; row++) {
      // row 0 = highest price band; row 3 = center around anchorPrice
      const offsetFromCenter = halfRows - row;
      const bandLow = anchorPrice + (offsetFromCenter - 0.5) * rowHeight;
      const bandHigh = anchorPrice + (offsetFromCenter + 0.5) * rowHeight;
      const bandMid = (bandLow + bandHigh) / 2;

      const breakdown = computeCellMultiplier({
        spotPrice,
        bandLow,
        bandHigh,
        timeToExpirySec,
        perSecVol,
      });

      cells.push({
        id: `${asset}-${windowStartMs}-${row}`,
        colIndex: col,
        rowIndex: row,
        windowStartMs,
        windowEndMs,
        bandLow,
        bandHigh,
        bandMid,
        breakdown,
        simulatedCrowdHeat: computeSimulatedCrowdHeat(col, row, anchorBucket),
      });
    }
  }
  return cells;
}

/**
 * Evaluates whether an active strike order has HIT or MISSED given the latest price tick.
 * - If current time is inside [colWindowStartMs, colWindowEndMs] and price enters [bandLow, bandHigh], it HITS immediately.
 * - If current time passes colWindowEndMs without touching the band, it MISSES.
 */
export function evaluateStrike(
  order: StrikeOrder,
  latestPrice: number,
  nowMs: number
): StrikeOrder {
  if (order.status !== "active") return order;

  if (nowMs >= order.colWindowStartMs && nowMs <= order.colWindowEndMs) {
    if (latestPrice >= order.bandLow && latestPrice <= order.bandHigh) {
      return {
        ...order,
        status: "hit",
        settledPrice: latestPrice,
        payout: Number((order.stake * order.multiplier).toFixed(4)),
      };
    }
  }

  if (nowMs > order.colWindowEndMs) {
    return {
      ...order,
      status: "miss",
      settledPrice: latestPrice,
      payout: 0,
    };
  }

  return order;
}

export function formatPrice(price: number, asset: AssetSymbol): string {
  const decimals = ASSETS[asset].decimals;
  return price.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

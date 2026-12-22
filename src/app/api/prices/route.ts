import { NextRequest, NextResponse } from "next/server";
import { ASSETS, type AssetSymbol } from "@/lib/pricing";

const GATE_PAIR: Record<AssetSymbol, string> = {
  SOL: "SOL_USDT",
  BTC: "BTC_USDT",
  ETH: "ETH_USDT",
};

const COINGECKO_IDS: Record<AssetSymbol, string> = {
  SOL: "solana",
  BTC: "bitcoin",
  ETH: "ethereum",
};

// Keep last confirmed REAL market price in memory for brief network hiccups (never synthetic drift)
const lastLivePrice: Partial<Record<AssetSymbol, { price: number; ts: number; provider: string }>> =
  {};

function isValidAsset(val: string | null): val is AssetSymbol {
  return val === "SOL" || val === "BTC" || val === "ETH";
}

interface GateTicker {
  last?: string;
  lowest_ask?: string;
  highest_bid?: string;
}

async function fetchGateLivePrice(asset: AssetSymbol, signal: AbortSignal): Promise<number> {
  const url = `https://api.gateio.ws/api/v4/spot/tickers?currency_pair=${GATE_PAIR[asset]}`;
  const res = await fetch(url, {
    signal,
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Gate.io HTTP ${res.status}`);
  const arr = (await res.json()) as GateTicker[];
  const t = arr?.[0];
  if (!t) throw new Error("Empty Gate.io ticker");

  const bid = Number(t.highest_bid);
  const ask = Number(t.lowest_ask);
  const last = Number(t.last);

  if (Number.isFinite(bid) && Number.isFinite(ask) && bid > 0 && ask > 0) {
    return Number(((bid + ask) / 2).toFixed(ASSETS[asset].decimals));
  }
  if (Number.isFinite(last) && last > 0) {
    return last;
  }
  throw new Error("Invalid Gate.io numeric price");
}

async function fetchCoinGeckoLive(asset: AssetSymbol, signal: AbortSignal): Promise<number> {
  const id = COINGECKO_IDS[asset];
  const res = await fetch(
    `https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd`,
    { signal, cache: "no-store", headers: { Accept: "application/json" } }
  );
  if (!res.ok) throw new Error(`CoinGecko HTTP ${res.status}`);
  const data = (await res.json()) as Record<string, { usd?: number }>;
  const price = Number(data[id]?.usd);
  if (!Number.isFinite(price) || price <= 0) throw new Error("Invalid CoinGecko price");
  return price;
}

export async function GET(request: NextRequest) {
  const rawAsset = request.nextUrl.searchParams.get("asset");
  const asset: AssetSymbol = isValidAsset(rawAsset) ? rawAsset : "SOL";
  const cfg = ASSETS[asset];
  const now = Date.now();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5500);

  try {
    let price: number;
    let provider: "gateio-live" | "coingecko-live";

    try {
      price = await fetchGateLivePrice(asset, controller.signal);
      provider = "gateio-live";
    } catch {
      price = await fetchCoinGeckoLive(asset, controller.signal);
      provider = "coingecko-live";
    }

    lastLivePrice[asset] = { price, ts: now, provider };

    return NextResponse.json(
      {
        asset,
        pair: cfg.pair,
        feedId: cfg.pythFeedId,
        price,
        publishTime: now,
        fetchedAt: now,
        source: "live-market",
        provider,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    const cached = lastLivePrice[asset];
    if (cached && now - cached.ts < 30_000) {
      return NextResponse.json(
        {
          asset,
          pair: cfg.pair,
          feedId: cfg.pythFeedId,
          price: cached.price,
          publishTime: cached.ts,
          fetchedAt: now,
          source: "live-market",
          provider: `${cached.provider}-cached`,
        },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Live market feed unavailable (${err.message})`
            : "Live market feed unavailable",
      },
      { status: 503, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } finally {
    clearTimeout(timeout);
  }
}

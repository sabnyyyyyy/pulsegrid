import { NextRequest, NextResponse } from "next/server";
import {
  CLUSTER_CONFIG,
  type SolanaCluster,
  type TelemetrySnapshot,
} from "@/lib/magicblock";

async function probeRpc(url: string): Promise<{
  latencyMs: number | null;
  slot: number | null;
  blockhash: string | null;
  status: "online" | "degraded";
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  const t0 = performance.now();

  try {
    const res = await fetch(url, {
      method: "POST",
      signal: controller.signal,
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getLatestBlockhash",
        params: [{ commitment: "confirmed" }],
      }),
    });

    const latencyMs = Math.max(1, Math.round(performance.now() - t0));
    if (!res.ok) {
      return { latencyMs, slot: null, blockhash: null, status: "degraded" };
    }

    const payload = (await res.json()) as {
      result?: {
        context?: { slot?: number };
        value?: { blockhash?: string };
      };
    };

    const slot =
      typeof payload?.result?.context?.slot === "number"
        ? payload.result.context.slot
        : null;
    const blockhash = payload?.result?.value?.blockhash ?? null;

    return {
      latencyMs,
      slot,
      blockhash,
      status: blockhash ? "online" : "degraded",
    };
  } catch {
    return { latencyMs: null, slot: null, blockhash: null, status: "degraded" };
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: NextRequest) {
  const rawCluster = request.nextUrl.searchParams.get("cluster");
  const cluster: SolanaCluster = rawCluster === "mainnet-beta" ? "mainnet-beta" : "devnet";
  const cfg = CLUSTER_CONFIG[cluster];

  const [er, l1] = await Promise.all([
    probeRpc(cfg.magicRouterUrl),
    probeRpc(cfg.solanaRpc),
  ]);

  let speedupLabel = `Live ${cfg.shortLabel} probe active`;
  if (er.latencyMs !== null && l1.latencyMs !== null && er.latencyMs > 0) {
    const ratio = l1.latencyMs / er.latencyMs;
    speedupLabel =
      ratio >= 1.05
        ? `${ratio.toFixed(1)}x faster RPC RTT (${er.latencyMs}ms ER vs ${l1.latencyMs}ms L1)`
        : `ER ${er.latencyMs}ms RTT · Sub-50ms ER block finality vs ~400ms L1`;
  }

  const snapshot: TelemetrySnapshot = {
    cluster,
    checkedAt: new Date().toISOString(),
    magicblockRouterUrl: cfg.magicRouterUrl,
    solanaRpcUrl: cfg.solanaRpc,
    erLatencyMs: er.latencyMs,
    l1LatencyMs: l1.latencyMs,
    erSlot: er.slot,
    l1Slot: l1.slot,
    erBlockhash: er.blockhash,
    erStatus: er.status,
    l1Status: l1.status,
    speedupLabel,
  };

  return NextResponse.json(snapshot, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

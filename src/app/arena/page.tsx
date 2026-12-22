"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useWallet } from "@solana/wallet-adapter-react";
import { Keypair, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  Flame,
  Gauge,
  History,
  KeyRound,
  Layers,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { playHitSound, playMissSound, playTapSound } from "@/lib/sound";
import {
  ASSETS,
  ASSET_LIST,
  buildStrikeGrid,
  estimatePerSecondVol,
  evaluateStrike,
  formatPrice,
  type AssetSymbol,
  type GridCellSpec,
  type PriceTick,
  type StrikeOrder,
} from "@/lib/pricing";
import {
  CLUSTER_CONFIG,
  PULSEGRID_DEVNET_PROGRAM_ID,
  PULSEGRID_TREASURY_WALLET,
  buildInitOnchainSessionTx,
  buildSettlementTransaction,
  classifyWalletError,
  createEphemeralSessionKeypair,
  createSolanaConnection,
  decodePulseSessionAccount,
  getProgramIdForCluster,
  getSolanaExplorerAddressUrl,
  getSolanaExplorerTxUrl,
  sendOnchainPlaceStrike,
  sendOnchainResolveStrike,
  sendWithdrawSessionSol,
  type SolanaCluster,
  type TelemetrySnapshot,
} from "@/lib/magicblock";
import { PulseGridCanvas } from "@/components/PulseGridCanvas";

const WalletMultiButton = dynamic(
  () =>
    import("@solana/wallet-adapter-react-ui").then((mod) => mod.WalletMultiButton),
  { ssr: false }
);

const STAKE_PRESETS = [0.01, 0.02, 0.05, 0.1];
const INITIAL_SESSION_SOL = 0.1;

type RightTab = "strikes" | "history" | "telemetry" | "inspector";

interface TxHistoryItem {
  id: string;
  kind:
    | "INIT_SESSION"
    | "PLACE_STRIKE"
    | "RESOLVE_STRIKE"
    | "COMMIT_SETTLEMENT"
    | "WITHDRAW_SOL";
  cluster: SolanaCluster;
  asset: AssetSymbol;
  summary: string;
  latencyMs?: number;
  signature: string;
  ts: number;
}

const TX_HISTORY_KEY = "pulsegrid_onchain_tx_v2";
const SESSION_ACCT_PREFIX = "pulsegrid_session_acct_v1_";

interface PriceApiResponse {
  asset: AssetSymbol;
  pair: string;
  feedId: string;
  price: number;
  publishTime: number;
  fetchedAt: number;
  source: "live-market";
  provider: string;
}

export default function ArenaPage() {
  const { publicKey, sendTransaction, connected } = useWallet();

  // Cluster & live market state
  const [cluster, setCluster] = useState<SolanaCluster>("devnet");
  const [asset, setAsset] = useState<AssetSymbol>("SOL");
  const [ticks, setTicks] = useState<PriceTick[]>([]);
  const [anchorPrice, setAnchorPrice] = useState<number>(ASSETS.SOL.fallbackPrice);
  const [feedOnline, setFeedOnline] = useState<boolean>(false);
  const [feedProvider, setFeedProvider] = useState<string>("connecting");
  const [feedError, setFeedError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // 100% Onchain Session State (owned by deployed program 8Gbe8K...ZuW2)
  const [sessionAccountAddr, setSessionAccountAddr] = useState<string | null>(null);
  const [sessionAuthorityAddr, setSessionAuthorityAddr] = useState<string | null>(null);
  const [initializingSession, setInitializingSession] = useState<boolean>(false);
  const [balance, setBalance] = useState<number>(0);
  const [stake, setStake] = useState<number>(0.01);
  const [orders, setOrders] = useState<StrikeOrder[]>([]);
  const [streak, setStreak] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [hitBanner, setHitBanner] = useState<{ text: string; key: number } | null>(null);
  const [hoveredCell, setHoveredCell] = useState<GridCellSpec | null>(null);
  const [activeTab, setActiveTab] = useState<RightTab>("strikes");
  const [toast, setToast] = useState<{ kind: "hit" | "miss" | "info" | "error"; text: string } | null>(null);

  // Telemetry & Tx History
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot | null>(null);
  const [telemetryLoading, setTelemetryLoading] = useState<boolean>(false);
  const [settling, setSettling] = useState<boolean>(false);
  const [withdrawing, setWithdrawing] = useState<boolean>(false);
  const [lastSettlementSig, setLastSettlementSig] = useState<string | null>(null);
  const [txError, setTxError] = useState<string | null>(null);
  const [txHistory, setTxHistory] = useState<TxHistoryItem[]>([]);

  // In-memory Ephemeral Session Keypair & Session Account Pubkey (NEVER logged or stored in localStorage)
  const sessionKeyRef = useRef<Keypair | null>(null);
  const sessionAccountRef = useRef<PublicKey | null>(null);
  const balanceRef = useRef<number>(0);
  const activeCountRef = useRef<number>(0);

  useEffect(() => {
    balanceRef.current = balance;
  }, [balance]);

  useEffect(() => {
    activeCountRef.current = orders.filter((o) => o.status === "active").length;
  }, [orders]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(TX_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TxHistoryItem[];
        if (Array.isArray(parsed)) setTxHistory(parsed.slice(0, 50));
      }
    } catch {
      // ignore
    }
  }, []);

  const pushTxHistory = useCallback((item: TxHistoryItem) => {
    setTxHistory((prev) => {
      const next = [item, ...prev].slice(0, 50);
      try {
        window.localStorage.setItem(TX_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Restore the user's last public onchain PulseSessionAccount balance when Phantom reconnects
  // (Stores ONLY the public account address — NEVER any private key)
  useEffect(() => {
    if (!connected || !publicKey) return;
    const walletKey = `${SESSION_ACCT_PREFIX}${publicKey.toBase58()}`;
    try {
      const savedAcct = window.localStorage.getItem(walletKey);
      if (!savedAcct) return;
      const acctPubkey = new PublicKey(savedAcct);
      const conn = createSolanaConnection(cluster);
      void conn
        .getAccountInfo(acctPubkey, "confirmed")
        .then((info) => {
          if (!info?.data) return;
          const decoded = decodePulseSessionAccount(info.data);
          const solBal = Number(decoded.balanceLamports) / LAMPORTS_PER_SOL;
          sessionAccountRef.current = acctPubkey;
          setSessionAccountAddr(savedAcct);
          balanceRef.current = solBal;
          setBalance(solBal);
        })
        .catch(() => {
          // ignore transient RPC errors
        });
    } catch {
      // ignore invalid stored pubkey
    }
  }, [connected, publicKey, cluster]);

  // Sync real onchain PulseSessionAccount balance from Solana Devnet
  const syncOnchainSession = useCallback(async () => {
    const acct = sessionAccountRef.current;
    if (!acct) return;
    try {
      const conn = createSolanaConnection("devnet");
      const info = await conn.getAccountInfo(acct, "confirmed");
      if (info?.data) {
        const decoded = decodePulseSessionAccount(info.data);
        const solBal = Number(decoded.balanceLamports) / LAMPORTS_PER_SOL;
        balanceRef.current = solBal;
        setBalance(solBal);
      }
    } catch {
      // ignore transient RPC read errors
    }
  }, []);

  // Step 1: 1-Click Phantom Signature to create REAL Onchain PulseSessionAccount on Devnet or Mainnet
  const handleCreateOnchainSession = useCallback(async () => {
    setTxError(null);
    const cfg = CLUSTER_CONFIG[cluster];
    if (!connected || !publicKey) {
      setTxError(`Connect Phantom (${cfg.label}) first to initialize your onchain session.`);
      return;
    }

    setInitializingSession(true);
    try {
      const sessionAuthority = createEphemeralSessionKeypair();
      const sessionAccount = Keypair.generate();

      const tx = await buildInitOnchainSessionTx({
        payer: publicKey,
        sessionAuthority,
        sessionAccount,
        initialSessionSol: INITIAL_SESSION_SOL,
        gasFundSol: INITIAL_SESSION_SOL,
        cluster,
      });

      const connection = createSolanaConnection(cluster);
      const signature = await sendTransaction(tx, connection, { skipPreflight: false });
      // Confirm with bounded 8s timeout so UI never hangs if public RPC WS stalls
      await Promise.race([
        connection.confirmTransaction(signature, "confirmed"),
        new Promise((r) => setTimeout(r, 8000)),
      ]);

      sessionKeyRef.current = sessionAuthority;
      sessionAccountRef.current = sessionAccount.publicKey;
      const newAcctStr = sessionAccount.publicKey.toBase58();
      setSessionAuthorityAddr(sessionAuthority.publicKey.toBase58());
      setSessionAccountAddr(newAcctStr);
      try {
        window.localStorage.setItem(`${SESSION_ACCT_PREFIX}${publicKey.toBase58()}`, newAcctStr);
      } catch {
        // ignore storage quota errors
      }
      balanceRef.current = INITIAL_SESSION_SOL;
      setBalance(INITIAL_SESSION_SOL);
      setOrders([]);
      setStreak(0);

      pushTxHistory({
        id: `init-${Date.now()}`,
        kind: "INIT_SESSION",
        cluster,
        asset,
        summary: `InitSession (${INITIAL_SESSION_SOL.toFixed(2)} SOL deposited 1:1)`,
        signature,
        ts: Date.now(),
      });

      setToast({
        kind: "hit",
        text: `Onchain Session LIVE on ${cfg.label}! Every tap now executes onchain with zero Phantom popups.`,
      });
    } catch (err) {
      setTxError(classifyWalletError(err, cluster));
    } finally {
      setInitializingSession(false);
    }
  }, [asset, cluster, connected, publicKey, pushTxHistory, sendTransaction]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  // Fetch 100% live market prices (no synthetic fallback)
  useEffect(() => {
    let active = true;
    setTicks([]);
    setFeedOnline(false);
    setFeedError(null);

    const fetchPrice = async () => {
      try {
        const res = await fetch(`/api/prices?asset=${asset}`, { cache: "no-store" });
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error || `HTTP ${res.status}`);
        }
        const data = (await res.json()) as PriceApiResponse;
        if (!active) return;

        setFeedOnline(true);
        setFeedProvider(data.provider);
        setFeedError(null);

        setTicks((prev) => [...prev, { ts: data.fetchedAt, price: data.price }].slice(-60));

        setAnchorPrice((prevAnchor) => {
          const step = Math.max(data.price * ASSETS[asset].baseStepPct, 0.001);
          if (
            prevAnchor === ASSETS[asset].fallbackPrice ||
            Math.abs(data.price - prevAnchor) > step * 2.3
          ) {
            return data.price;
          }
          return prevAnchor;
        });
      } catch (err) {
        if (!active) return;
        setFeedOnline(false);
        setFeedError(
          err instanceof Error ? err.message : "Live market feed temporarily unreachable"
        );
      }
    };

    fetchPrice();
    const id = setInterval(fetchPrice, 1200);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [asset]);

  const refreshTelemetry = useCallback(async () => {
    setTelemetryLoading(true);
    try {
      const res = await fetch(`/api/telemetry?cluster=${cluster}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as TelemetrySnapshot;
        setTelemetry(data);
      }
    } catch {
      // keep previous snapshot
    } finally {
      setTelemetryLoading(false);
    }
  }, [cluster]);

  useEffect(() => {
    refreshTelemetry();
    const id = setInterval(refreshTelemetry, 15000);
    return () => clearInterval(id);
  }, [refreshTelemetry]);

  const latestPrice =
    ticks.length > 0 ? ticks[ticks.length - 1].price : ASSETS[asset].fallbackPrice;

  const perSecVol = useMemo(
    () => estimatePerSecondVol(ticks, ASSETS[asset].baseStepPct),
    [ticks, asset]
  );

  const cells = useMemo(
    () =>
      buildStrikeGrid({
        asset,
        spotPrice: latestPrice,
        anchorPrice,
        nowMs,
        perSecVol,
      }),
    [asset, latestPrice, anchorPrice, nowMs, perSecVol]
  );

  // Resolve strikes & automatically broadcast REAL ResolveStrike onchain to 8Gbe8K...ZuW2
  useEffect(() => {
    if (ticks.length === 0) return;
    const newlyResolved: StrikeOrder[] = [];

    setOrders((prev) => {
      let changed = false;
      let creditDelta = 0;
      let hitCount = 0;
      let missCount = 0;
      let latestHitMsg: string | null = null;
      let latestMissMsg: string | null = null;

      const next = prev.map((order) => {
        if (order.status !== "active" || order.asset !== asset) return order;
        const evaluated = evaluateStrike(order, latestPrice, nowMs);
        if (evaluated.status !== order.status) {
          changed = true;
          newlyResolved.push(evaluated);
          if (evaluated.status === "hit") {
            hitCount += 1;
            creditDelta += evaluated.payout;
            latestHitMsg = `ONCHAIN HIT! +${evaluated.payout.toFixed(2)} SOL (${evaluated.multiplier.toFixed(2)}x on ${ASSETS[asset].pair})`;
          } else if (evaluated.status === "miss") {
            missCount += 1;
            latestMissMsg = `Window closed (${ASSETS[asset].pair} @ $${formatPrice(latestPrice, asset)}) — resolving onchain`;
          }
        }
        return evaluated;
      });

      if (changed) {
        if (creditDelta > 0) {
          setBalance((b) => Number((b + creditDelta).toFixed(4)));
        }
        if (hitCount > 0) {
          setStreak((s) => {
            const nextStreak = s + hitCount;
            playHitSound(nextStreak, soundEnabled);
            return nextStreak;
          });
          setHitBanner({ text: `+${creditDelta.toFixed(2)} SOL HIT!`, key: Date.now() });
          setTimeout(() => setHitBanner(null), 2200);
        } else if (missCount > 0) {
          setStreak(0);
          playMissSound(soundEnabled);
        }
        if (latestHitMsg) setToast({ kind: "hit", text: latestHitMsg });
        else if (latestMissMsg) setToast({ kind: "miss", text: latestMissMsg });
        return next;
      }
      return prev;
    });

    // Send real onchain ResolveStrike tx for each resolved order using Ephemeral Session Key
    if (newlyResolved.length > 0 && sessionKeyRef.current && sessionAccountRef.current) {
      const kp = sessionKeyRef.current;
      const acct = sessionAccountRef.current;
      newlyResolved.forEach((o) => {
        void sendOnchainResolveStrike({
          sessionAuthority: kp,
          sessionAccountPubkey: acct,
          stakeSol: o.stake,
          multiplier: o.multiplier,
          hit: o.status === "hit",
        })
          .then(({ signature }) => {
            pushTxHistory({
              id: `res-${o.id}`,
              kind: "RESOLVE_STRIKE",
              cluster: "devnet",
              asset: o.asset,
              summary:
                o.status === "hit"
                  ? `ResolveStrike HIT (+${o.payout.toFixed(2)} SOL)`
                  : `ResolveStrike MISS (-${o.stake.toFixed(2)} SOL)`,
              signature,
              ts: Date.now(),
            });
            setTimeout(() => void syncOnchainSession(), 1800);
          })
          .catch(() => {
            // keep local state if RPC briefly congested
          });
      });
    }
  }, [latestPrice, nowMs, asset, ticks.length, soundEnabled, pushTxHistory, syncOnchainSession]);

  // Real zero-popup onchain PlaceStrike on 8Gbe8K...ZuW2!
  const handleTapCell = useCallback(
    async (cell: GridCellSpec) => {
      if (!sessionKeyRef.current || !sessionAccountRef.current) {
        setToast({
          kind: "error",
          text: "Click 'Start Onchain Session' first to deploy your session account on Solana Devnet.",
        });
        return;
      }
      if (!Number.isFinite(stake) || stake <= 0 || stake > 1.0) {
        setToast({ kind: "error", text: "Invalid stake size." });
        return;
      }
      if (activeCountRef.current >= 32) {
        setToast({ kind: "error", text: "Max 32 concurrent active strikes reached." });
        return;
      }
      if (balanceRef.current < stake) {
        setToast({
          kind: "error",
          text: "Insufficient onchain session balance. Start a new session or lower stake.",
        });
        return;
      }

      balanceRef.current = Number((balanceRef.current - stake).toFixed(4));
      activeCountRef.current += 1;
      setBalance(balanceRef.current);
      setHoveredCell(cell);
      playTapSound(cell.breakdown.multiplier, soundEnabled);

      try {
        const res = await sendOnchainPlaceStrike({
          sessionAuthority: sessionKeyRef.current,
          sessionAccountPubkey: sessionAccountRef.current,
          stakeSol: stake,
          multiplier: cell.breakdown.multiplier,
          cluster,
        });

        const newOrder: StrikeOrder = {
          id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          asset,
          colWindowStartMs: cell.windowStartMs,
          colWindowEndMs: cell.windowEndMs,
          bandLow: cell.bandLow,
          bandHigh: cell.bandHigh,
          entrySpot: latestPrice,
          stake,
          multiplier: cell.breakdown.multiplier,
          potentialPayout: Number((stake * cell.breakdown.multiplier).toFixed(4)),
          status: "active",
          payout: 0,
          placedAtMs: Date.now(),
          erLatencyMs: res.erLatencyMs,
          txMode: "magicblock-er-rpc",
          erBlockhash: res.blockhash,
        };

        setOrders((prev) => [newOrder, ...prev].slice(0, 60));
        pushTxHistory({
          id: newOrder.id,
          kind: "PLACE_STRIKE",
          cluster,
          asset,
          summary: `PlaceStrike ${cell.breakdown.multiplier.toFixed(2)}x (${stake.toFixed(2)} SOL)`,
          latencyMs: res.erLatencyMs,
          signature: res.signature,
          ts: Date.now(),
        });
        setToast({
          kind: "info",
          text: `ONCHAIN PlaceStrike ${cell.breakdown.multiplier.toFixed(2)}x sent (${res.erLatencyMs}ms) · tx ${res.signature.slice(0, 8)}…`,
        });
      } catch (err) {
        // Revert optimistic deduction if RPC rejects
        balanceRef.current = Number((balanceRef.current + stake).toFixed(4));
        activeCountRef.current = Math.max(0, activeCountRef.current - 1);
        setBalance(balanceRef.current);
        setToast({ kind: "error", text: classifyWalletError(err, cluster) });
      }
    },
    [asset, cluster, latestPrice, pushTxHistory, soundEnabled, stake]
  );

  const handleQuickCombo = useCallback(
    (combo: "breakout-up" | "breakdown-down" | "straddle") => {
      if (cells.length === 0) return;
      const pick = (col: number, row: number) =>
        cells.find((c) => c.colIndex === col && c.rowIndex === row);

      let targets: (GridCellSpec | undefined)[] = [];
      if (combo === "breakout-up") targets = [pick(0, 2), pick(1, 1)];
      else if (combo === "breakdown-down") targets = [pick(0, 4), pick(1, 5)];
      else targets = [pick(1, 2), pick(1, 4)];

      targets.forEach((cell) => {
        if (cell) void handleTapCell(cell);
      });
    },
    [cells, handleTapCell]
  );

  const prevPrice = ticks.length >= 2 ? ticks[ticks.length - 2].price : latestPrice;
  const priceDelta = latestPrice - prevPrice;

  const stats = useMemo(() => {
    const wins = orders.filter((o) => o.status === "hit").length;
    const losses = orders.filter((o) => o.status === "miss").length;
    const active = orders.filter((o) => o.status === "active").length;
    const settled = wins + losses;
    const winRate = settled > 0 ? Math.round((wins / settled) * 100) : 0;
    const bestMult = orders
      .filter((o) => o.status === "hit")
      .reduce((m, o) => Math.max(m, o.multiplier), 0);
    const netPnl = sessionAccountAddr
      ? Number((balance - INITIAL_SESSION_SOL).toFixed(3))
      : 0;
    const avgErLatencyMs =
      orders.length > 0
        ? Math.round(orders.reduce((acc, o) => acc + o.erLatencyMs, 0) / orders.length)
        : telemetry?.erLatencyMs ?? 0;

    let rank = "Rookie";
    if (wins >= 8 || netPnl >= 1.5) rank = "Pulse Legend";
    else if (wins >= 4 || netPnl >= 0.5) rank = "Grid Sniper";
    else if (wins >= 1) rank = "Scalper";

    return { wins, losses, active, winRate, bestMult, netPnl, avgErLatencyMs, rank };
  }, [orders, balance, sessionAccountAddr, telemetry]);

  const handleCommitToSolana = useCallback(async () => {
    setTxError(null);
    const cfg = CLUSTER_CONFIG[cluster];
    if (!connected || !publicKey) {
      setTxError(`Connect Phantom set to ${cfg.label} first.`);
      setActiveTab("telemetry");
      return;
    }

    setSettling(true);
    try {
      const tx = await buildSettlementTransaction(
        publicKey,
        {
          app: "PulseGrid",
          event: "SolanaBlitzV11",
          cluster,
          asset,
          strikes: orders.length,
          wins: stats.wins,
          losses: stats.losses,
          netPnl: stats.netPnl,
          avgErLatencyMs: stats.avgErLatencyMs,
          ts: Date.now(),
        },
        cluster
      );

      const connection = createSolanaConnection(cluster);
      const signature = await sendTransaction(tx, connection, { skipPreflight: false });
      // Confirm with bounded 8s timeout so UI never hangs if public RPC WS stalls
      await Promise.race([
        connection.confirmTransaction(signature, "confirmed"),
        new Promise((r) => setTimeout(r, 8000)),
      ]);

      setLastSettlementSig(signature);
      pushTxHistory({
        id: `tx-${Date.now()}`,
        kind: "COMMIT_SETTLEMENT",
        cluster,
        asset,
        summary: `Commit Receipt (${orders.length} strikes, ${stats.netPnl >= 0 ? "+" : ""}${stats.netPnl.toFixed(2)} SOL)`,
        signature,
        ts: Date.now(),
      });
      setActiveTab("history");
      setToast({
        kind: "hit",
        text: `Session receipt committed on ${cfg.label}! View in Tx tab.`,
      });
    } catch (err) {
      setTxError(classifyWalletError(err, cluster));
      setActiveTab("telemetry");
    } finally {
      setSettling(false);
    }
  }, [asset, cluster, connected, orders.length, publicKey, pushTxHistory, sendTransaction, stats]);

  const handleWithdrawSession = useCallback(async () => {
    setTxError(null);
    if (!sessionKeyRef.current || !publicKey) {
      setTxError("No active onchain session or connected Phantom wallet to withdraw to.");
      return;
    }
    setWithdrawing(true);
    try {
      let totalWithdrawn = 0;

      // 1. If user has positive Devnet profit & House Vault is configured on server, pay real Devnet SOL profit!
      if (cluster === "devnet" && stats.netPnl > 0.001 && sessionAccountAddr) {
        try {
          const payoutRes = await fetch("/api/payout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              recipient: publicKey.toBase58(),
              sessionAccount: sessionAccountAddr,
              profitSol: stats.netPnl,
              cluster: "devnet",
            }),
          });
          if (payoutRes.ok) {
            const payoutData = (await payoutRes.json()) as {
              signature: string;
              paidSol: number;
            };
            totalWithdrawn += payoutData.paidSol;
            pushTxHistory({
              id: `payout-${Date.now()}`,
              kind: "WITHDRAW_SOL",
              cluster: "devnet",
              asset,
              summary: `House Vault Profit Payout (+${payoutData.paidSol.toFixed(4)} Devnet SOL)`,
              signature: payoutData.signature,
              ts: Date.now(),
            });
          }
        } catch {
          // Proceed with reclaiming Session Key SOL even if House Vault is not configured
        }
      }

      // 2. Sweep remaining SOL from Ephemeral Session Key back to Phantom
      const { signature, withdrawnSol } = await sendWithdrawSessionSol({
        sessionAuthority: sessionKeyRef.current,
        recipientWallet: publicKey,
        cluster,
      });
      totalWithdrawn += withdrawnSol;

      pushTxHistory({
        id: `wd-${Date.now()}`,
        kind: "WITHDRAW_SOL",
        cluster,
        asset,
        summary: `Reclaimed ${withdrawnSol.toFixed(5)} SOL from Session Key to Phantom`,
        signature,
        ts: Date.now(),
      });

      sessionKeyRef.current = null;
      sessionAccountRef.current = null;
      setSessionAuthorityAddr(null);
      setSessionAccountAddr(null);
      try {
        window.localStorage.removeItem(`${SESSION_ACCT_PREFIX}${publicKey.toBase58()}`);
      } catch {
        // ignore
      }
      balanceRef.current = 0;
      setBalance(0);
      setActiveTab("history");
      setToast({
        kind: "hit",
        text: `Withdrew ${totalWithdrawn.toFixed(4)} SOL total to your Phantom wallet! Check Tx tab.`,
      });
    } catch (err) {
      setTxError(classifyWalletError(err, cluster));
    } finally {
      setWithdrawing(false);
    }
  }, [asset, cluster, publicKey, pushTxHistory, sessionAccountAddr, stats.netPnl]);

  const handleExportReceipt = useCallback(() => {
    const receipt = {
      app: "PulseGrid",
      hackathon: "Solana Blitz V11 — Play the Market",
      exportedAt: new Date().toISOString(),
      network: `${CLUSTER_CONFIG[cluster].label} + ${CLUSTER_CONFIG[cluster].routerHost}`,
      deployedDevnetProgramId: PULSEGRID_DEVNET_PROGRAM_ID,
      sessionAccountAddress: sessionAccountAddr,
      sessionAuthorityPubkey: sessionAuthorityAddr,
      connectedWallet: publicKey?.toBase58() ?? null,
      settlementSignature: lastSettlementSig,
      explorerUrl: lastSettlementSig ? getSolanaExplorerTxUrl(lastSettlementSig, cluster) : null,
      telemetrySnapshot: telemetry,
      summary: {
        startingSessionSol: INITIAL_SESSION_SOL,
        currentSessionSol: balance,
        netPnlSol: stats.netPnl,
        totalStrikes: orders.length,
        wins: stats.wins,
        losses: stats.losses,
        avgErLatencyMs: stats.avgErLatencyMs,
      },
      onchainTransactions: txHistory.slice(0, 25),
    };

    const blob = new Blob([JSON.stringify(receipt, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pulsegrid-onchain-receipt-${asset.toLowerCase()}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [
    asset,
    balance,
    cluster,
    lastSettlementSig,
    orders.length,
    publicKey,
    sessionAccountAddr,
    sessionAuthorityAddr,
    stats,
    telemetry,
    txHistory,
  ]);

  const inspectedCell = hoveredCell ?? cells[Math.floor(cells.length / 2)] ?? null;
  const sessionReady = Boolean(sessionAccountAddr && sessionAuthorityAddr);

  return (
    <div
      className="min-h-screen bg-[#090612] text-[#faf8ff]"
      style={{
        backgroundImage:
          "radial-gradient(60% 45% at 15% 0%, rgba(255,61,154,0.12), transparent 60%), radial-gradient(50% 40% at 88% 8%, rgba(200,255,46,0.09), transparent 55%)",
      }}
    >
      {/* Top Onchain Control Rail */}
      <header className="sticky top-0 z-30 border-b border-white/[0.09] bg-[#090612]/88 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#a69ec4] transition-colors hover:text-[#c8ff2e]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/pulsegrid-emblem.jpg"
                alt="PulseGrid"
                className="h-6 w-6 rounded-md border border-white/15 object-cover"
              />
              <span className="font-display font-extrabold tracking-[0.18em] text-[#faf8ff] uppercase">
                PulseGrid
              </span>
            </Link>

            <div
              role="group"
              aria-label="Select trading asset"
              className="flex items-center rounded-full border border-white/12 bg-[#130e24] p-0.5"
            >
              {ASSET_LIST.map((item) => (
                <button
                  key={item.symbol}
                  type="button"
                  onClick={() => setAsset(item.symbol)}
                  className={`rounded-full px-3.5 py-1 font-mono-num text-xs font-bold transition-all ${
                    asset === item.symbol
                      ? "bg-[#c8ff2e] text-[#090612] shadow-[0_0_16px_rgba(200,255,46,0.4)]"
                      : "text-[#a69ec4] hover:text-white"
                  }`}
                >
                  {item.symbol}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`font-mono-num text-lg font-bold transition-colors sm:text-xl ${
                  priceDelta > 0
                    ? "text-[#c8ff2e]"
                    : priceDelta < 0
                      ? "text-[#ff3d9a]"
                      : "text-[#faf8ff]"
                }`}
              >
                ${formatPrice(latestPrice, asset)}
              </span>
              {priceDelta !== 0 && (
                <span
                  className={`font-mono-num text-[11px] font-bold ${
                    priceDelta > 0 ? "text-[#c8ff2e]" : "text-[#ff3d9a]"
                  }`}
                >
                  {priceDelta > 0 ? "▲" : "▼"}
                </span>
              )}
              {feedOnline ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c8ff2e]/40 bg-[#c8ff2e]/12 px-2.5 py-0.5 font-mono-num text-[10px] font-bold text-[#c8ff2e]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#c8ff2e]" />
                  LIVE · {feedProvider.replace("-live", "").toUpperCase()}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#ff9f1c]/40 bg-[#ff9f1c]/12 px-2.5 py-0.5 font-mono-num text-[10px] font-bold text-[#ffd280]">
                  RECONNECTING…
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Select Solana network"
              className="flex items-center rounded-full border border-white/12 bg-[#130e24] p-0.5 text-[11px] font-bold"
            >
              <button
                type="button"
                onClick={() => {
                  setCluster("devnet");
                  setTxError(null);
                }}
                className={`rounded-full px-2.5 py-1 transition-all ${
                  cluster === "devnet"
                    ? "bg-[#38bdf8] text-[#090612]"
                    : "text-[#a69ec4] hover:text-white"
                }`}
              >
                Devnet
              </button>
              <button
                type="button"
                onClick={() => {
                  setCluster("mainnet-beta");
                  setTxError(null);
                }}
                className={`rounded-full px-2.5 py-1 transition-all ${
                  cluster === "mainnet-beta"
                    ? "bg-[#ff3d9a] text-[#faf8ff] shadow-[0_0_14px_rgba(255,61,154,0.45)]"
                    : "text-[#a69ec4] hover:text-white"
                }`}
              >
                Mainnet
              </button>
            </div>

            {streak > 0 && (
              <div className="animate-pg-pop inline-flex items-center gap-1 rounded-full border border-[#ff9f1c]/50 bg-[#ff9f1c]/20 px-3 py-1 font-mono-num text-xs font-bold text-[#ffd280]">
                <Flame className="h-3.5 w-3.5 text-[#ff9f1c]" />
                {streak}x STREAK
              </div>
            )}

            <div className="flex items-center gap-2 rounded-full border border-white/12 bg-[#130e24] px-3.5 py-1.5 text-xs">
              <span className="font-semibold text-[#a69ec4]">Onchain</span>
              <span className="font-mono-num font-bold text-[#faf8ff]">
                {balance.toFixed(2)} SOL
              </span>
              {sessionReady && (
                <span
                  className={`font-mono-num text-[11px] font-bold ${
                    stats.netPnl >= 0 ? "text-[#c8ff2e]" : "text-[#ff3d9a]"
                  }`}
                >
                  ({stats.netPnl >= 0 ? "+" : ""}
                  {stats.netPnl.toFixed(2)})
                </span>
              )}
            </div>

            {sessionReady && (
              <button
                type="button"
                onClick={handleWithdrawSession}
                disabled={withdrawing}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#ff9f1c]/55 bg-[#ff9f1c]/15 px-3.5 text-xs font-extrabold text-[#ffd280] transition-all hover:bg-[#ff9f1c]/28 disabled:opacity-60"
              >
                <ArrowDownToLine className="h-3.5 w-3.5" />
                {withdrawing ? "Withdrawing…" : "Withdraw SOL"}
              </button>
            )}

            <button
              type="button"
              onClick={handleCommitToSolana}
              disabled={settling}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#c8ff2e] px-4 text-xs font-extrabold text-[#090612] transition-all hover:scale-[1.02] hover:bg-[#dcff70] disabled:opacity-60"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {settling ? "Settling…" : "Commit Receipt"}
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? "Mute arcade sound effects" : "Enable arcade sound effects"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-[#130e24] text-[#b9b1d4] transition-colors hover:border-[#c8ff2e]/50 hover:text-[#c8ff2e]"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <WalletMultiButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
        {/* Onchain Session Activation Banner — 100% Real Onchain (zero demo/paper mode) */}
        {!sessionReady && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#c8ff2e]/45 bg-gradient-to-r from-[#c8ff2e]/14 via-[#130e24] to-[#38bdf8]/12 px-5 py-4">
            <div>
              <p className="font-display text-sm font-extrabold text-[#c8ff2e]">
                100% Onchain Mode · Deployed Program{" "}
                <span className="font-mono-num text-[#faf8ff]">
                  {PULSEGRID_DEVNET_PROGRAM_ID.slice(0, 8)}…{PULSEGRID_DEVNET_PROGRAM_ID.slice(-6)}
                </span>
              </p>
              <p className="mt-1 text-xs text-[#cfc8e6]">
                Sign once with Phantom ({CLUSTER_CONFIG[cluster].shortLabel}) to deposit{" "}
                <strong>0.10 SOL (1:1)</strong> into your onchain{" "}
                <code className="font-mono-num text-[#c8ff2e]">PulseSessionAccount</code> +
                Ephemeral Session Key (3% protocol fee routed to Treasury). After that,{" "}
                <strong>every tap &amp; win executes onchain with zero Phantom popups!</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={handleCreateOnchainSession}
              disabled={initializingSession}
              className="animate-pg-glow inline-flex items-center gap-2 rounded-full bg-[#c8ff2e] px-5 py-2.5 text-xs font-extrabold text-[#090612] transition-all hover:scale-[1.03] hover:bg-[#dcff70] disabled:opacity-60"
            >
              <Rocket className="h-4 w-4" />
              {initializingSession
                ? "Confirm in Phantom…"
                : `Start Onchain Session (${INITIAL_SESSION_SOL.toFixed(2)} ${CLUSTER_CONFIG[cluster].shortLabel} SOL)`}
            </button>
          </div>
        )}

        {txError && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[#ff3d9a]/45 bg-[#ff3d9a]/12 px-4 py-2.5 text-xs text-[#ffd1e8]"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#ff3d9a]" />
              <span>{txError}</span>
            </div>
            <button
              type="button"
              onClick={() => setTxError(null)}
              className="font-bold underline hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {feedError && (
          <div
            role="status"
            className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[#ff9f1c]/40 bg-[#ff9f1c]/12 px-4 py-2.5 text-xs text-[#ffd280]"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{feedError} — retrying live feed automatically…</span>
            </div>
          </div>
        )}

        {/* Controls Bar: Stake presets + Onchain Session Account link */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#130e24]/90 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#a69ec4]">Stake / Tap:</span>
            {STAKE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setStake(preset)}
                className={`rounded-full px-3 py-1 font-mono-num text-xs font-bold transition-all ${
                  stake === preset
                    ? "bg-[#c8ff2e]/20 text-[#c8ff2e] ring-1 ring-[#c8ff2e]"
                    : "bg-white/[0.05] text-[#b9b1d4] hover:bg-white/[0.1] hover:text-white"
                }`}
              >
                {preset.toFixed(2)} SOL
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {sessionAccountAddr ? (
              <a
                href={getSolanaExplorerAddressUrl(sessionAccountAddr, "devnet")}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#c8ff2e]/40 bg-[#c8ff2e]/12 px-3 py-1 font-mono-num text-[11px] font-bold text-[#c8ff2e] hover:bg-[#c8ff2e]/20"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Session PDA: {sessionAccountAddr.slice(0, 4)}…{sessionAccountAddr.slice(-4)}
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 font-mono-num text-[11px] text-[#a69ec4]">
                <KeyRound className="h-3 w-3" />
                Session not initialized
              </span>
            )}
          </div>
        </div>

        {/* 1-Tap Onchain ER Combos + Momentum */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c8ff2e]/25 bg-gradient-to-r from-[#c8ff2e]/[0.07] via-[#ff3d9a]/[0.06] to-[#ff9f1c]/[0.07] px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-bold text-[#c8ff2e]">1-Tap Onchain Combos:</span>
            <button
              type="button"
              disabled={!sessionReady}
              onClick={() => handleQuickCombo("breakout-up")}
              className="inline-flex items-center gap-1 rounded-full border border-[#c8ff2e]/40 bg-[#c8ff2e]/12 px-3 py-1 font-bold text-[#c8ff2e] transition-all hover:scale-[1.03] hover:bg-[#c8ff2e]/22 disabled:opacity-40"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              Breakout Up (2x tx)
            </button>
            <button
              type="button"
              disabled={!sessionReady}
              onClick={() => handleQuickCombo("breakdown-down")}
              className="inline-flex items-center gap-1 rounded-full border border-[#ff3d9a]/40 bg-[#ff3d9a]/12 px-3 py-1 font-bold text-[#ff8ac2] transition-all hover:scale-[1.03] hover:bg-[#ff3d9a]/22 disabled:opacity-40"
            >
              <TrendingDown className="h-3.5 w-3.5" />
              Breakdown Down
            </button>
            <button
              type="button"
              disabled={!sessionReady}
              onClick={() => handleQuickCombo("straddle")}
              className="inline-flex items-center gap-1 rounded-full border border-[#ff9f1c]/45 bg-[#ff9f1c]/12 px-3 py-1 font-bold text-[#ffd280] transition-all hover:scale-[1.03] hover:bg-[#ff9f1c]/22 disabled:opacity-40"
            >
              <Zap className="h-3.5 w-3.5" />
              Volatility Straddle
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono-num text-[11px]">
            <span className="rounded-full border border-white/15 bg-[#090612]/60 px-2.5 py-0.5 font-bold text-[#ffd280]">
              Rank: {stats.rank}
            </span>
            <span className="text-[#cfc8e6]">
              Win Rate: <strong className="text-[#c8ff2e]">{stats.winRate}%</strong>
            </span>
            {stats.bestMult > 0 && (
              <span className="text-[#cfc8e6]">
                Best Hit: <strong className="text-[#ff9f1c]">{stats.bestMult.toFixed(2)}x</strong>
              </span>
            )}
          </div>
        </div>

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-3 lg:col-span-8">
            {ticks.length === 0 ? (
              <div className="flex h-[440px] flex-col items-center justify-center gap-3 rounded-3xl border border-white/12 bg-[#130e24]">
                <RefreshCw className="h-6 w-6 animate-spin text-[#c8ff2e]" />
                <p className="font-mono-num text-xs text-[#a69ec4]">
                  Streaming live {ASSETS[asset].pair} market price…
                </p>
              </div>
            ) : (
              <PulseGridCanvas
                asset={asset}
                ticks={ticks}
                cells={cells}
                orders={orders}
                nowMs={nowMs}
                stake={stake}
                sessionReady={sessionReady}
                selectedCellId={hoveredCell?.id ?? null}
                hitBanner={hitBanner}
                onHoverCell={setHoveredCell}
                onTapCell={handleTapCell}
              />
            )}

            <div
              role="status"
              aria-live="polite"
              className={`flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs font-semibold ${
                toast?.kind === "hit"
                  ? "border-[#c8ff2e]/50 bg-[#c8ff2e]/14 text-[#c8ff2e]"
                  : toast?.kind === "miss"
                    ? "border-[#ff3d9a]/40 bg-[#ff3d9a]/12 text-[#ff9ed0]"
                    : toast?.kind === "error"
                      ? "border-[#ff9f1c]/45 bg-[#ff9f1c]/12 text-[#ffd280]"
                      : "border-white/10 bg-[#130e24] text-[#cfc8e6]"
              }`}
            >
              <div className="flex items-center gap-2">
                {toast?.kind === "hit" ? (
                  <Trophy className="h-4 w-4 shrink-0 text-[#c8ff2e]" />
                ) : toast?.kind === "error" ? (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#ff9f1c]" />
                ) : (
                  <Zap className="h-4 w-4 shrink-0 text-[#c8ff2e]" />
                )}
                <span>
                  {toast?.text ??
                    "Initialize your Onchain Session above, then tap any tile to fire real Solana Devnet transactions!"}
                </span>
              </div>

              <div className="hidden items-center gap-3 font-mono-num text-[11px] font-bold sm:flex">
                <span className="text-[#c8ff2e]">W: {stats.wins}</span>
                <span className="text-[#ff3d9a]">L: {stats.losses}</span>
                <span className="text-[#ff9f1c]">Live: {stats.active}</span>
              </div>
            </div>
          </div>

          {/* Right Rail: Strikes | Onchain Tx History | ER Proof | Math */}
          <aside className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#130e24] shadow-[0_20px_60px_rgba(0,0,0,0.45)] lg:col-span-4">
            <div
              role="tablist"
              aria-label="Arena inspector tabs"
              className="grid grid-cols-4 border-b border-white/[0.08] bg-[#18112e] text-[11px] font-bold"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "strikes"}
                onClick={() => setActiveTab("strikes")}
                className={`flex items-center justify-center gap-1 py-3.5 transition-colors ${
                  activeTab === "strikes"
                    ? "border-b-2 border-[#c8ff2e] text-[#c8ff2e]"
                    : "text-[#a69ec4] hover:text-white"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Strikes
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "history"}
                onClick={() => setActiveTab("history")}
                className={`flex items-center justify-center gap-1 py-3.5 transition-colors ${
                  activeTab === "history"
                    ? "border-b-2 border-[#ff9f1c] text-[#ff9f1c]"
                    : "text-[#a69ec4] hover:text-white"
                }`}
              >
                <History className="h-3.5 w-3.5" />
                Tx ({txHistory.length})
              </button>
              <button
                type="button"
                role="tab"
                id="telemetry"
                aria-selected={activeTab === "telemetry"}
                onClick={() => setActiveTab("telemetry")}
                className={`flex items-center justify-center gap-1 py-3.5 transition-colors ${
                  activeTab === "telemetry"
                    ? "border-b-2 border-[#38bdf8] text-[#38bdf8]"
                    : "text-[#a69ec4] hover:text-white"
                }`}
              >
                <Gauge className="h-3.5 w-3.5" />
                ER Proof
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "inspector"}
                onClick={() => setActiveTab("inspector")}
                className={`flex items-center justify-center gap-1 py-3.5 transition-colors ${
                  activeTab === "inspector"
                    ? "border-b-2 border-[#ff3d9a] text-[#ff3d9a]"
                    : "text-[#a69ec4] hover:text-white"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Math
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {activeTab === "strikes" && (
                <div className="flex flex-col gap-2.5">
                  {orders.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-14 text-center">
                      <Activity className="h-8 w-8 text-[#c8ff2e]/60" />
                      <p className="font-display mt-3 text-base font-bold text-[#faf8ff]">
                        Ready for Onchain Strikes
                      </p>
                      <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-[#a69ec4]">
                        Every tap dispatches a real PlaceStrike instruction to your deployed
                        Solana Devnet program with zero wallet popups.
                      </p>
                    </div>
                  ) : (
                    orders.map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#0e0a1b] px-3.5 py-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num font-bold text-[#faf8ff]">
                              {ASSETS[o.asset].pair}
                            </span>
                            <span className="font-mono-num font-bold text-[#ff9f1c]">
                              {o.multiplier.toFixed(2)}x
                            </span>
                            <span className="rounded-full bg-[#38bdf8]/15 px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#7dd3fc]">
                              {o.erLatencyMs}ms ER
                            </span>
                          </div>
                          <p className="mt-1 font-mono-num text-[11px] text-[#a69ec4]">
                            Band ${formatPrice(o.bandLow, o.asset)}–$
                            {formatPrice(o.bandHigh, o.asset)}
                          </p>
                        </div>

                        <div className="text-right font-mono-num">
                          {o.status === "active" && (
                            <span className="rounded-full bg-[#ff3d9a]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#ff9ed0]">
                              LIVE · {o.stake.toFixed(2)}
                            </span>
                          )}
                          {o.status === "hit" && (
                            <span className="font-bold text-[#c8ff2e]">
                              +{o.payout.toFixed(2)} SOL
                            </span>
                          )}
                          {o.status === "miss" && (
                            <span className="font-bold text-[#ff3d9a]">
                              -{o.stake.toFixed(2)} SOL
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === "history" && (
                <div className="flex flex-col gap-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[#faf8ff]">
                      Onchain Transaction History
                    </span>
                    {txHistory.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setTxHistory([]);
                          try {
                            window.localStorage.removeItem(TX_HISTORY_KEY);
                          } catch {
                            // ignore
                          }
                        }}
                        className="text-[11px] font-semibold text-[#a69ec4] hover:text-[#ff3d9a]"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {txHistory.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <History className="h-7 w-7 text-[#ff9f1c]/60" />
                      <p className="font-display mt-3 text-sm font-bold text-[#faf8ff]">
                        No onchain transactions yet
                      </p>
                      <p className="mt-1 max-w-[230px] text-xs text-[#a69ec4]">
                        Every InitSession, PlaceStrike, ResolveStrike, and CommitReceipt
                        signature will appear here with clickable Solana Explorer links.
                      </p>
                    </div>
                  ) : (
                    txHistory.map((item) => (
                      <div
                        key={item.id}
                        className={`rounded-2xl border px-3.5 py-2.5 ${
                          item.kind === "INIT_SESSION" || item.kind === "COMMIT_SETTLEMENT"
                            ? "border-[#c8ff2e]/40 bg-[#c8ff2e]/10"
                            : "border-white/[0.08] bg-[#0e0a1b]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono-num text-[10px] font-bold ${
                              item.kind === "INIT_SESSION"
                                ? "bg-[#c8ff2e] text-[#090612]"
                                : item.kind === "COMMIT_SETTLEMENT"
                                  ? "bg-[#ff3d9a] text-[#faf8ff]"
                                  : item.kind === "RESOLVE_STRIKE"
                                    ? "bg-[#ff9f1c]/25 text-[#ffd280]"
                                    : "bg-[#38bdf8]/15 text-[#7dd3fc]"
                            }`}
                          >
                            {item.kind}
                          </span>
                          <span className="font-mono-num text-[10px] text-[#a69ec4]">
                            {new Date(item.ts).toLocaleTimeString()}
                          </span>
                        </div>

                        <p className="mt-1.5 font-semibold text-[#faf8ff]">
                          {ASSETS[item.asset].pair} · {item.summary}
                        </p>

                        <a
                          href={getSolanaExplorerTxUrl(item.signature, item.cluster)}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="mt-1.5 inline-flex items-center gap-1 font-mono-num text-[11px] font-bold text-[#c8ff2e] underline hover:text-white"
                        >
                          {item.signature.slice(0, 12)}…{item.signature.slice(-6)}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === "telemetry" && (
                <div className="flex flex-col gap-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[#faf8ff]">
                      Live {CLUSTER_CONFIG[cluster].shortLabel} RPC Benchmark
                    </span>
                    <button
                      type="button"
                      onClick={refreshTelemetry}
                      disabled={telemetryLoading}
                      className="inline-flex items-center gap-1 font-bold text-[#c8ff2e] hover:text-white disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${telemetryLoading ? "animate-spin" : ""}`}
                      />
                      Re-probe
                    </button>
                  </div>

                  <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.09] bg-[#0e0a1b]">
                    <div className="flex items-center justify-between px-3.5 py-3">
                      <div>
                        <p className="font-bold text-[#c8ff2e]">
                          MagicBlock {CLUSTER_CONFIG[cluster].shortLabel} Router
                        </p>
                        <p className="font-mono-num text-[10px] text-[#a69ec4]">
                          {CLUSTER_CONFIG[cluster].routerHost}
                        </p>
                      </div>
                      <div className="text-right font-mono-num">
                        <p className="text-sm font-bold text-[#c8ff2e]">
                          {telemetry?.erLatencyMs != null ? `${telemetry.erLatencyMs} ms` : "—"}
                        </p>
                        <p className="text-[10px] text-[#a69ec4]">
                          Slot {telemetry?.erSlot ?? "—"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between px-3.5 py-3">
                      <div>
                        <p className="font-bold text-[#e5defa]">
                          {CLUSTER_CONFIG[cluster].label} L1 RPC
                        </p>
                        <p className="font-mono-num text-[10px] text-[#a69ec4]">
                          {CLUSTER_CONFIG[cluster].solanaHost}
                        </p>
                      </div>
                      <div className="text-right font-mono-num">
                        <p className="text-sm font-bold text-[#faf8ff]">
                          {telemetry?.l1LatencyMs != null ? `${telemetry.l1LatencyMs} ms` : "—"}
                        </p>
                        <p className="text-[10px] text-[#a69ec4]">
                          Slot {telemetry?.l1Slot ?? "—"}
                        </p>
                      </div>
                    </div>

                    <div className="px-3.5 py-2.5 text-[11px] text-[#b9b1d4]">
                      {telemetry?.speedupLabel ?? "Probing MagicBlock Router…"}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#38bdf8]/35 bg-[#38bdf8]/10 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#7dd3fc]">
                        PulseGrid Program ({CLUSTER_CONFIG[cluster].shortLabel})
                      </span>
                      <span className="rounded-full bg-[#38bdf8]/20 px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#bae6fd]">
                        {getProgramIdForCluster(cluster) ? "sBPFv3 LIVE" : "READY TO DEPLOY"}
                      </span>
                    </div>
                    {getProgramIdForCluster(cluster) ? (
                      <>
                        <p className="mt-1 break-all font-mono-num text-[10px] text-[#e5defa]">
                          {getProgramIdForCluster(cluster)}
                        </p>
                        <a
                          href={getSolanaExplorerAddressUrl(
                            getProgramIdForCluster(cluster)!,
                            cluster
                          )}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="mt-1.5 inline-flex items-center gap-1 font-bold text-[#7dd3fc] underline hover:text-white"
                        >
                          Inspect Program on Solana Explorer
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </>
                    ) : (
                      <p className="mt-1 text-[11px] text-[#cfc8e6]">
                        Binary <code className="font-mono-num">pulsegrid_mainnet_sbpfv3.so</code>{" "}
                        (50 KB) ready. Deploy via{" "}
                        <code className="font-mono-num">scripts/deploy-mainnet-wsl.sh</code> and
                        set <code className="font-mono-num">NEXT_PUBLIC_PULSEGRID_MAINNET_PROGRAM_ID</code>.
                      </p>
                    )}
                    {PULSEGRID_TREASURY_WALLET && (
                      <p className="mt-2 border-t border-white/10 pt-2 font-mono-num text-[10px] text-[#c8ff2e]">
                        3% Fee Treasury: {PULSEGRID_TREASURY_WALLET.slice(0, 6)}…
                        {PULSEGRID_TREASURY_WALLET.slice(-6)}
                      </p>
                    )}
                  </div>

                  {lastSettlementSig && (
                    <div className="rounded-2xl border border-[#c8ff2e]/40 bg-[#c8ff2e]/12 p-3">
                      <div className="flex items-center gap-1.5 font-bold text-[#c8ff2e]">
                        <CheckCircle2 className="h-4 w-4" />
                        Committed on {CLUSTER_CONFIG[cluster].label}
                      </div>
                      <p className="mt-1 break-all font-mono-num text-[10px] text-[#e5defa]">
                        {lastSettlementSig}
                      </p>
                      <a
                        href={getSolanaExplorerTxUrl(lastSettlementSig, cluster)}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="mt-2 inline-flex items-center gap-1 font-bold text-[#c8ff2e] underline hover:text-white"
                      >
                        View on Solana Explorer
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleExportReceipt}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 font-bold text-[#faf8ff] transition-all hover:border-[#c8ff2e]/60 hover:text-[#c8ff2e]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Verifiable Onchain Receipt (JSON)
                  </button>
                </div>
              )}

              {activeTab === "inspector" && (
                <div className="flex flex-col gap-3 text-xs">
                  <p className="leading-relaxed text-[#b9b1d4]">
                    Hover or tap any tile to inspect its exact Black-Scholes-inspired barrier
                    pricing math. Zero hidden house rigging — every multiplier is derived live
                    from realized market volatility.
                  </p>

                  {inspectedCell ? (
                    <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.09] bg-[#0e0a1b] font-mono-num">
                      <div className="flex justify-between px-3.5 py-2.5">
                        <span className="text-[#a69ec4]">Target Band</span>
                        <span className="text-[#faf8ff]">
                          ${formatPrice(inspectedCell.bandLow, asset)} – $
                          {formatPrice(inspectedCell.bandHigh, asset)}
                        </span>
                      </div>
                      <div className="flex justify-between px-3.5 py-2.5">
                        <span className="text-[#a69ec4]">Distance from Spot</span>
                        <span className="text-[#faf8ff]">
                          {inspectedCell.breakdown.distanceUsd >= 0 ? "+" : ""}
                          {inspectedCell.breakdown.distanceUsd.toFixed(3)} USD
                        </span>
                      </div>
                      <div className="flex justify-between px-3.5 py-2.5">
                        <span className="text-[#a69ec4]">Time Horizon (Δt)</span>
                        <span className="text-[#faf8ff]">
                          {inspectedCell.breakdown.timeToExpirySec}s
                        </span>
                      </div>
                      <div className="flex justify-between px-3.5 py-2.5">
                        <span className="text-[#a69ec4]">Window σ (USD)</span>
                        <span className="text-[#faf8ff]">
                          ±{inspectedCell.breakdown.sigmaWindowUsd.toFixed(4)}
                        </span>
                      </div>
                      <div className="flex justify-between px-3.5 py-2.5">
                        <span className="text-[#a69ec4]">Z-Score</span>
                        <span className="font-bold text-[#ff3d9a]">
                          {inspectedCell.breakdown.zScore}σ
                        </span>
                      </div>
                      <div className="flex justify-between px-3.5 py-2.5">
                        <span className="text-[#a69ec4]">Implied Touch Prob</span>
                        <span className="text-[#faf8ff]">
                          {inspectedCell.breakdown.impliedProbability}%
                        </span>
                      </div>
                      <div className="flex justify-between px-3.5 py-2.5">
                        <span className="text-[#a69ec4]">Protocol Spread</span>
                        <span className="text-[#a69ec4]">
                          {inspectedCell.breakdown.houseEdgePct}%
                        </span>
                      </div>
                      <div className="flex justify-between px-3.5 py-3 text-sm font-bold">
                        <span className="text-[#faf8ff]">Fair Multiplier</span>
                        <span className="text-[#c8ff2e]">
                          {inspectedCell.breakdown.multiplier.toFixed(2)}x
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[#a69ec4]">Waiting for live grid…</p>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

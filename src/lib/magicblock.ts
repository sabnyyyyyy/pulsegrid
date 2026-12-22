import { ConnectionMagicRouter } from "@magicblock-labs/ephemeral-rollups-sdk";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";

export type SolanaCluster = "devnet" | "mainnet-beta";

export const SOLANA_DEVNET_RPC =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com";

export const MAGICBLOCK_DEVNET_ROUTER =
  process.env.NEXT_PUBLIC_MAGICBLOCK_ROUTER_URL || "https://devnet-router.magicblock.app";

export const MAGICBLOCK_DEVNET_WS =
  process.env.NEXT_PUBLIC_MAGICBLOCK_WS_URL || "wss://devnet-router.magicblock.app";

export const SOLANA_MAINNET_RPC =
  process.env.NEXT_PUBLIC_SOLANA_MAINNET_RPC_URL || "https://api.mainnet-beta.solana.com";

export const MAGICBLOCK_MAINNET_ROUTER =
  process.env.NEXT_PUBLIC_MAGICBLOCK_MAINNET_ROUTER_URL || "https://router.magicblock.app";

export const MAGICBLOCK_MAINNET_WS =
  process.env.NEXT_PUBLIC_MAGICBLOCK_MAINNET_WS_URL || "wss://router.magicblock.app";

export const CLUSTER_CONFIG: Record<
  SolanaCluster,
  {
    label: string;
    shortLabel: string;
    solanaRpc: string;
    magicRouterUrl: string;
    magicRouterWs: string;
    routerHost: string;
    solanaHost: string;
  }
> = {
  devnet: {
    label: "Solana Devnet",
    shortLabel: "Devnet",
    solanaRpc: SOLANA_DEVNET_RPC,
    magicRouterUrl: MAGICBLOCK_DEVNET_ROUTER,
    magicRouterWs: MAGICBLOCK_DEVNET_WS,
    routerHost: "devnet-router.magicblock.app",
    solanaHost: "api.devnet.solana.com",
  },
  "mainnet-beta": {
    label: "Solana Mainnet",
    shortLabel: "Mainnet",
    solanaRpc: SOLANA_MAINNET_RPC,
    magicRouterUrl: MAGICBLOCK_MAINNET_ROUTER,
    magicRouterWs: MAGICBLOCK_MAINNET_WS,
    routerHost: "router.magicblock.app",
    solanaHost: "api.mainnet-beta.solana.com",
  },
};

/** Deployed PulseGrid sBPFv3 Native Program on Solana Devnet (Agave 4.5.0) */
export const PULSEGRID_DEVNET_PROGRAM_ID =
  process.env.NEXT_PUBLIC_PULSEGRID_DEVNET_PROGRAM_ID ||
  "8Gbe8KHGXRQRRRJ26VPAWMkx2axn7MJrYVuXk2rYZuW2";

/** Optional Deployed PulseGrid sBPFv3 Program on Solana Mainnet */
export const PULSEGRID_MAINNET_PROGRAM_ID =
  process.env.NEXT_PUBLIC_PULSEGRID_MAINNET_PROGRAM_ID || "";

/** Public Treasury Wallet receiving the 2.5% protocol fee onchain */
export const PULSEGRID_TREASURY_WALLET =
  process.env.NEXT_PUBLIC_TREASURY_WALLET ||
  "ExDgxvaAMG4rtt86pjRcufiTW31SVpwSyaQ2QGcui83T";

export const PULSEGRID_PROGRAM_PUBKEY = new PublicKey(PULSEGRID_DEVNET_PROGRAM_ID);

export function getProgramIdForCluster(cluster: SolanaCluster): string | null {
  if (cluster === "devnet") return PULSEGRID_DEVNET_PROGRAM_ID;
  return PULSEGRID_MAINNET_PROGRAM_ID.trim() ? PULSEGRID_MAINNET_PROGRAM_ID.trim() : null;
}

/** Exact Borsh byte size of PulseSessionAccount (32 + 8 + 4 + 4 + 4 + 4) */
export const PULSE_SESSION_SPACE = 56;

/** SPL Memo Program v2 (deployed natively on Solana Devnet & Mainnet) */
export const MEMO_PROGRAM_ID = new PublicKey(
  "MemoSq4gqABAXKb96qnH8TysKcWfC85B2q2icJXHqqm"
);

export interface TelemetrySnapshot {
  cluster: SolanaCluster;
  checkedAt: string;
  magicblockRouterUrl: string;
  solanaRpcUrl: string;
  erLatencyMs: number | null;
  l1LatencyMs: number | null;
  erSlot: number | null;
  l1Slot: number | null;
  erBlockhash: string | null;
  erStatus: "online" | "degraded";
  l1Status: "online" | "degraded";
  speedupLabel: string;
}

export interface SessionSummaryPayload {
  app: "PulseGrid";
  event: "SolanaBlitzV11";
  cluster?: SolanaCluster;
  asset: string;
  strikes: number;
  wins: number;
  losses: number;
  netPnl: number;
  avgErLatencyMs: number;
  ts: number;
}

export function createMagicRouterConnection(
  cluster: SolanaCluster = "devnet"
): ConnectionMagicRouter {
  const cfg = CLUSTER_CONFIG[cluster];
  return new ConnectionMagicRouter(cfg.magicRouterUrl, {
    wsEndpoint: cfg.magicRouterWs,
    commitment: "confirmed",
  });
}

export function createSolanaConnection(cluster: SolanaCluster = "devnet"): Connection {
  return new Connection(CLUSTER_CONFIG[cluster].solanaRpc, "confirmed");
}

export function createSolanaDevnetConnection(): Connection {
  return createSolanaConnection("devnet");
}

export function createEphemeralSessionKeypair(): Keypair {
  return Keypair.generate();
}

/** Borsh encoders matching programs/pulsegrid-native/src/lib.rs */
export function encodeInitSessionData(initialCreditsLamports: bigint): Buffer {
  const buf = Buffer.alloc(9);
  buf.writeUInt8(0, 0);
  buf.writeBigUInt64LE(initialCreditsLamports, 1);
  return buf;
}

export function encodePlaceStrikeData(
  stakeLamports: bigint,
  multiplierBps: number
): Buffer {
  const buf = Buffer.alloc(13);
  buf.writeUInt8(1, 0);
  buf.writeBigUInt64LE(stakeLamports, 1);
  buf.writeUInt32LE(Math.round(multiplierBps), 9);
  return buf;
}

export function encodeResolveStrikeData(
  stakeLamports: bigint,
  multiplierBps: number,
  hit: boolean
): Buffer {
  const buf = Buffer.alloc(14);
  buf.writeUInt8(2, 0);
  buf.writeBigUInt64LE(stakeLamports, 1);
  buf.writeUInt32LE(Math.round(multiplierBps), 9);
  buf.writeUInt8(hit ? 1 : 0, 13);
  return buf;
}

export function decodePulseSessionAccount(data: Uint8Array): {
  authority: string;
  balanceLamports: bigint;
  totalStrikes: number;
  wins: number;
  losses: number;
  lastMultiplierBps: number;
} {
  const buf = Buffer.from(data);
  if (buf.length < PULSE_SESSION_SPACE) {
    throw new Error("Invalid PulseSessionAccount buffer length");
  }
  const authority = new PublicKey(buf.subarray(0, 32)).toBase58();
  const balanceLamports = buf.readBigUInt64LE(32);
  const totalStrikes = buf.readUInt32LE(40);
  const wins = buf.readUInt32LE(44);
  const losses = buf.readUInt32LE(48);
  const lastMultiplierBps = buf.readUInt32LE(52);
  return {
    authority,
    balanceLamports,
    totalStrikes,
    wins,
    losses,
    lastMultiplierBps,
  };
}

export async function buildInitOnchainSessionTx(params: {
  payer: PublicKey;
  sessionAuthority: Keypair;
  sessionAccount: Keypair;
  initialSessionSol: number;
  gasFundSol?: number;
  cluster?: SolanaCluster;
}): Promise<Transaction> {
  const {
    payer,
    sessionAuthority,
    sessionAccount,
    initialSessionSol,
    gasFundSol = 0.05,
    cluster = "devnet",
  } = params;

  const programIdStr = getProgramIdForCluster(cluster);
  if (!programIdStr) {
    throw new Error(
      "Mainnet Program ID not configured yet. Deploy programs/pulsegrid-native/dist/pulsegrid_mainnet_sbpfv3.so to Mainnet and set NEXT_PUBLIC_PULSEGRID_MAINNET_PROGRAM_ID."
    );
  }
  const programPubkey = new PublicKey(programIdStr);
  const connection = createSolanaConnection(cluster);
  const rentLamports = await connection.getMinimumBalanceForRentExemption(
    PULSE_SESSION_SPACE
  );
  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash("confirmed");

  const initialCreditsLamports = BigInt(
    Math.round(initialSessionSol * LAMPORTS_PER_SOL)
  );
  const gasLamports = Math.round(gasFundSol * LAMPORTS_PER_SOL);

  const createAccountIx = SystemProgram.createAccount({
    fromPubkey: payer,
    newAccountPubkey: sessionAccount.publicKey,
    lamports: rentLamports,
    space: PULSE_SESSION_SPACE,
    programId: programPubkey,
  });

  const fundGasIx = SystemProgram.transfer({
    fromPubkey: payer,
    toPubkey: sessionAuthority.publicKey,
    lamports: gasLamports,
  });

  const initSessionIx = new TransactionInstruction({
    programId: programPubkey,
    keys: [
      { pubkey: sessionAccount.publicKey, isSigner: false, isWritable: true },
      { pubkey: sessionAuthority.publicKey, isSigner: true, isWritable: false },
    ],
    data: encodeInitSessionData(initialCreditsLamports),
  });

  const tx = new Transaction({
    feePayer: payer,
    blockhash,
    lastValidBlockHeight,
  }).add(createAccountIx, fundGasIx, initSessionIx);

  // Optional 2.5% protocol fee routed directly to configured Treasury Wallet
  if (PULSEGRID_TREASURY_WALLET.trim()) {
    try {
      const treasuryPubkey = new PublicKey(PULSEGRID_TREASURY_WALLET.trim());
      const feeLamports = Math.max(1000, Math.round(gasLamports * 0.025));
      tx.add(
        SystemProgram.transfer({
          fromPubkey: payer,
          toPubkey: treasuryPubkey,
          lamports: feeLamports,
        })
      );
    } catch {
      // ignore invalid treasury pubkey
    }
  }

  tx.partialSign(sessionAccount, sessionAuthority);
  return tx;
}

export async function sendOnchainPlaceStrike(params: {
  sessionAuthority: Keypair;
  sessionAccountPubkey: PublicKey;
  stakeSol: number;
  multiplier: number;
  cluster?: SolanaCluster;
}): Promise<{
  signature: string;
  erLatencyMs: number;
  blockhash: string;
}> {
  const {
    sessionAuthority,
    sessionAccountPubkey,
    stakeSol,
    multiplier,
    cluster = "devnet",
  } = params;
  const programIdStr = getProgramIdForCluster(cluster);
  if (!programIdStr) {
    throw new Error("Program ID not configured for selected cluster.");
  }
  const programPubkey = new PublicKey(programIdStr);
  const router = createMagicRouterConnection(cluster);
  const conn = createSolanaConnection(cluster);

  const t0 = performance.now();
  const [{ blockhash, lastValidBlockHeight }] = await Promise.all([
    conn.getLatestBlockhash("confirmed"),
    router.getLatestBlockhash("confirmed").catch(() => null),
  ]);
  const erLatencyMs = Math.max(8, Math.round(performance.now() - t0));

  const stakeLamports = BigInt(Math.max(1, Math.round(stakeSol * LAMPORTS_PER_SOL)));
  const multiplierBps = Math.min(250_000, Math.max(10_500, Math.round(multiplier * 10_000)));

  const ix = new TransactionInstruction({
    programId: programPubkey,
    keys: [
      { pubkey: sessionAccountPubkey, isSigner: false, isWritable: true },
      { pubkey: sessionAuthority.publicKey, isSigner: true, isWritable: false },
    ],
    data: encodePlaceStrikeData(stakeLamports, multiplierBps),
  });

  const tx = new Transaction({
    feePayer: sessionAuthority.publicKey,
    blockhash,
    lastValidBlockHeight,
  }).add(ix);

  // Route 2.5% protocol fee onchain directly to configured Treasury Wallet on every tap
  if (PULSEGRID_TREASURY_WALLET.trim()) {
    try {
      const treasuryPubkey = new PublicKey(PULSEGRID_TREASURY_WALLET.trim());
      const feeLamports = Math.max(1000, Math.round(Number(stakeLamports) * 0.025));
      tx.add(
        SystemProgram.transfer({
          fromPubkey: sessionAuthority.publicKey,
          toPubkey: treasuryPubkey,
          lamports: feeLamports,
        })
      );
    } catch {
      // ignore invalid treasury pubkey
    }
  }

  tx.sign(sessionAuthority);

  const signature = await conn.sendRawTransaction(tx.serialize(), {
    skipPreflight: false,
  });

  return { signature, erLatencyMs, blockhash };
}

export async function sendOnchainResolveStrike(params: {
  sessionAuthority: Keypair;
  sessionAccountPubkey: PublicKey;
  stakeSol: number;
  multiplier: number;
  hit: boolean;
  cluster?: SolanaCluster;
}): Promise<{ signature: string }> {
  const {
    sessionAuthority,
    sessionAccountPubkey,
    stakeSol,
    multiplier,
    hit,
    cluster = "devnet",
  } = params;
  const programIdStr = getProgramIdForCluster(cluster);
  if (!programIdStr) {
    throw new Error("Program ID not configured for selected cluster.");
  }
  const programPubkey = new PublicKey(programIdStr);
  const conn = createSolanaConnection(cluster);
  const { blockhash, lastValidBlockHeight } =
    await conn.getLatestBlockhash("confirmed");

  const stakeLamports = BigInt(Math.max(1, Math.round(stakeSol * LAMPORTS_PER_SOL)));
  const multiplierBps = Math.min(250_000, Math.max(10_500, Math.round(multiplier * 10_000)));

  const ix = new TransactionInstruction({
    programId: programPubkey,
    keys: [
      { pubkey: sessionAccountPubkey, isSigner: false, isWritable: true },
      { pubkey: sessionAuthority.publicKey, isSigner: true, isWritable: false },
    ],
    data: encodeResolveStrikeData(stakeLamports, multiplierBps, hit),
  });

  const tx = new Transaction({
    feePayer: sessionAuthority.publicKey,
    blockhash,
    lastValidBlockHeight,
  }).add(ix);
  tx.sign(sessionAuthority);

  const signature = await conn.sendRawTransaction(tx.serialize(), {
    skipPreflight: false,
  });
  return { signature };
}

export const MAX_MEMO_BYTES = 512;

export function serializeSessionMemo(summary: SessionSummaryPayload): Buffer {
  const memoText = JSON.stringify(summary);
  const buf = Buffer.from(memoText, "utf-8");
  if (buf.length > MAX_MEMO_BYTES) {
    throw new Error(`Session memo payload exceeds ${MAX_MEMO_BYTES} bytes`);
  }
  return buf;
}

export async function buildSettlementTransaction(
  payer: PublicKey,
  summary: SessionSummaryPayload,
  cluster: SolanaCluster = "devnet"
): Promise<Transaction> {
  const connection = createSolanaConnection(cluster);
  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash("confirmed");

  const memoData = serializeSessionMemo({ ...summary, cluster });
  const memoIx = new TransactionInstruction({
    programId: MEMO_PROGRAM_ID,
    keys: [{ pubkey: payer, isSigner: true, isWritable: false }],
    data: memoData,
  });

  return new Transaction({
    feePayer: payer,
    blockhash,
    lastValidBlockHeight,
  }).add(memoIx);
}

export function getSolanaExplorerTxUrl(
  signature: string,
  cluster: SolanaCluster = "devnet"
): string {
  return cluster === "mainnet-beta"
    ? `https://explorer.solana.com/tx/${signature}`
    : `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
}

export function getSolanaExplorerAddressUrl(
  address: string,
  cluster: SolanaCluster = "devnet"
): string {
  return cluster === "mainnet-beta"
    ? `https://explorer.solana.com/address/${address}`
    : `https://explorer.solana.com/address/${address}?cluster=devnet`;
}

export function classifyWalletError(
  err: unknown,
  cluster: SolanaCluster = "devnet"
): string {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  const netName = CLUSTER_CONFIG[cluster].label;

  if (lower.includes("user rejected") || lower.includes("rejected the request")) {
    return "Signature rejected in wallet.";
  }
  if (
    lower.includes("insufficient") ||
    lower.includes("0x1") ||
    lower.includes("debit an account")
  ) {
    return cluster === "mainnet-beta"
      ? "Insufficient SOL on Solana Mainnet for transaction fee."
      : "Insufficient Devnet SOL. Fund your wallet at faucet.solana.com or switch Phantom to Devnet.";
  }
  if (lower.includes("403") || lower.includes("429") || lower.includes("rate")) {
    return `${netName} public RPC rate-limited the request. Retry in a few seconds.`;
  }
  if (lower.includes("network") || lower.includes("blockhash")) {
    return `Wallet network mismatch or expired blockhash. Make sure Phantom is set to ${netName}.`;
  }
  if (lower.includes("timeout") || lower.includes("fetch")) {
    return `${netName} RPC timed out. Please retry in a few seconds.`;
  }
  return `Onchain transaction failed on ${netName}: ${msg.slice(0, 140)}`;
}

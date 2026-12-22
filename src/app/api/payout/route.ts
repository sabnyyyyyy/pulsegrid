import { NextRequest, NextResponse } from "next/server";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import {
  PULSEGRID_PROGRAM_PUBKEY,
  SOLANA_DEVNET_RPC,
  decodePulseSessionAccount,
} from "@/lib/magicblock";

/** Hard safety cap per payout call on Devnet to prevent abuse/draining */
const MAX_DEVNET_PAYOUT_SOL = 0.5;
const MIN_DEVNET_PAYOUT_SOL = 0.001;
const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function decodeBase58(str: string): Uint8Array {
  const bytes: number[] = [0];
  for (let i = 0; i < str.length; i++) {
    const val = BASE58_ALPHABET.indexOf(str[i]);
    if (val < 0) throw new Error("Invalid Base58 character");
    let carry = val;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  for (let i = 0; i < str.length && str[i] === "1"; i++) {
    bytes.push(0);
  }
  return Uint8Array.from(bytes.reverse());
}

/**
 * Loads the dedicated Devnet-only House Vault keypair strictly from server-side env.
 * Supports either JSON byte array ("[12,34,...]") or Base58 private key string.
 * NEVER logged, NEVER exposed to client, strictly Devnet-only.
 */
function loadDevnetHouseVault(): Keypair | null {
  const raw = process.env.DEVNET_HOUSE_VAULT_SECRET_KEY?.trim();
  if (!raw) return null;

  try {
    if (raw.startsWith("[")) {
      const arr = JSON.parse(raw) as number[];
      if (Array.isArray(arr) && arr.length === 64) {
        return Keypair.fromSecretKey(Uint8Array.from(arr));
      }
      return null;
    }
    const decoded = decodeBase58(raw);
    if (decoded.length === 64) {
      return Keypair.fromSecretKey(decoded);
    }
    return null;
  } catch {
    return null;
  }
}

// Simple in-memory per-session payout guard to prevent duplicate withdraw replay
const paidSessions = new Set<string>();

export async function POST(request: NextRequest) {
  const vault = loadDevnetHouseVault();
  if (!vault) {
    return NextResponse.json(
      {
        configured: false,
        error:
          "Devnet House Vault not configured (set server-only DEVNET_HOUSE_VAULT_SECRET_KEY in .env.local or Vercel Environment Variables).",
      },
      { status: 503 }
    );
  }

  let body: {
    recipient?: string;
    sessionAccount?: string;
    profitSol?: number;
    cluster?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  // Strictly Devnet only — NEVER sign Mainnet payouts from a server hot wallet
  if (body.cluster && body.cluster !== "devnet") {
    return NextResponse.json(
      { error: "Automated House Vault payout is strictly restricted to Solana Devnet." },
      { status: 400 }
    );
  }

  let recipientPubkey: PublicKey;
  let sessionAccountPubkey: PublicKey;
  try {
    if (!body.recipient || !body.sessionAccount) {
      throw new Error("Missing recipient or sessionAccount");
    }
    recipientPubkey = new PublicKey(body.recipient);
    sessionAccountPubkey = new PublicKey(body.sessionAccount);
  } catch {
    return NextResponse.json(
      { error: "Invalid Solana recipient or sessionAccount address" },
      { status: 400 }
    );
  }

  const sessionKey = sessionAccountPubkey.toBase58();
  if (paidSessions.has(sessionKey)) {
    return NextResponse.json(
      { error: "Profit for this onchain session has already been withdrawn." },
      { status: 409 }
    );
  }

  const requestedSol = Number(body.profitSol ?? 0);
  if (!Number.isFinite(requestedSol) || requestedSol < MIN_DEVNET_PAYOUT_SOL) {
    return NextResponse.json(
      { error: "No positive net profit to pay out from House Vault." },
      { status: 400 }
    );
  }

  const connection = new Connection(SOLANA_DEVNET_RPC, "confirmed");

  // Verify the sessionAccount actually exists onchain and is owned by PulseGrid Devnet program
  const acctInfo = await connection.getAccountInfo(sessionAccountPubkey, "confirmed");
  if (!acctInfo || !acctInfo.owner.equals(PULSEGRID_PROGRAM_PUBKEY)) {
    return NextResponse.json(
      { error: "Session account not found or not owned by PulseGrid Devnet program." },
      { status: 400 }
    );
  }

  const decoded = decodePulseSessionAccount(acctInfo.data);
  if (decoded.wins <= 0) {
    return NextResponse.json(
      { error: "No confirmed onchain wins recorded in this session yet." },
      { status: 400 }
    );
  }

  // Cap payout to MAX_DEVNET_PAYOUT_SOL and check vault balance
  const payoutSol = Number(Math.min(requestedSol, MAX_DEVNET_PAYOUT_SOL).toFixed(5));
  const payoutLamports = Math.round(payoutSol * LAMPORTS_PER_SOL);

  const vaultBalance = await connection.getBalance(vault.publicKey, "confirmed");
  if (vaultBalance < payoutLamports + 50_000) {
    return NextResponse.json(
      { error: "Devnet House Vault has insufficient Devnet SOL for this payout." },
      { status: 503 }
    );
  }

  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash("confirmed");

  const tx = new Transaction({
    feePayer: vault.publicKey,
    blockhash,
    lastValidBlockHeight,
  }).add(
    SystemProgram.transfer({
      fromPubkey: vault.publicKey,
      toPubkey: recipientPubkey,
      lamports: payoutLamports,
    })
  );
  tx.sign(vault);

  const signature = await connection.sendRawTransaction(tx.serialize(), {
    skipPreflight: false,
  });
  paidSessions.add(sessionKey);

  return NextResponse.json({
    ok: true,
    signature,
    paidSol: payoutSol,
    vaultPubkey: vault.publicKey.toBase58(),
  });
}

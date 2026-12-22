import { ConnectionMagicRouter } from "@magicblock-labs/ephemeral-rollups-sdk";
import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";

const ROUTER_URL = "https://devnet-router.magicblock.app";
const DEVNET_URL = "https://api.devnet.solana.com";
const SPOT_URL =
  "https://api.coingecko.com/api/v3/simple/price?ids=solana,bitcoin,ethereum&vs_currencies=usd";
const MEMO_PROGRAM_ID = new PublicKey("MemoSq4gqABAXKb96qnH8TysKcWfC85B2q2icJXHqqm");

async function main() {
  console.log("=== PulseGrid Phase 2 Live Devnet & MagicBlock ER Verification ===");

  // 1. MagicBlock Devnet Router via official SDK (getLatestBlockhash + getRoutes)
  const router = new ConnectionMagicRouter(ROUTER_URL, { commitment: "confirmed" });
  const tEr = performance.now();
  const erBh = await router.getLatestBlockhash("confirmed");
  const erMs = Math.round(performance.now() - tEr);
  console.log(
    `[OK] MagicBlock Devnet Router: blockhash=${erBh.blockhash.slice(0, 12)}..., lastValidBlockHeight=${erBh.lastValidBlockHeight}, rtt=${erMs}ms`
  );

  // 2. Solana Devnet L1 RPC
  const devnet = new Connection(DEVNET_URL, "confirmed");
  const tL1 = performance.now();
  const l1Bh = await devnet.getLatestBlockhash("confirmed");
  const l1Ms = Math.round(performance.now() - tL1);
  console.log(
    `[OK] Solana Devnet L1 RPC:     blockhash=${l1Bh.blockhash.slice(0, 12)}..., lastValidBlockHeight=${l1Bh.lastValidBlockHeight}, rtt=${l1Ms}ms`
  );

  // 3. Live Spot Feed (CoinGecko SOL/BTC/ETH)
  const spotRes = await fetch(SPOT_URL, { headers: { Accept: "application/json" } });
  if (!spotRes.ok) throw new Error(`Spot feed HTTP ${spotRes.status}`);
  const spotJson = await spotRes.json();
  const solUsd = Number(spotJson.solana.usd);
  console.log(
    `[OK] Live Spot Feed (CoinGecko): SOL=$${solUsd.toFixed(2)}, BTC=$${spotJson.bitcoin.usd}, ETH=$${spotJson.ethereum.usd}`
  );

  // 4. Disposable local test keypair (in-memory only — NEVER log or save secret key)
  const testKp = Keypair.generate();
  const memoPayload = JSON.stringify({
    app: "PulseGrid",
    event: "SolanaBlitzV11",
    asset: "SOL",
    strikes: 3,
    wins: 2,
    losses: 1,
    netPnl: 0.42,
    avgErLatencyMs: erMs,
    ts: Date.now(),
  });
  const tx = new Transaction({
    feePayer: testKp.publicKey,
    blockhash: l1Bh.blockhash,
    lastValidBlockHeight: l1Bh.lastValidBlockHeight,
  }).add(
    new TransactionInstruction({
      programId: MEMO_PROGRAM_ID,
      keys: [{ pubkey: testKp.publicKey, isSigner: true, isWritable: false }],
      data: Buffer.from(memoPayload, "utf-8"),
    })
  );
  tx.sign(testKp);
  const serializedLen = tx.serialize().length;
  console.log(
    `[OK] Signed Devnet Memo Settlement Tx built locally: pubkey=${testKp.publicKey
      .toBase58()
      .slice(0, 8)}..., size=${serializedLen} bytes`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("[FAIL]", err instanceof Error ? err.message : err);
  process.exit(1);
});

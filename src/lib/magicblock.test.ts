import { describe, expect, it } from "vitest";
import {
  MAGICBLOCK_DEVNET_ROUTER,
  MAX_MEMO_BYTES,
  SOLANA_DEVNET_RPC,
  classifyWalletError,
  createEphemeralSessionKeypair,
  encodeInitSessionData,
  encodePlaceStrikeData,
  encodeResolveStrikeData,
  getSolanaExplorerTxUrl,
  serializeSessionMemo,
} from "./magicblock";

describe("MagicBlock & Solana Devnet utilities", () => {
  it("targets Devnet endpoints by default (never Mainnet)", () => {
    expect(SOLANA_DEVNET_RPC).toContain("devnet");
    expect(MAGICBLOCK_DEVNET_ROUTER).toContain("devnet");
  });

  it("generates a valid disposable ephemeral Solana keypair in memory", () => {
    const kp = createEphemeralSessionKeypair();
    expect(kp.publicKey.toBase58().length).toBeGreaterThanOrEqual(32);
    expect(kp.secretKey.length).toBe(64);
  });

  it("classifies wallet rejection, insufficient Devnet SOL, and wrong network clearly", () => {
    expect(classifyWalletError(new Error("User rejected the request."))).toContain(
      "Signature rejected"
    );
    expect(classifyWalletError(new Error("Attempt to debit an account but found no record"))).toContain(
      "Insufficient Devnet SOL"
    );
    expect(classifyWalletError(new Error("Wrong network: mainnet"))).toContain("Solana Devnet");
  });

  it("builds Solana Explorer URLs for both Devnet and Mainnet-Beta", () => {
    expect(getSolanaExplorerTxUrl("5abcXYZ", "devnet")).toBe(
      "https://explorer.solana.com/tx/5abcXYZ?cluster=devnet"
    );
    expect(getSolanaExplorerTxUrl("5abcXYZ", "mainnet-beta")).toBe(
      "https://explorer.solana.com/tx/5abcXYZ"
    );
  });

  it("enforces bounded Solana Memo payload size to prevent oversized settlement transactions", () => {
    const valid = serializeSessionMemo({
      app: "PulseGrid",
      event: "SolanaBlitzV11",
      asset: "SOL",
      strikes: 4,
      wins: 2,
      losses: 2,
      netPnl: 0.35,
      avgErLatencyMs: 28,
      ts: 1700000000000,
    });
    expect(valid.length).toBeLessThanOrEqual(MAX_MEMO_BYTES);

    expect(() =>
      serializeSessionMemo({
        app: "PulseGrid",
        event: "SolanaBlitzV11",
        asset: "A".repeat(600),
        strikes: 1,
        wins: 0,
        losses: 0,
        netPnl: 0,
        avgErLatencyMs: 10,
        ts: 1,
      })
    ).toThrow(/exceeds/);
  });

  it("encodes Borsh instruction payloads matching deployed PulseGrid sBPFv3 program", () => {
    const init = encodeInitSessionData(1_000_000_000n);
    expect(init.length).toBe(9);
    expect(init.readUInt8(0)).toBe(0);
    expect(init.readBigUInt64LE(1)).toBe(1_000_000_000n);

    const place = encodePlaceStrikeData(100_000_000n, 32_500);
    expect(place.length).toBe(13);
    expect(place.readUInt8(0)).toBe(1);
    expect(place.readBigUInt64LE(1)).toBe(100_000_000n);
    expect(place.readUInt32LE(9)).toBe(32_500);

    const resolve = encodeResolveStrikeData(100_000_000n, 32_500, true);
    expect(resolve.length).toBe(14);
    expect(resolve.readUInt8(0)).toBe(2);
    expect(resolve.readUInt8(13)).toBe(1);
  });
});

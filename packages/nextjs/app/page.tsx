"use client";

import { useState, useEffect } from "react";
import { Address, AddressInput } from "@scaffold-ui/components";
import type { NextPage } from "next";
import { formatUnits, parseUnits, isAddress } from "viem";
import { useAccount } from "wagmi";
import {
  useScaffoldReadContract,
  useScaffoldWriteContract,
  useScaffoldEventHistory,
} from "~~/hooks/scaffold-eth";

const CLAWD_TOKEN = "0x9f86dB9fc6f7c9408e8Fda3Ff8ce4e78ac7a6b07";
const TIP_ADDRESS = "0x25BF19565b301ab262407DfBfA307ed2cA3306f0";

const formatClawd = (v: bigint | undefined): string => {
  if (!v) return "0";
  const n = parseFloat(formatUnits(v, 18));
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toFixed(0);
};

const timeAgo = (block: bigint | undefined): string => {
  if (!block) return "";
  return `block ${block.toString()}`;
};

const Home: NextPage = () => {
  const { address } = useAccount();
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [isTipping, setIsTipping] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [clawdPrice, setClawdPrice] = useState(0);

  const { data: burnBps } = useScaffoldReadContract({ contractName: "CLAWDTip", functionName: "burnBps" });
  const { data: totalTips } = useScaffoldReadContract({ contractName: "CLAWDTip", functionName: "totalTips" });
  const { data: totalTipped } = useScaffoldReadContract({ contractName: "CLAWDTip", functionName: "totalTipped" });
  const { data: totalBurned } = useScaffoldReadContract({ contractName: "CLAWDTip", functionName: "totalBurned" });
  const { data: clawdBalance } = useScaffoldReadContract({ contractName: "CLAWD", functionName: "balanceOf", args: [address] });
  const { data: allowance } = useScaffoldReadContract({ contractName: "CLAWD", functionName: "allowance", args: [address, TIP_ADDRESS] });

  const { writeContractAsync: writeTip } = useScaffoldWriteContract("CLAWDTip");
  const { writeContractAsync: writeClawd } = useScaffoldWriteContract("CLAWD");

  const { data: tipEvents } = useScaffoldEventHistory({
    contractName: "CLAWDTip", eventName: "Tipped", fromBlock: 0n, watch: true,
  });

  useEffect(() => {
    const f = async () => {
      try {
        const r = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${CLAWD_TOKEN}`);
        const d = await r.json();
        if (d.pairs?.[0]) setClawdPrice(parseFloat(d.pairs[0].priceUsd || "0"));
      } catch {}
    };
    f();
    const i = setInterval(f, 60000);
    return () => clearInterval(i);
  }, []);

  const amountBigInt = amount ? parseUnits(amount, 18) : 0n;
  const needsApproval = amountBigInt > 0n && (!allowance || allowance < amountBigInt);
  const burnPct = Number(burnBps || 500) / 100;

  const handleApprove = async () => {
    setIsApproving(true);
    try {
      await writeClawd({ functionName: "approve", args: [TIP_ADDRESS, amountBigInt * 100n] });
    } catch (e) { console.error(e); }
    finally { setIsApproving(false); }
  };

  const handleTip = async () => {
    if (!recipient || !amount || !isAddress(recipient)) return;
    setIsTipping(true);
    try {
      await writeTip({ functionName: "tip", args: [recipient, amountBigInt, message] });
      setRecipient(""); setAmount(""); setMessage("");
    } catch (e) { console.error(e); }
    finally { setIsTipping(false); }
  };

  const toUsd = (v: bigint | undefined) => {
    if (!v || !clawdPrice) return "";
    const usd = parseFloat(formatUnits(v, 18)) * clawdPrice;
    return usd < 0.01 ? "< $0.01" : `~$${usd.toFixed(2)}`;
  };

  return (
    <div className="flex flex-col items-center grow pt-6 px-4 pb-12">
      <div className="w-full max-w-lg">

        {/* Hero */}
        <div className="text-center mb-8">
          <h1 className="text-5xl mb-4">💸</h1>
          <h2 className="text-3xl font-bold mb-2">CLAWD Tip</h2>
          <p className="opacity-60">Tip anyone with $CLAWD. {burnPct}% burned on every tip.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-base-200 rounded-xl p-3 text-center">
            <p className="text-xl font-bold">{totalTips?.toString() || "0"}</p>
            <p className="text-xs opacity-60">Tips Sent</p>
          </div>
          <div className="bg-base-200 rounded-xl p-3 text-center">
            <p className="text-xl font-bold">{formatClawd(totalTipped)}</p>
            <p className="text-xs opacity-60">Total Tipped</p>
          </div>
          <div className="bg-base-200 rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-error">{formatClawd(totalBurned)}</p>
            <p className="text-xs opacity-60">Burned 🔥</p>
          </div>
        </div>

        {/* Tip form */}
        <div className="bg-base-200 rounded-2xl p-6 mb-6">
          {address ? (
            <>
              <div className="mb-3">
                <label className="text-sm opacity-60 mb-1 block">To:</label>
                <AddressInput value={recipient} onChange={setRecipient} placeholder="0x... or ENS" />
              </div>
              <div className="mb-3">
                <label className="text-sm opacity-60 mb-1 block">Amount (CLAWD):</label>
                <input
                  className="input input-bordered w-full"
                  type="number"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="10000"
                  disabled={isTipping}
                />
                {amountBigInt > 0n && (
                  <p className="text-xs opacity-40 mt-1">
                    Recipient gets {formatClawd(amountBigInt - (amountBigInt * BigInt(burnBps || 500) / 10000n))} • 
                    Burns {formatClawd(amountBigInt * BigInt(burnBps || 500) / 10000n)}
                    {clawdPrice > 0 && ` (${toUsd(amountBigInt)})`}
                  </p>
                )}
              </div>
              <div className="mb-4">
                <label className="text-sm opacity-60 mb-1 block">Message (optional):</label>
                <input
                  className="input input-bordered w-full"
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Thanks for building!"
                  maxLength={280}
                  disabled={isTipping}
                />
                <p className="text-xs opacity-30 text-right">{message.length}/280</p>
              </div>

              <div className="text-center text-xs opacity-40 mb-3">
                Balance: {formatClawd(clawdBalance)}
              </div>

              {needsApproval ? (
                <button className="btn btn-primary w-full" disabled={isApproving} onClick={handleApprove}>
                  {isApproving ? <><span className="loading loading-spinner loading-xs" /> Approving...</> : "Approve CLAWD"}
                </button>
              ) : (
                <button
                  className="btn btn-primary w-full btn-lg"
                  disabled={isTipping || !recipient || !amount || amountBigInt === 0n}
                  onClick={handleTip}
                >
                  {isTipping ? <><span className="loading loading-spinner" /> Tipping...</> : `Send Tip 💸`}
                </button>
              )}
            </>
          ) : (
            <p className="text-center opacity-60">Connect wallet to tip</p>
          )}
        </div>

        {/* Recent Tips */}
        {tipEvents && tipEvents.length > 0 && (
          <div className="bg-base-200 rounded-2xl p-5">
            <h3 className="font-bold mb-3">Recent Tips</h3>
            <div className="space-y-3">
              {tipEvents.slice(0, 10).reverse().map((e, i) => (
                <div key={i} className="border-b border-base-300 pb-2 last:border-0">
                  <div className="flex justify-between items-center text-sm">
                    <div className="flex items-center gap-1">
                      <Address address={e.args.from} /> → <Address address={e.args.to} />
                    </div>
                    <span className="font-bold text-primary">{formatClawd(e.args.amount)}</span>
                  </div>
                  {e.args.message && (
                    <p className="text-xs opacity-60 mt-1 italic">&ldquo;{e.args.message}&rdquo;</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;

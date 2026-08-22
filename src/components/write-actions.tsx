"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { findFinalizedPromise, getSummary, waitAccepted, writeContract } from "@/lib/genlayer/contract";
import { formatGen, localInputToIsoUtc } from "@/lib/format";
import { OPEN_FEE_WEI, KEEPER_REWARD_WEI, CATEGORIES } from "@/lib/genlayer/config";
import { CATEGORY_LABEL, type Category } from "@/lib/types";
import { useTransactions } from "./transaction-provider";
import { useWallet } from "./wallet-provider";

function demoWindow() {
  // A commitment already made in the past, with a deadline also already past -- demonstrating
  // that PromiseTracker, like MoodMarket's retroactive windows, carries no payout claim tied to
  // its own outcome, so the demo can be checked immediately after logging rather than waiting.
  const deadline = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const promised = new Date(deadline.getTime() - 30 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const toLocal = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return { promised: toLocal(promised), deadline: toLocal(deadline) };
}

// log_promise is a payable write requiring the exact OPEN_FEE_WEI value. Every [EXPECTED]
// condition the contract enforces is checked here first, so a mistake surfaces as a form error
// instead of a reverted transaction that still spends gas.
function preflightPromiseError(state: {
  entityName: string;
  promiseText: string;
  sourceReference: string;
  keywords: string;
  category: string;
  promised: string;
  deadline: string;
}): string | null {
  if (state.entityName.trim().length < 2 || state.entityName.length > 100) {
    return "Entity name must be between 2 and 100 characters.";
  }
  if (state.promiseText.trim().length < 10 || state.promiseText.length > 400) {
    return "Promise description must be between 10 and 400 characters.";
  }
  if (state.sourceReference.trim().length < 10 || state.sourceReference.length > 200) {
    return "Source reference must be between 10 and 200 characters.";
  }
  const sourceLower = state.sourceReference.trim().toLowerCase();
  if (!sourceLower.startsWith("http://") && !sourceLower.startsWith("https://")) {
    return "Source reference must be a link (starting with http:// or https://) so validators can fetch and verify it.";
  }
  if (state.keywords.trim().length < 3 || state.keywords.length > 200) {
    return "Search keywords must be between 3 and 200 characters.";
  }
  if (!CATEGORIES.includes(state.category as Category)) {
    return "Choose a category.";
  }
  const promisedIso = localInputToIsoUtc(state.promised);
  const deadlineIso = localInputToIsoUtc(state.deadline);
  if (!promisedIso || !deadlineIso) return "Enter a valid promised-on date and deadline.";
  if (deadlineIso <= promisedIso) return "Deadline must be after the promised-on date.";
  const spanDays = (new Date(deadlineIso).getTime() - new Date(promisedIso).getTime()) / 86_400_000;
  if (spanDays > 730) return "The span from promised-on to deadline cannot exceed 730 days.";
  return null;
}

export function LogPromiseForm() {
  const wallet = useWallet();
  const { track, update } = useTransactions();
  const router = useRouter();
  const demo = demoWindow();
  const [entityName, setEntityName] = useState("");
  const [promiseText, setPromiseText] = useState("");
  const [sourceReference, setSourceReference] = useState("");
  const [keywords, setKeywords] = useState("");
  const [category, setCategory] = useState<Category>("TECH_RELEASE");
  const [promised, setPromised] = useState(demo.promised);
  const [deadline, setDeadline] = useState(demo.deadline);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const preflightError = preflightPromiseError({
      entityName, promiseText, sourceReference, keywords, category, promised, deadline,
    });
    if (preflightError) {
      setError(preflightError);
      return;
    }
    if (wallet.mode === "none") {
      setError("Connect or create a wallet first.");
      return;
    }
    setBusy(true);
    setStatus("Preparing transaction...");
    try {
      const client = await wallet.getWriteClient();
      const before = await getSummary();
      const countBefore = BigInt(before.promise_count);
      const promisedIso = localInputToIsoUtc(promised);
      const deadlineIso = localInputToIsoUtc(deadline);
      setStatus("Sending log_promise...");
      const hash = await writeContract(
        client,
        "log_promise",
        [entityName.trim(), category, promiseText.trim(), sourceReference.trim(), keywords.trim(), promisedIso, deadlineIso],
        OPEN_FEE_WEI,
      );
      track({
        hash,
        label: `Log promise: ${entityName.trim()}`,
        createdAt: new Date().toISOString(),
        status: "PENDING",
        functionName: "log_promise",
      });
      setStatus("Waiting for consensus to finalize...");
      const receipt = await waitAccepted(client, hash);
      update(hash, (String(receipt.status ?? "FINALIZED").toUpperCase()) as never);
      setStatus("Finalized. Locating your entry...");
      const promise = await findFinalizedPromise(countBefore, wallet.address as `0x${string}`, entityName.trim());
      router.push(`/promise/${promise.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to log promise.");
    } finally {
      setBusy(false);
      setStatus(null);
    }
  }

  return (
    <form onSubmit={submit} className="pt-card space-y-5 p-6">
      <div>
        <label className="pt-eyebrow" htmlFor="entityName">Entity</label>
        <input
          id="entityName"
          className="pt-input mt-1.5 w-full"
          value={entityName}
          onChange={(event) => setEntityName(event.target.value)}
          placeholder="e.g. Aurora Labs"
          maxLength={100}
        />
      </div>
      <div>
        <label className="pt-eyebrow" htmlFor="promiseText">What was promised</label>
        <textarea
          id="promiseText"
          className="pt-input mt-1.5 w-full"
          rows={3}
          value={promiseText}
          onChange={(event) => setPromiseText(event.target.value)}
          placeholder="A short, factual description in your own words -- not a copied quote"
          maxLength={400}
        />
      </div>
      <div>
        <label className="pt-eyebrow" htmlFor="sourceReference">Link to where it was promised</label>
        <input
          id="sourceReference"
          type="url"
          className="pt-input mt-1.5 w-full"
          value={sourceReference}
          onChange={(event) => setSourceReference(event.target.value)}
          placeholder="e.g. https://blog.example.com/2026-roadmap"
          maxLength={200}
        />
        <p className="mt-1.5 text-xs text-[hsl(var(--muted-foreground))]">
          Must be a link validators can fetch directly -- a blog post, press release, tweet, or
          changelog. Validators authenticate this page against your description before grading
          fulfillment, so an unreachable or unrelated link resolves as unverifiable.
        </p>
      </div>
      <div>
        <label className="pt-eyebrow" htmlFor="keywords">Search keywords</label>
        <input
          id="keywords"
          className="pt-input mt-1.5 w-full"
          value={keywords}
          onChange={(event) => setKeywords(event.target.value)}
          placeholder="e.g. Aurora Labs staking dashboard"
          maxLength={200}
        />
        <p className="mt-1.5 text-xs text-[hsl(var(--muted-foreground))]">
          Sent to GitHub, Google News, and Wikipedia searches. Keep them specific enough to
          avoid unrelated results.
        </p>
      </div>
      <div>
        <span className="pt-eyebrow">Category</span>
        <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {CATEGORIES.map((value) => (
            <button
              key={value}
              type="button"
              className={`pt-btn-ghost px-3 py-2 text-sm ${category === value ? "border-[hsl(var(--primary))] text-[hsl(var(--primary))]" : ""}`}
              onClick={() => setCategory(value as Category)}
            >
              {CATEGORY_LABEL[value as Category]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="pt-eyebrow" htmlFor="promised">Promised on</label>
          <input
            id="promised"
            type="datetime-local"
            className="pt-input mt-1.5 w-full"
            value={promised}
            onChange={(event) => setPromised(event.target.value)}
          />
        </div>
        <div>
          <label className="pt-eyebrow" htmlFor="deadline">Deadline</label>
          <input
            id="deadline"
            type="datetime-local"
            className="pt-input mt-1.5 w-full"
            value={deadline}
            onChange={(event) => setDeadline(event.target.value)}
          />
        </div>
      </div>
      <p className="text-xs text-[hsl(var(--muted-foreground))]">
        A deadline that has already passed is fine -- there is no payout claim tied to this
        entry&apos;s own outcome, so logging a commitment that already came due is the normal
        case, up to 730 days from when it was promised.
      </p>
      <div className="pt-gauge" data-tick="FEE">
        <p className="text-sm">
          Logging a promise costs a fixed <strong>{formatGen(OPEN_FEE_WEI)}</strong> anti-spam
          fee. It funds a <strong>{formatGen(KEEPER_REWARD_WEI)}</strong> reward paid to whoever
          calls <span className="pt-mono">check_promise</span> once the deadline passes --
          possibly you, possibly someone else entirely.
        </p>
      </div>
      {error ? (
        <p className="text-sm" style={{ color: "hsl(var(--bad))" }}>{error}</p>
      ) : null}
      {status ? (
        <p className="text-sm text-[hsl(var(--muted-foreground))]" aria-live="polite">{status}</p>
      ) : null}
      <button className="pt-btn-primary w-full px-4 py-3 text-sm" type="submit" disabled={busy}>
        {busy ? "Logging promise..." : `Log promise for ${formatGen(OPEN_FEE_WEI)}`}
      </button>
    </form>
  );
}

export function CheckPromiseButton({ promiseId, deadline }: { promiseId: string; deadline: string }) {
  const wallet = useWallet();
  const { track, update } = useTransactions();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deadlineMs = Date.parse(deadline);
  const notYetDue = Number.isFinite(deadlineMs) && Date.now() < deadlineMs;

  async function check() {
    setError(null);
    if (wallet.mode === "none") {
      setError("Connect or create a wallet first.");
      return;
    }
    setBusy(true);
    try {
      const client = await wallet.getWriteClient();
      const hash = await writeContract(client, "check_promise", [promiseId], 0n);
      track({
        hash,
        label: `Check ${promiseId}`,
        createdAt: new Date().toISOString(),
        status: "PENDING",
        functionName: "check_promise",
      });
      const receipt = await waitAccepted(client, hash);
      update(hash, (String(receipt.status ?? "FINALIZED").toUpperCase()) as never);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to check promise.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        className="pt-btn-primary px-4 py-2.5 text-sm"
        onClick={check}
        disabled={busy || notYetDue}
        title={notYetDue ? "The deadline has not passed yet" : undefined}
      >
        {busy ? "Checking..." : notYetDue ? "Deadline not reached" : "Check this promise"}
      </button>
      <p className="text-xs text-[hsl(var(--muted-foreground))]">
        Anyone may call this once the deadline passes -- not just who logged it. A small
        {" "}{formatGen(KEEPER_REWARD_WEI)} reward is paid to whoever does, best-effort, from the
        entry&apos;s own open fee, capped at two paid rewards per promise so repeated retries
        can&apos;t drain the shared reserve.
      </p>
      {error ? <p className="text-sm" style={{ color: "hsl(var(--bad))" }}>{error}</p> : null}
    </div>
  );
}

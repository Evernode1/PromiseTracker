import Link from "next/link";
import { notFound } from "next/navigation";
import { getPromise } from "@/lib/genlayer/contract";
import { displayTime, categoryLabel, verdictTone } from "@/lib/format";
import { VERDICT_LABEL } from "@/lib/types";
import { CheckPromiseButton } from "@/components/write-actions";

export const dynamic = "force-dynamic";

export default async function PromiseDetailPage({
  params,
}: {
  params: Promise<{ promiseId: string }>;
}) {
  const { promiseId } = await params;
  const promise = await getPromise(promiseId);
  if (!promise) notFound();

  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <Link href="/promises" className="pt-tag">&larr; Back to the ledger</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="pt-tag">{promise.id} &middot; {categoryLabel(promise.category)}</span>
          <h1 className="mt-1 text-3xl font-semibold">{promise.entity_name}</h1>
        </div>
        {promise.resolution_status ? (
          <span className={`pt-pill text-base ${verdictTone(promise.resolution_status)}`}>
            {VERDICT_LABEL[promise.resolution_status as keyof typeof VERDICT_LABEL] ?? promise.resolution_status}
          </span>
        ) : (
          <span className="pt-pill text-base">Awaiting check</span>
        )}
      </div>

      <div className="pt-entry mt-6 p-5">
        <span className="pt-tag block">What was promised</span>
        <p className="mt-1.5 text-sm leading-relaxed">{promise.promise_text}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <span className="pt-tag block">Promised on</span>
            <span className="pt-mono text-sm">{displayTime(promise.promised_at)}</span>
          </div>
          <div>
            <span className="pt-tag block">Deadline</span>
            <span className="pt-mono text-sm">{displayTime(promise.deadline)}</span>
          </div>
          <div>
            <span className="pt-tag block">Source</span>
            <a
              href={promise.source_reference}
              target="_blank"
              rel="noreferrer noopener"
              className="text-sm underline break-all"
            >
              {promise.source_reference}
            </a>
          </div>
        </div>
        {promise.check_attempts > 0 ? (
          <p className="mt-3 text-xs text-[hsl(var(--muted-foreground))]">
            {promise.source_authenticated
              ? "Validators fetched this link and confirmed it supports the commitment above."
              : "Validators could not authenticate this link against the commitment above, so the verdict is unverifiable."}
            {" "}A logger-controlled source is never enough on its own to close the record --
            {promise.corroborated
              ? " GitHub or News independently corroborated it too."
              : " independent GitHub/News corroboration is required before a permanent verdict can be recorded."}
          </p>
        ) : null}
      </div>

      {!promise.resolved ? (
        <div className="pt-entry mt-6 p-5">
          <span className="pt-tag">Check status</span>
          <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">
            {promise.check_attempts > 0
              ? `Last attempt came back ${VERDICT_LABEL[promise.resolution_status as keyof typeof VERDICT_LABEL] ?? promise.resolution_status}. A retry is allowed once the recheck cooldown has elapsed.`
              : `This promise has not been checked yet.`}
          </p>
          <div className="mt-4">
            <CheckPromiseButton promiseId={promise.id} deadline={promise.deadline} />
          </div>
        </div>
      ) : null}

      {promise.rationale ? (
        <div className="pt-entry mt-6 p-5">
          <span className="pt-tag">Validator rationale</span>
          <p className="mt-2 text-sm leading-relaxed">{promise.rationale}</p>
        </div>
      ) : null}

      {(promise.source_summary || promise.github_summary || promise.news_summary || promise.wiki_summary) ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="pt-log-entry py-1">
            <span className="pt-tag block">
              Source D &middot; Original commitment {promise.check_attempts > 0 ? (promise.source_authenticated ? "(authenticated)" : "(not authenticated)") : ""}
            </span>
            <p className="mt-1 text-sm">{promise.source_summary || "Nothing recorded yet."}</p>
          </div>
          <div className="pt-log-entry py-1">
            <span className="pt-tag block">Source A &middot; GitHub</span>
            <p className="mt-1 text-sm">{promise.github_summary || "Nothing recorded yet."}</p>
          </div>
          <div className="pt-log-entry py-1">
            <span className="pt-tag block">Source B &middot; Google News</span>
            <p className="mt-1 text-sm">{promise.news_summary || "Nothing recorded yet."}</p>
          </div>
          <div className="pt-log-entry py-1">
            <span className="pt-tag block">Source C &middot; Wikipedia</span>
            <p className="mt-1 text-sm">{promise.wiki_summary || "Nothing recorded yet."}</p>
          </div>
        </div>
      ) : null}

      <div className="mt-8 text-xs text-[hsl(var(--muted-foreground))]">
        <p>Logged by <span className="pt-mono">{promise.logger}</span> at {displayTime(promise.created_at)}.</p>
        <p className="mt-1">Check attempts: {promise.check_attempts}{promise.resolved_at ? ` &middot; resolved at ${displayTime(promise.resolved_at)}` : ""}</p>
        <p className="mt-1">Keeper rewards paid: {promise.keeper_rewards_paid} of 2 max per promise.</p>
      </div>
    </main>
  );
}

import Link from "next/link";
import { listPromises } from "@/lib/genlayer/contract";
import { displayTime, categoryLabel, verdictTone } from "@/lib/format";
import { VERDICT_LABEL } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PromisesPage() {
  const promises = await listPromises();

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <span className="pt-tag">Browse the ledger</span>
      <h1 className="mt-2 text-3xl font-semibold">Every commitment ever logged</h1>
      <p className="mt-2 max-w-2xl text-sm text-[hsl(var(--muted-foreground))]">
        Open to anyone, no wallet required to read it. Each entry is a direct read from the
        deployed contract, not a copy. Deep-link any entry and it reflects the chain at the
        moment you load it.
      </p>

      {promises.length === 0 ? (
        <div className="pt-entry mt-8 p-8 text-center text-sm text-[hsl(var(--muted-foreground))]">
          No promise has been logged yet.
        </div>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {promises.map((promise) => (
            <Link key={promise.id} href={`/promise/${promise.id}`} className="pt-entry block p-5 transition hover:shadow-md">
              <div className="flex items-center justify-between gap-3">
                <span className="pt-tag">{promise.id} &middot; {categoryLabel(promise.category)}</span>
                {promise.resolution_status ? (
                  <span className={`pt-pill ${verdictTone(promise.resolution_status)}`}>
                    {VERDICT_LABEL[promise.resolution_status as keyof typeof VERDICT_LABEL] ?? promise.resolution_status}
                  </span>
                ) : (
                  <span className="pt-pill">Awaiting check</span>
                )}
              </div>
              <h2 className="mt-2 text-xl font-semibold">{promise.entity_name}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-[hsl(var(--muted-foreground))]">{promise.promise_text}</p>
              <p className="mt-3 text-xs text-[hsl(var(--muted-foreground))]">
                Deadline {displayTime(promise.deadline)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}

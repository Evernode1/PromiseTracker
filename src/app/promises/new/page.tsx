import { LogPromiseForm } from "@/components/write-actions";

export default function NewPromisePage() {
  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-5 py-10 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <span className="pt-tag">Log a promise</span>
        <h1 className="mt-2 text-3xl font-semibold">Put a commitment on the record</h1>
        <p className="mt-3 max-w-xl text-sm text-[hsl(var(--muted-foreground))]">
          Name who promised what, and by when. GenLayer validators check the outcome once the
          deadline passes -- nobody, including you, decides whether it was kept by writing it in.
        </p>
        <div className="mt-8">
          <LogPromiseForm />
        </div>
      </div>
      <aside className="space-y-4">
        <div className="pt-entry p-5">
          <span className="pt-tag">What happens next</span>
          <ol className="mt-3 space-y-3 text-sm">
            <li className="flex gap-3">
              <span className="pt-step-number">1</span>
              <span>Your entry is written to the contract immediately -- no consensus round yet, nothing to judge.</span>
            </li>
            <li className="flex gap-3">
              <span className="pt-step-number">2</span>
              <span>Once the deadline passes, anyone can call check_promise -- including you, the entity itself, or a watchdog bot.</span>
            </li>
            <li className="flex gap-3">
              <span className="pt-step-number">3</span>
              <span>Validators fetch your source link to authenticate the commitment, then independently fetch GitHub, Google News, and Wikipedia, reconciling all four into a fulfillment verdict.</span>
            </li>
            <li className="flex gap-3">
              <span className="pt-step-number">4</span>
              <span>If the evidence is too thin or contradictory, the entry logs UNVERIFIABLE and stays open for a retry after a cooldown, rather than guessing.</span>
            </li>
          </ol>
        </div>
        <div className="pt-entry p-5 text-sm text-[hsl(var(--muted-foreground))]">
          <span className="pt-tag block">Write it, don&apos;t quote it</span>
          <p className="mt-2">
            Describe the commitment in your own words. This is a factual record of what was
            promised, not a place to reproduce someone else&apos;s exact wording.
          </p>
        </div>
      </aside>
    </main>
  );
}

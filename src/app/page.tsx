import Link from "next/link";

export const dynamic = "force-dynamic";

const ledgerLine: Array<{ n: string; title: string; body: string; kind: "det" | "nondet" }> = [
  { n: "01", title: "Log a promise", body: "An entity, what they promised, where they said it, search keywords, and a deadline, written straight to the contract. No consensus round, no LLM call yet.", kind: "det" },
  { n: "02", title: "The deadline runs", body: "Nothing happens while the deadline is still ahead. There is nothing to trust yet, only a clock that has not reached the deadline.", kind: "det" },
  { n: "03", title: "Anyone triggers a check", body: "Once the deadline has passed, check_promise is permissionless -- a keeper, the entity itself, a watchdog bot, or a downstream dApp reading this as a feed can call it.", kind: "det" },
  { n: "04", title: "Source authentication", body: "Validators fetch the logger's own source link first and confirm it actually supports the claimed commitment -- the premise itself, authenticated before anything else runs.", kind: "nondet" },
  { n: "05", title: "GitHub read", body: "Validators independently fetch issues and pull requests, date-filtered from when the promise was made through today, a real signal for code-shaped work.", kind: "nondet" },
  { n: "06", title: "Google News read", body: "A second, independent fetch: news coverage over the same span, the primary signal for non-technical commitments.", kind: "nondet" },
  { n: "07", title: "Wikipedia check", body: "A fourth fetch, used only to confirm the entity is real and identifiable enough that these searches could plausibly find evidence about it.", kind: "nondet" },
  { n: "08", title: "Consensus verdict", body: "gl.eq_principle.prompt_comparative reconciles all four into fulfilled-on-time, fulfilled-late, partially-fulfilled, broken, or unverifiable -- forced to unverifiable outright if the source couldn't be authenticated, never a guess dressed up as a finding.", kind: "nondet" },
  { n: "09", title: "Keeper reward, best-effort and capped", body: "The entry's own open fee funds a small reward paid to whoever called check_promise -- for doing the work, not for which verdict came back -- capped at two payouts per promise so retries can't drain the shared reserve.", kind: "det" },
];

const whyHard: Array<[string, string]> = [
  ["Self-reported delivery isn't proof", "An entity announcing its own success has every reason to describe partial or delayed work as \"done\"."],
  ["One code repo isn't the whole story", "GitHub activity is a real signal for tech promises, but plenty of real commitments never show up as an issue or a pull request."],
  ["News coverage is what got reported, not what happened", "Plenty of quiet delivery, and plenty of quiet cancellation, never makes it into a headline either way."],
  ["\"No news\" isn't \"broken\"", "A commitment nobody wrote about yet is unverifiable, not automatically failed -- collapsing those into one outcome would be its own kind of dishonesty."],
  ["Late isn't the same as broken", "A promise delivered after its deadline is a genuinely different fact than one that was never delivered at all, and a fair record has to say which."],
  ["The asker grading their own promise", "A logger who could privately decide their own entry's verdict has every reason to grade it favorably."],
  ["An unverified premise is not a fact", "Grading fulfillment against a promise nobody but the logger ever confirmed was really made isn't accountability -- it's trusting the logger twice."],
];

const howItWorks: Array<[string, string]> = [
  ["Log a promise", "Anyone can name an entity, what they promised, where, and a deadline -- even one already past, since no payout claim is tied to the outcome."],
  ["Pay the fixed open fee", "A small, exact anti-spam fee funds the keeper reward that later pays whoever checks this exact entry."],
  ["The deadline runs, untouched", "The entry sits unresolved. The deterministic gate that unlocks a verdict simply hasn't opened yet."],
  ["Anyone pulls the verdict", "Once the deadline passes, check_promise is permissionless. A keeper, the entity, or a curious stranger can call it."],
  ["Validators log what they found", "Consensus authenticates the source link first, then triangulates three more independent sources into one of five verdicts, grounded in cited evidence."],
  ["Thin evidence reopens, it doesn't fake a verdict", "Inconclusive evidence logs as UNVERIFIABLE. The entry stays claimable after a cooldown, not silently closed."],
];

export default function Home() {
  return (
    <div>
      <section className="mx-auto max-w-3xl px-5 pb-4 pt-14 text-center">
        <span className="pt-tag">A permissionless public-accountability ledger</span>
        <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
          Promises, checked by validators, not asserted by anyone.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-[hsl(var(--muted-foreground))]">
          PROMISETRACKER is a GenLayer-native accountability oracle. Log any public commitment
          with a link to where it was made and a deadline, and once that deadline passes,
          GenLayer validators authenticate the source, then independently fetch GitHub activity,
          news coverage, and Wikipedia, and reconcile it all into a fulfillment verdict. Nobody&rsquo;s
          word decides it but the evidence.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/promises/new" className="pt-btn-primary px-5 py-3">
            Log a Promise
          </Link>
          <Link href="/promises" className="pt-btn-ghost px-5 py-3">
            Browse the Ledger
          </Link>
          <Link href="/dashboard" className="pt-btn-ghost px-5 py-3">
            My Log
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-16">
        <div className="text-center">
          <span className="pt-tag">The ledger line</span>
          <h2 className="mt-2 text-2xl font-semibold">What actually happens between logging a promise and a verdict</h2>
        </div>
        <div className="mt-10 space-y-4">
          {ledgerLine.map((step, i) => (
            <div key={step.n} className={`flex ${i % 2 === 0 ? "justify-start" : "justify-end"}`}>
              <div className="pt-gauge w-full max-w-sm" data-tick={step.kind === "nondet" ? "CONSENSUS" : "DETERMINISTIC"}>
                <div className="flex items-baseline gap-2">
                  <span className="pt-tag">{step.n}</span>
                  <h3 className="text-sm font-semibold">{step.title}</h3>
                </div>
                <p className="mt-1.5 text-sm leading-6 text-[hsl(var(--muted-foreground))]">{step.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-14">
        <span className="pt-tag">Why reading fulfillment is hard to trust</span>
        <h2 className="mt-2 max-w-xl text-2xl font-semibold">Nobody grading their own promise was ever going to settle this fairly</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {whyHard.map(([title, body]) => (
            <div className="pt-entry p-5" key={title}>
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-14">
        <span className="pt-tag">How PromiseTracker works</span>
        <ol className="mt-5 space-y-5">
          {howItWorks.map(([title, body], i) => (
            <li className="pt-log-entry py-1" key={title}>
              <div className="flex items-baseline gap-2">
                <span className="pt-tag">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="text-base font-semibold">{title}</h3>
              </div>
              <p className="mt-1.5 max-w-lg text-sm leading-6 text-[hsl(var(--muted-foreground))]">{body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8">
          <Link href="/how-it-works" className="text-sm underline-offset-4 hover:underline">
            Read the full ledger manual
          </Link>
        </div>
      </section>
    </div>
  );
}

const steps = [
  {
    title: "01. Log a promise",
    body: "Name the entity, describe what they promised in your own words, link to where it was promised, give search keywords, and set a deadline. The link must be a fetchable URL -- it's what validators later authenticate the commitment against. A small fixed fee (0.005 GEN) is paid into a reserve that funds later check rewards. Nothing is judged yet.",
  },
  {
    title: "02. The deadline runs",
    body: "The entry sits unresolved until the deadline passes, even if the whole thing -- promise and deadline both -- is already in the past when logged. Unlike a forward-looking insurance coverage window, no payout claim is tied to an entry's own outcome, so logging an already-due commitment carries no moral hazard.",
  },
  {
    title: "03. Anyone can trigger a check",
    body: "Once the deadline has passed, calling check_promise is permissionless. You, the entity itself, or an automated keeper can pull it. A small reward (0.002 GEN) is paid to whoever calls it, best-effort, from that entry's own open fee, whether or not the verdict turns out conclusive -- capped at two paid rewards per promise so an entry stuck retrying can't keep drawing on the shared reserve forever.",
  },
  {
    title: "04. Validators authenticate the source, then triangulate three more",
    body: "GenLayer validators first fetch the logger's own source link and confirm it actually supports the claimed commitment -- a premise nobody but the logger has ever verified otherwise. Only once that authentication passes do they go on to fetch a GitHub issues/PRs search and a Google News search, both date-filtered from when the promise was made through the moment of the check, plus an undated Wikipedia notability check. None of these alone proves fulfillment; reconciling all four is the point.",
  },
  {
    title: "05. Five possible verdicts, never a guess",
    body: "Validators reconcile the evidence into one of: FULFILLED_ON_TIME, FULFILLED_LATE, PARTIALLY_FULFILLED, BROKEN, or UNVERIFIABLE. The contract itself validates that the returned verdict is one of the real categories, and forces UNVERIFIABLE outright whenever the source link could not be authenticated -- a model's claim is never trusted at face value.",
  },
  {
    title: "06. Permanent verdicts need a second, independent witness",
    body: "Authentication only proves the source link's wording matches -- since a logger controls both the promise text and the source link, that alone can't prove the link is genuinely attributable to the entity. So FULFILLED_ON_TIME, FULFILLED_LATE, and BROKEN -- the three irreversible outcomes -- additionally require GitHub or News to have independently turned up something relevant. No independent trace, no permanent verdict: it falls back to UNVERIFIABLE instead, however convincing the source link alone looks.",
  },
  {
    title: "07. Thin evidence reopens, it doesn't fake a verdict",
    body: "If the evidence is thin, off-topic, uncorroborated, or genuinely ambiguous, the entry logs UNVERIFIABLE rather than guessing, and stays open for a retry after a 30-minute cooldown. Only a corroborated FULFILLED_ON_TIME, FULFILLED_LATE, or BROKEN closes the entry for good; PARTIALLY_FULFILLED and UNVERIFIABLE always leave it open, since later evidence could still change either picture.",
  },
];

export default function HowItWorksPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <span className="pt-tag">Ledger manual</span>
      <h1 className="mt-2 text-3xl font-semibold">How an entry moves through the ledger</h1>
      <p className="mt-4 text-sm leading-7 text-[hsl(var(--muted-foreground))]">
        PromiseTracker is a GenLayer Intelligent Contract that fetches its own evidence about
        whether a public commitment was kept and asks independent validators to agree on what it
        means, at the moment a verdict is pulled -- not at the moment anyone asks for one.
      </p>
      <ol className="mt-8 space-y-6">
        {steps.map((step) => (
          <li key={step.title} className="pt-log-entry py-2">
            <h2 className="text-lg font-semibold">{step.title}</h2>
            <p className="mt-2 text-sm leading-7 text-[hsl(var(--muted-foreground))]">{step.body}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}

# PromiseTracker

A permissionless public-accountability ledger for commitments, settled by GenLayer consensus
over real independent evidence instead of any self-interested party's own account of whether
they kept their word.

## Update -- resubmission (steward feedback addressed)

A steward flagged that the original commitment (`source_reference`) was never fetched or
authenticated, so validators could permanently grade a logger-controlled premise, and that
keeper rewards had no per-promise limit, so a stuck entry's retries could drain the shared
reserve. Both are fixed in this submission:

- **`source_reference` is now a required, fetchable URL, authenticated before grading.**
  `log_promise` rejects anything that isn't an `http://`/`https://` link. `check_promise` fetches
  it directly as a new **Source D** and requires validators to first confirm it actually supports
  the claimed commitment before grading fulfillment at all. If Source D is unreachable, off-topic,
  or doesn't support the claim, the verdict is forced to `UNVERIFIABLE` regardless of what the
  model says about A/B/C -- the same defensive-downgrade discipline the contract already applied
  to invalid verdict strings, now applied to the premise itself.
- **Keeper rewards are capped at `MAX_KEEPER_REWARDS_PER_PROMISE = 2` per promise.** Since the
  open fee (0.005 GEN) is more than twice the reward (0.002 GEN), every promise's own fee now
  guarantees a net surplus into the shared reserve even in its worst case (two paid retries),
  so no single stuck entry can use repeated cooldown-gated rechecks to draw down value that other
  promises' fees paid in. `check_promise` still always runs and still always settles a verdict
  once the cap is hit -- only the reward payout stops, never the accountability record itself.

See `contracts/PromiseTracker.py` (`_require_url`, Source D in `_consensus_verdict`,
`keeper_rewards_paid`) and the new tests in `tests/direct/test_promisetracker.py` covering both
changes.

## Update -- resubmission round 2 (steward feedback addressed)

A steward confirmed the keeper cap and source fetch, but flagged that authentication alone was
still not enough: any logger-selected page can pass authentication simply by containing wording
that matches `promise_text`, since the logger controls both fields. That still let a fabricated,
logger-controlled premise permanently finalize a `BROKEN` verdict (or, symmetrically, a false
`FULFILLED` credit). Fixed:

- **Permanent verdicts now require independent corroboration, not just authentication.**
  Authenticating Source D only confirms the *wording* matches -- it says nothing about whether
  Source D is actually attributable to the entity. `FULFILLED_ON_TIME`, `FULFILLED_LATE`, and
  `BROKEN` are irreversible once recorded, so none of them may be finalized unless Source A
  (GitHub) or Source B (News) -- both independent of the logger -- also turned up something
  genuinely relevant to the specific commitment. Without that, the verdict is forced to
  `UNVERIFIABLE` and the entry stays open, challengeable, and retryable, exactly as the steward
  asked. `PARTIALLY_FULFILLED`/`UNVERIFIABLE` are already non-terminal, so they aren't gated.
- **The model's own `corroborated` claim is cross-checked, not trusted outright.** The contract
  independently derives whether Source A/B actually reported anything (i.e. their summaries
  aren't literally "nothing relevant found") and ANDs that against the model's own flag, so a
  validator can't just assert corroboration while its own evidence summaries say otherwise --
  the same defensive-downgrade discipline already used for `resolution_status` and
  `source_authenticated`.

See the new `corroborated` field on `Promise`, the corroboration gate in `check_promise`, and the
adversarial tests `test_check_promise_forces_unverifiable_on_fabricated_broken_without_corroboration`,
`test_check_promise_forces_unverifiable_on_fabricated_fulfilled_without_corroboration`, and
`test_check_promise_ignores_corroborated_flag_when_summaries_show_nothing_found` in
`tests/direct/test_promisetracker.py`, which simulate exactly the fabricated-matching-page attack
and confirm it cannot finalize a record. Redeployed at
`0x0068EBE2DCC5b462936b651558E42e0B2c2000Cb` with both rounds of fixes live.

## Reviewer summary

PromiseTracker lets anyone **log a promise**: which entity made it, what was promised (in the
logger's own words), a link to where it was promised, search keywords, and a deadline -- even a
deadline that has already passed. Once that deadline passes, calling **`check_promise`** is
permissionless: GenLayer validators first fetch that link directly and authenticate it against
the claimed commitment, then independently fetch GitHub issue/PR activity, Google News coverage,
and a Wikipedia notability check, all date-bounded from when the promise was made through the
moment of the check, and reconcile everything into one of five verdicts: `FULFILLED_ON_TIME`,
`FULFILLED_LATE`, `PARTIALLY_FULFILLED`, `BROKEN`, or `UNVERIFIABLE`. A small, fixed open fee
funds a keeper reward paid to whoever calls `check_promise`, capped per promise, so checking is
economically self-sustaining rather than depending on the promise's own logger to bother
finishing it -- without letting an unresolved entry drain the pool through endless retries.

- **Live app**: https://promise-tracker-gamma.vercel.app
- **Source**: https://github.com/Evernode1/PromiseTracker
- **Contract**: `0x0068EBE2DCC5b462936b651558E42e0B2c2000Cb`
- **Main workflow**: log a promise with a source URL (deterministic write, pays a fixed 0.005 GEN
  fee) -> wait for the deadline to pass -> anyone calls `check_promise` -> validators authenticate
  the source, then triangulate three more independent sources into a fulfillment verdict -> a
  0.002 GEN keeper reward is paid to the caller, best-effort, capped at two payouts per promise.

## Problem and counterfactual

Public commitments -- a project's roadmap item, a company's pledge, an organization's stated
initiative -- are made constantly, and there is no reliable, independent, permanent record of
whether they were actually kept:

- **Self-reported delivery isn't proof.** An entity announcing its own success has every reason
  to describe partial, delayed, or quietly-abandoned work as "done." There is no structural
  reason to trust a self-graded outcome.
- **No single source proves fulfillment.** GitHub activity is a real signal for a code-shaped
  promise, but plenty of real commitments -- an organizational initiative, a general public
  pledge -- never show up there at all. News coverage is broader, but it only reflects what
  outlets chose to report, not the full universe of what actually happened.
- **"No news" is not "broken."** A commitment nobody has written about yet is unverifiable, not
  automatically failed. Collapsing "we don't know" into "it failed" would be its own kind of
  dishonesty, just as damaging as collapsing it into "it succeeded."
- **Late is not the same as broken.** A promise delivered after its deadline is a genuinely
  different fact from one that was never delivered at all, and a fair record has to distinguish
  them rather than flattening both into a single "missed" outcome.
- **Whoever controls the record controls the story.** A centralized "accountability tracker" run
  by any single party -- including the entity itself, including a platform with a stake in one
  side looking good -- has a structural incentive to shade results, whether or not any specific
  instance is dishonest.

GenLayer is central to this at exactly one point, but it is a point ordinary code cannot resolve:
reading real, cited natural-language evidence and judging, in good faith, whether it actually
supports on-time delivery, late delivery, partial delivery, outright cancellation, or nothing
conclusive at all. There is no formula that turns a GitHub search result and a news headline list
into one of five fulfillment categories -- and there should not be a formula that lets any single
party assert it either. That is exactly the job GenLayer's non-deterministic consensus exists for.

## Why this design, not a simpler one

- **Evidence spans from when the promise was made to whenever the check actually runs, not a
  fixed window.** A promise can legitimately be delivered weeks or months after its deadline;
  bounding evidence collection to the deadline itself would make `FULFILLED_LATE` undetectable by
  construction. The window's upper bound moves with the check, not with the deadline.
- **Five verdicts, not three.** Collapsing this to a simple kept/broken binary would force every
  ambiguous, partial, or late case into a category that misrepresents it. `FULFILLED_LATE` and
  `PARTIALLY_FULFILLED` exist because "kept" and "broken" alone would be dishonestly coarse for
  how commitments actually resolve in practice.
- **BROKEN, FULFILLED_ON_TIME, and FULFILLED_LATE are terminal; PARTIALLY_FULFILLED and
  UNVERIFIABLE are not.** The first three are considered-final pictures of what happened by the
  deadline and after. The last two describe a genuinely incomplete picture that later evidence
  could still change, so those stay open for a retry after a cooldown rather than closing the
  book prematurely.
- **The reward is paid for the check, not the verdict.** If keepers were only paid when a
  fulfillment check came back clean, nobody would be economically willing to attempt a
  genuinely hard-to-verify promise -- exactly the cases where an honest public record matters
  most. The reward is paid for performing the check and gathering real evidence, regardless of
  which of the five outcomes it turned out to be.
- **The contract never trusts a categorical claim at face value.** A verdict string that does not
  land exactly on one of the four real outcomes is treated as an unresolved attempt and
  downgraded to `UNVERIFIABLE` -- the same defensive-fallback discipline proven for MoodMarket's
  `mood_band` handling, applied here to a fulfillment classification instead of a sentiment one.
- **Retroactive entries are allowed.** Like MoodMarket's already-elapsed observation windows,
  logging a promise (and even a deadline) that already happened is the normal case, not a
  moral-hazard exception -- there is no payout claim tied to an entry's own outcome, so a logger
  gains nothing by picking a favorable already-known past.

## Evidence fetches: what they can and cannot find

- **Source D -- the original commitment, fetched directly from `source_reference`.** The
  authentication step: `log_promise` requires this to be a fetchable `http(s)` URL, and
  `check_promise` fetches it fresh every time and requires validators to confirm it actually
  supports the claimed commitment before grading fulfillment at all. Without this, the contract
  would grade fulfillment purely against the logger's own retyped `promise_text` -- a claim, not
  evidence, and one the logger fully controls. If this fetch fails or doesn't support the claim,
  the verdict is forced to `UNVERIFIABLE`, whatever sources A/B/C show.
- **Source A -- GitHub Search API (issues and pull requests).** Keyless for low-volume
  unauthenticated use, date-filtered via `created:` range qualifiers spanning `promised_at`
  through the check time. A real signal for code-shaped work, but only a signal at all for
  commitments that would plausibly show up as a GitHub issue or PR -- an organizational or
  general public commitment will legitimately return nothing here, which the reconciliation
  prompt is told explicitly rather than left to guess at.
- **Source B -- Google News RSS search feed.** Keyless, no API key or auth wall, and its search
  syntax supports absolute `after:`/`before:` date operators, so results are bounded to the same
  span. The primary signal for non-technical commitments, and independent of Source A both as a
  provider and as an audience. (This is the same source that replaced GDELT in MoodMarket after
  GDELT proved unreachable from the validator network in real StudioNet testing; PromiseTracker
  starts from that already-proven choice rather than repeating the earlier mistake.)
- **Source C -- Wikipedia search API.** Not date-bounded, since Wikipedia articles are living
  documents rather than dated posts. Used only to judge whether the entity is real and
  identifiable enough that these searches could plausibly find evidence about it -- never as a
  fulfillment signal itself.

## Architecture

- `contracts/PromiseTracker.py` -- the GenLayer Intelligent Contract. `log_promise` is a
  deterministic, payable write (no consensus round). `check_promise` is the single
  non-determinism round: four `gl.nondet.web.render` fetches (the source-reference
  authentication fetch plus GitHub, News, and Wikipedia) plus one
  `gl.eq_principle.prompt_comparative` reconciliation, exactly five non-deterministic operations.
- `src/` -- a Next.js app that reads and writes the deployed contract directly via `genlayer-js`.
  No backend, no database; every page is a direct contract read (`list_promises`, `get_promise`,
  `get_summary`) or a direct write (`log_promise`, `check_promise`).
- `tests/direct/` -- 35 direct-VM pytest tests (`gltest`) covering every validation gate, timing
  gate, retry/cooldown path, terminal-vs-open verdict handling, defensive downgrade, source
  authentication, and keeper-reward cap/edge cases.

### Contract methods

| Method | Kind | What it does |
| --- | --- | --- |
| `log_promise(entity_name, category, promise_text, source_reference, keywords, promised_at, deadline)` | payable write | Registers a commitment. `source_reference` must be a fetchable `http(s)` URL. Requires the exact `OPEN_FEE_WEI` (0.005 GEN). No consensus round. |
| `check_promise(promise_id)` | write | Permissionless once `deadline` has passed. Authenticates `source_reference` against the claim, then runs the three-source consensus round and settles the entry -- but a permanent verdict (`FULFILLED_ON_TIME`/`FULFILLED_LATE`/`BROKEN`) additionally requires independent corroboration from GitHub or News, or it downgrades to `UNVERIFIABLE` and stays retryable after a 30-minute cooldown, same as `PARTIALLY_FULFILLED`. Pays a best-effort `KEEPER_REWARD_WEI` (0.002 GEN) to the caller, capped at `MAX_KEEPER_REWARDS_PER_PROMISE` (2) payouts per promise. |
| `get_promise(id)` | view | Full record for one entry. |
| `list_promises(offset, limit)` | view | Paginated list of every entry. |
| `list_promises_by_logger(logger, offset, limit)` | view | Paginated list filtered by who logged it. |
| `get_summary()` | view | Aggregate counts and the current keeper-reward reserve balance. |

## Keeper-reward economics

Logging a promise costs a fixed 0.005 GEN. That fee is never withdrawable by anyone, including
the contract admin -- it exists solely to fund a 0.002 GEN reward paid to whoever calls
`check_promise`, regardless of the verdict, **capped at `MAX_KEEPER_REWARDS_PER_PROMISE` (2) paid
rewards per promise**. Since the open fee (0.005 GEN) is more than twice the reward (0.002 GEN),
every promise's own fee covers its own worst case in full and leaves a permanent surplus (0.001
GEN) in the shared pool -- so an entry stuck retrying after `UNVERIFIABLE`/`PARTIALLY_FULFILLED`
can draw at most two rewards from the pool before further rechecks stop paying, however many
times it's rechecked after that. `check_promise` still always runs and still always settles a
verdict once the cap is hit; only the payout stops, never the accountability record. If the
shared reserve is ever too low to cover a reward for some other reason, `check_promise` still
succeeds too -- the reward is explicitly best-effort and never blocks or reverts a check.

## Local development

```bash
npm install
cp .env.example .env   # set NEXT_PUBLIC_PROMISETRACKER_CONTRACT after deploying the contract
npm run dev
```

Deploy `contracts/PromiseTracker.py` to GenLayer StudioNet (or a local GenLayer node) using your
usual GenLayer deployment flow. The deployed contract used by this app is
`0x0068EBE2DCC5b462936b651558E42e0B2c2000Cb` (already set in `.env`); if you redeploy your own
instance, update `NEXT_PUBLIC_PROMISETRACKER_CONTRACT` in `.env` to your new address.

### Tests

```bash
pip install gltest pytest   # if not already installed
gltest test tests/direct/test_promisetracker.py
```

40 direct-VM tests cover: every `log_promise` validation gate (category, field lengths, deadline
ordering, the 730-day span cap, exact-fee payment, retroactive entries, source-reference URL
requirement), every `check_promise` timing gate (before deadline, already terminal, cooldown),
source authentication (forced `UNVERIFIABLE` when the source is unreachable or doesn't support
the claim), source corroboration (forced `UNVERIFIABLE` when a fabricated, authenticated-only
source cannot be independently corroborated by GitHub or News, in both the falsely-`BROKEN` and
falsely-`FULFILLED` directions, plus the defensive cross-check that ignores a validator's own
`corroborated=true` claim when its own summaries report nothing found), all three terminal
verdicts (`FULFILLED_ON_TIME`, `FULFILLED_LATE`, `BROKEN`) closing the entry when genuinely
corroborated, both non-terminal verdicts (`PARTIALLY_FULFILLED`, `UNVERIFIABLE`) leaving it open
and retryable without requiring corroboration, the defensive downgrade when a model returns an
invalid verdict string, permissionless checking by a non-logger address, keeper-reward payment
and reserve debiting, the per-promise reward cap (payouts stop after two, the check still settles
a verdict), and every view/listing method including pagination and logger filtering.

## Honest limitations

- **No first-hand access to private roadmaps, internal trackers, or non-public communications.**
  All four sources are public. A commitment fulfilled through channels that never surface
  publicly (an internal release, a private customer notification) will legitimately read as
  `UNVERIFIABLE` even if it genuinely happened.
- **Source authentication confirms the commitment's wording was made somewhere, not that the
  link stays valid forever, and not that the link is attributable to the entity.** If a logger's
  source URL later goes offline (link rot, site redesign, deleted post), a recheck after that
  point will read as unauthenticated and fall back to `UNVERIFIABLE`, even if the commitment was
  genuinely made and later fulfilled. There is no snapshot or archival fallback in this version.
  Attribution itself is handled separately, by the corroboration gate below, rather than by
  authentication.
- **A permanent verdict (`FULFILLED_ON_TIME`/`FULFILLED_LATE`/`BROKEN`) requires independent
  corroboration from GitHub or News, on top of authentication.** This closes the gap where a
  logger who controls both `promise_text` and `source_reference` could otherwise fabricate a
  matching page and have it authenticate cleanly. The trade-off: a genuinely fulfilled or broken
  commitment that never generates any GitHub or News trace at all (a purely private-channel
  commitment, or one in a domain neither source covers) will stay `UNVERIFIABLE` indefinitely
  rather than closing, even once source_reference is authenticated. This is intentional --
  see the corroboration section above -- but it does mean coverage still depends on the
  commitment leaving *some* trace outside the logger's own chosen page.
- **GitHub coverage is real only for public repos and public issue trackers.** A team that ships
  the promised work in a private repository, or without any GitHub trace at all, gets no credit
  from Source A -- Source B (news) is the only signal left for that case.
- **BROKEN is terminal in this version, which is a real trade-off, not an oversight.** A
  commitment validators confirm as cancelled is treated as a considered-final verdict rather than
  something to keep re-litigating indefinitely. This means a promise quietly delivered long after
  being marked `BROKEN` has no path back to `FULFILLED_LATE` here -- an intentional simplicity
  choice, documented rather than hidden, that a future version could revisit by making `BROKEN`
  retryable on a longer cooldown instead of fully terminal.
- **The 730-day cap is a judgment call, not a principled derivation.** It exists so a single
  entry cannot claim to track an open-ended, indefinitely-postponed commitment forever; the exact
  number is not derived from anything about the underlying APIs' own limits.
- **The keeper-reward cap of two per promise is a judgment call, not a principled derivation.**
  It was chosen so a single promise's own fee (2.5x the reward) always covers its capped draw
  (2x the reward) with a permanent surplus left over; a different fee-to-reward ratio would
  justify a different cap. The reserve remains a shared pool, not per-entry escrow -- a checker's
  reward is never contractually guaranteed, only economically likely given typical usage, and
  the cap bounds the downside rather than eliminating the pooling.
- **Wallet-extension write path is architecturally identical to a proven pattern elsewhere in
  this ecosystem, but is untested end-to-end against a live injected wallet in this repository.**
  The generated-browser-wallet path is the one exercised in development.

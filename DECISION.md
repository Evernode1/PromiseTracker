# PromiseTracker Decision Record

## The product

Anyone logs a promise: an entity name, a category, a description of what was promised in the
logger's own words, where it was originally promised, search keywords, and a deadline (which may
already be in the past). Once that deadline passes, anyone can permissionlessly trigger
`check_promise`, which fetches GitHub issue/PR activity, Google News coverage, and a Wikipedia
notability check spanning from when the promise was made through the moment of the check, and
asks GenLayer consensus to reconcile them into one of five verdicts: `FULFILLED_ON_TIME`,
`FULFILLED_LATE`, `PARTIALLY_FULFILLED`, `BROKEN`, or `UNVERIFIABLE`. A small fixed open fee funds
a keeper reward paid to whoever calls `check_promise`.

## Counterfactual: why not a self-reported roadmap tracker

Plenty of projects publish their own roadmap status pages, changelogs, or "promises kept"
retrospectives. Two structural problems follow regardless of how well-intentioned the publisher
is:

- **The publisher grading their own homework.** An entity describing its own delivery history has
  every reason to round partial work up to "done" and quietly omit what was dropped. This is not
  a claim about any specific entity's honesty -- it is a structural incentive that exists
  regardless of intent.
- **A private tracker disappears with the entity.** A self-hosted changelog can be edited,
  deleted, or simply taken down if the story it tells becomes inconvenient. There is no permanent,
  tamper-evident record independent of the party being tracked.

GenLayer removes both problems at once: independent validators each fetch real, public evidence
themselves inside consensus and must agree on the resulting classification before it is written
on-chain, permanently. No party -- not the entity, not whoever happened to call
`check_promise`, not PromiseTracker itself -- gets to assert the verdict; only the reconciled
evidence does, and once written it cannot be quietly edited away.

## Why the fulfillment judgment is irreducibly semantic

This is not "check if a GitHub issue with a matching title is closed." None of the three sources
is a structured fulfillment-status field:

1. **GitHub Search (issues/PRs)** -- real issue and pull-request titles, states, and discussion,
   free text, only a signal at all for commitments that would plausibly be code-shaped.
2. **Google News RSS** -- real news headlines and outlets, free text, reflecting only what
   professional media chose to report.
3. **Wikipedia search API** -- free text used only to confirm the entity is real and
   identifiable, not a fulfillment signal itself.

Deciding whether a merged pull request actually corresponds to the promised feature, whether a
news headline describes genuine delivery versus an announcement of future intent, whether
"launched in beta" counts as fulfilled or partial, and whether silence across all three sources
means "not yet reported" versus "quietly cancelled" all require reading language the way a person
would -- not matching a keyword or checking a boolean flag. That is exactly the class of question
`gl.eq_principle.prompt_comparative` exists for: validators must independently fetch the same
evidence and reconcile it into agreement at the category level, not at the level of
byte-identical search results, which live indexes will never produce twice.

## Why five verdicts, not a simple kept/broken binary

An earlier, simpler design considered just two outcomes: KEPT or BROKEN. This was deliberately
rejected. Collapsing "delivered exactly on time," "delivered two months late," "delivered a
reduced version of what was promised," and "genuinely cancelled" into two buckets would force a
late-but-real delivery into the same bucket as an outright broken promise, or the same bucket as
a perfectly on-time one -- either way, a meaningfully different fact gets flattened into a
misleading label. `FULFILLED_LATE` and `PARTIALLY_FULFILLED` exist specifically because the
real world resolves commitments in more than two shapes, and a permanent public record that
cannot represent "late but real" or "partial but real" would be less honest than no record at
all.

## Why UNVERIFIABLE is not the same bucket as BROKEN

A commitment nobody has written about yet, or one whose evidence is genuinely ambiguous, is a
different fact from one that was actively cancelled. Forcing every silent case into BROKEN would
punish entities for a lack of press coverage rather than for actually breaking their word --
exactly the kind of false-confidence failure MoodMarket's `INSUFFICIENT_EVIDENCE` was designed to
avoid for sentiment, applied here to fulfillment tracking instead.

## Why BROKEN is terminal, and the trade-off that creates

Once validators find clear evidence of cancellation, the entry closes. This mirrors MoodMarket's
`resolved` outcomes being final rather than perpetually re-litigated, and keeps the contract's
retry logic simple: exactly two non-terminal outcomes (`PARTIALLY_FULFILLED`, `UNVERIFIABLE`) stay
open, and exactly three terminal ones close the book. The honest cost of this choice is that a
promise marked `BROKEN` has no path back to `FULFILLED_LATE` if it is quietly delivered years
later -- a real limitation, documented in the README rather than hidden, and one a future version
could address by giving `BROKEN` a long-cooldown retry path instead of a fully terminal one.

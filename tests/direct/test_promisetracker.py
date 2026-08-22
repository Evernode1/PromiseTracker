import pytest

from conftest import warp_to

OPEN_FEE_WEI = 5 * 10**15
KEEPER_REWARD_WEI = 2 * 10**15

PROMISED_AT = "2099-01-01T00:00:00Z"
DEADLINE = "2099-06-01T00:00:00Z"
AFTER_DEADLINE = "2099-06-01T00:00:01Z"
BEFORE_DEADLINE = "2099-05-31T23:59:59Z"
AFTER_COOLDOWN = "2099-06-01T00:31:00Z"
JUST_BEFORE_COOLDOWN = "2099-06-01T00:29:59Z"

# A promise already made before the contract entry was ever logged -- exercising the
# deliberate design choice that PromiseTracker, like MoodMarket's retroactive windows, carries
# no payout claim tied to its own outcome, so logging an already-made commitment is the normal
# case rather than a moral-hazard exception.
PAST_PROMISED_AT = "2020-01-01T00:00:00Z"
PAST_DEADLINE = "2020-06-01T00:00:00Z"


def mock_verdict(
    direct_vm,
    resolution_status="FULFILLED_ON_TIME",
    reason="Clear evidence of on-time delivery.",
    source_authenticated=True,
    source_summary="original post confirms the commitment as described",
    source_status=200,
    source_body='{"title":"Roadmap update","body":"We will ship the v2 staking dashboard"}',
    corroborated=True,
    github_summary="merged PR closing the feature",
    news_summary="news coverage confirms shipment",
):
    direct_vm.clear_mocks()
    direct_vm.mock_web(
        r".*blog.*\.example.*",
        {"status": source_status, "body": source_body},
    )
    direct_vm.mock_web(
        r".*api\.github\.com.*",
        {"status": 200, "body": '{"items":[{"title":"Merge feature X","state":"closed"}]}'},
    )
    direct_vm.mock_web(
        r".*news\.google\.com.*",
        {"status": 200, "body": "<rss><channel><item><title>Feature X shipped</title><source>news.example</source></item></channel></rss>"},
    )
    direct_vm.mock_web(
        r".*wikipedia\.org.*",
        {"status": 200, "body": '{"query":{"search":[{"title":"Entity"}]}}'},
    )
    direct_vm.mock_llm(
        r".*checking whether a public commitment.*",
        f'{{"resolution_status":"{resolution_status}",'
        f'"source_authenticated":{"true" if source_authenticated else "false"},'
        f'"source_summary":"{source_summary}",'
        f'"corroborated":{"true" if corroborated else "false"},'
        f'"github_summary":"{github_summary}",'
        f'"news_summary":"{news_summary}",'
        f'"wiki_summary":"confirmed real entity",'
        f'"rationale":"{reason}"}}',
    )


def log_promise(
    contract,
    direct_vm,
    logger,
    entity_name="Aurora Labs",
    category="TECH_RELEASE",
    promise_text="Ship the v2 staking dashboard with live APY charts",
    source_reference="https://blog.aurora-labs.example/roadmap-2099-staking",
    keywords="Aurora Labs staking dashboard",
    promised_at=PROMISED_AT,
    deadline=DEADLINE,
    fee=OPEN_FEE_WEI,
):
    direct_vm.sender = logger
    direct_vm.value = fee
    pid = contract.log_promise(
        entity_name, category, promise_text, source_reference, keywords, promised_at, deadline
    )
    direct_vm.value = 0
    return pid


def check(contract, direct_vm, caller, promise_id, **verdict_kwargs):
    mock_verdict(direct_vm, **verdict_kwargs)
    direct_vm.sender = caller
    contract.check_promise(promise_id)


# --- log_promise: validation gates ---


def test_log_promise_rejects_unknown_category(contract, direct_vm, direct_alice):
    direct_vm.sender = direct_alice
    direct_vm.value = OPEN_FEE_WEI
    with pytest.raises(Exception):
        contract.log_promise(
            "Aurora Labs", "SPORTS", "Ship the dashboard feature described here",
            "https://blog.example.com/roadmap-2099", "Aurora staking dashboard", PROMISED_AT, DEADLINE,
        )


def test_log_promise_rejects_short_entity_name(contract, direct_vm, direct_alice):
    direct_vm.sender = direct_alice
    direct_vm.value = OPEN_FEE_WEI
    with pytest.raises(Exception):
        contract.log_promise(
            "A", "TECH_RELEASE", "Ship the dashboard feature described here",
            "https://blog.example.com/roadmap-2099", "Aurora staking dashboard", PROMISED_AT, DEADLINE,
        )


def test_log_promise_rejects_short_promise_text(contract, direct_vm, direct_alice):
    direct_vm.sender = direct_alice
    direct_vm.value = OPEN_FEE_WEI
    with pytest.raises(Exception):
        contract.log_promise(
            "Aurora Labs", "TECH_RELEASE", "Too short",
            "https://blog.example.com/roadmap-2099", "Aurora staking dashboard", PROMISED_AT, DEADLINE,
        )


def test_log_promise_rejects_short_keywords(contract, direct_vm, direct_alice):
    direct_vm.sender = direct_alice
    direct_vm.value = OPEN_FEE_WEI
    with pytest.raises(Exception):
        contract.log_promise(
            "Aurora Labs", "TECH_RELEASE", "Ship the dashboard feature described here",
            "https://blog.example.com/roadmap-2099", "hi", PROMISED_AT, DEADLINE,
        )


def test_log_promise_rejects_non_url_source_reference(contract, direct_vm, direct_alice):
    # source_reference must be a fetchable http(s) URL so validators can independently fetch
    # and authenticate the original commitment during check_promise -- a free-text description
    # like "official roadmap blog post" cannot be fetched at all.
    direct_vm.sender = direct_alice
    direct_vm.value = OPEN_FEE_WEI
    with pytest.raises(Exception):
        contract.log_promise(
            "Aurora Labs", "TECH_RELEASE", "Ship the dashboard feature described here",
            "Official roadmap blog post, January 2099", "Aurora staking dashboard",
            PROMISED_AT, DEADLINE,
        )


def test_log_promise_rejects_deadline_before_promised_at(contract, direct_vm, direct_alice):
    direct_vm.sender = direct_alice
    direct_vm.value = OPEN_FEE_WEI
    with pytest.raises(Exception):
        contract.log_promise(
            "Aurora Labs", "TECH_RELEASE", "Ship the dashboard feature described here",
            "https://blog.example.com/roadmap-2099", "Aurora staking dashboard", DEADLINE, PROMISED_AT,
        )


def test_log_promise_rejects_deadline_equal_promised_at(contract, direct_vm, direct_alice):
    direct_vm.sender = direct_alice
    direct_vm.value = OPEN_FEE_WEI
    with pytest.raises(Exception):
        contract.log_promise(
            "Aurora Labs", "TECH_RELEASE", "Ship the dashboard feature described here",
            "https://blog.example.com/roadmap-2099", "Aurora staking dashboard", PROMISED_AT, PROMISED_AT,
        )


def test_log_promise_rejects_span_over_730_days(contract, direct_vm, direct_alice):
    direct_vm.sender = direct_alice
    direct_vm.value = OPEN_FEE_WEI
    with pytest.raises(Exception):
        contract.log_promise(
            "Aurora Labs", "TECH_RELEASE", "Ship the dashboard feature described here",
            "https://blog.example.com/roadmap-2099", "Aurora staking dashboard",
            "2099-01-01T00:00:00Z", "2101-06-01T00:00:00Z",  # ~ 881 days
        )


def test_log_promise_accepts_span_at_730_day_boundary(contract, direct_vm, direct_alice):
    direct_vm.sender = direct_alice
    direct_vm.value = OPEN_FEE_WEI
    pid = contract.log_promise(
        "Aurora Labs", "TECH_RELEASE", "Ship the dashboard feature described here",
        "https://blog.example.com/roadmap-2099", "Aurora staking dashboard",
        "2099-01-01T00:00:00Z", "2100-12-31T00:00:00Z",  # exactly 729 days, under cap
    )
    assert pid == "PRM-1"


def test_log_promise_rejects_underpayment(contract, direct_vm, direct_alice):
    direct_vm.sender = direct_alice
    direct_vm.value = OPEN_FEE_WEI - 1
    with pytest.raises(Exception):
        contract.log_promise(
            "Aurora Labs", "TECH_RELEASE", "Ship the dashboard feature described here",
            "https://blog.example.com/roadmap-2099", "Aurora staking dashboard", PROMISED_AT, DEADLINE,
        )


def test_log_promise_rejects_overpayment(contract, direct_vm, direct_alice):
    direct_vm.sender = direct_alice
    direct_vm.value = OPEN_FEE_WEI + 1
    with pytest.raises(Exception):
        contract.log_promise(
            "Aurora Labs", "TECH_RELEASE", "Ship the dashboard feature described here",
            "https://blog.example.com/roadmap-2099", "Aurora staking dashboard", PROMISED_AT, DEADLINE,
        )


def test_log_promise_allows_a_commitment_already_made_in_the_past(contract, direct_vm, direct_alice):
    pid = log_promise(
        contract, direct_vm, direct_alice,
        promised_at=PAST_PROMISED_AT, deadline=PAST_DEADLINE,
    )
    promise = contract.get_promise(pid)
    assert promise["promised_at"] == PAST_PROMISED_AT
    assert promise["deadline"] == PAST_DEADLINE


# --- log_promise: success path and stored fields ---


def test_log_promise_stores_every_field_and_credits_reserve(contract, direct_vm, direct_alice):
    pid = log_promise(contract, direct_vm, direct_alice, category="tech_release")
    promise = contract.get_promise(pid)
    assert pid == "PRM-1"
    assert promise["logger"] == str(direct_alice)
    assert promise["entity_name"] == "Aurora Labs"
    assert promise["category"] == "TECH_RELEASE"
    assert promise["resolved"] is False
    assert promise["resolution_status"] == ""
    assert promise["check_attempts"] == 0
    assert contract.get_summary()["reserve_balance"] == str(OPEN_FEE_WEI)


def test_log_promise_sequence_increments_across_promises(contract, direct_vm, direct_alice, direct_bob):
    p1 = log_promise(contract, direct_vm, direct_alice, entity_name="Aurora Labs")
    p2 = log_promise(contract, direct_vm, direct_bob, entity_name="Second Entity Org")
    assert p1 == "PRM-1"
    assert p2 == "PRM-2"
    assert contract.get_summary()["promise_count"] == 2


# --- check_promise: timing gates ---


def test_check_promise_rejects_unknown_promise(contract, direct_vm, direct_alice):
    direct_vm.sender = direct_alice
    with pytest.raises(Exception):
        contract.check_promise("PRM-999")


def test_check_promise_rejects_before_deadline(contract, direct_vm, direct_alice):
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, BEFORE_DEADLINE)
    with pytest.raises(Exception):
        check(contract, direct_vm, direct_alice, pid)


def test_check_promise_allows_exactly_at_deadline(contract, direct_vm, direct_alice):
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, DEADLINE)
    check(contract, direct_vm, direct_alice, pid)
    assert contract.get_promise(pid)["resolved"] is True


def test_check_promise_is_permissionless(contract, direct_vm, direct_alice, direct_bob):
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_bob, pid)
    assert contract.get_promise(pid)["resolved"] is True


def test_check_promise_rejects_a_second_call_once_terminal(contract, direct_vm, direct_alice):
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_alice, pid, resolution_status="BROKEN")
    with pytest.raises(Exception):
        check(contract, direct_vm, direct_alice, pid)


# --- check_promise: terminal verdicts ---


@pytest.mark.parametrize("verdict", ["FULFILLED_ON_TIME", "FULFILLED_LATE", "BROKEN"])
def test_check_promise_terminal_verdicts_close_the_promise(contract, direct_vm, direct_alice, verdict):
    pid = log_promise(contract, direct_vm, direct_alice, entity_name=f"Entity for {verdict}")
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_alice, pid, resolution_status=verdict)
    promise = contract.get_promise(pid)
    assert promise["resolution_status"] == verdict
    assert promise["resolved"] is True
    assert promise["resolved_at"] == AFTER_DEADLINE
    assert promise["github_summary"] == "merged PR closing the feature"
    assert promise["news_summary"] == "news coverage confirms shipment"
    assert promise["wiki_summary"] == "confirmed real entity"


# --- check_promise: non-terminal verdicts and retry ---


@pytest.mark.parametrize("verdict", ["PARTIALLY_FULFILLED", "UNVERIFIABLE"])
def test_check_promise_non_terminal_verdicts_leave_promise_open(contract, direct_vm, direct_alice, verdict):
    pid = log_promise(contract, direct_vm, direct_alice, entity_name=f"Entity for {verdict}")
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_alice, pid, resolution_status=verdict)
    promise = contract.get_promise(pid)
    assert promise["resolution_status"] == verdict
    assert promise["resolved"] is False
    assert promise["resolved_at"] == ""


def test_check_promise_defensively_downgrades_invalid_verdict(contract, direct_vm, direct_alice):
    # The model returns a status string outside the five real outcomes. The contract must
    # never trust that claim at face value -- it downgrades to UNVERIFIABLE rather than
    # coercing an invalid label into a real one.
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_alice, pid, resolution_status="MOSTLY_DONE_PROBABLY")
    promise = contract.get_promise(pid)
    assert promise["resolution_status"] == "UNVERIFIABLE"
    assert promise["resolved"] is False


def test_check_promise_retry_blocked_before_cooldown_elapsed(contract, direct_vm, direct_alice):
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_alice, pid, resolution_status="UNVERIFIABLE")
    warp_to(direct_vm, JUST_BEFORE_COOLDOWN)
    with pytest.raises(Exception):
        check(contract, direct_vm, direct_alice, pid, resolution_status="UNVERIFIABLE")


def test_check_promise_retry_allowed_after_cooldown_elapsed(contract, direct_vm, direct_alice):
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_alice, pid, resolution_status="PARTIALLY_FULFILLED")
    warp_to(direct_vm, AFTER_COOLDOWN)
    check(contract, direct_vm, direct_alice, pid, resolution_status="FULFILLED_LATE")
    promise = contract.get_promise(pid)
    assert promise["resolved"] is True
    assert promise["resolution_status"] == "FULFILLED_LATE"
    assert promise["check_attempts"] == 2


# --- source authentication (Source D) ---


def test_check_promise_forces_unverifiable_when_source_unauthenticated(contract, direct_vm, direct_alice):
    # Even if the model claims a clean FULFILLED_ON_TIME, the contract must never grade
    # fulfillment against a premise it could not authenticate against the fetched
    # source_reference. This is the fix for validators permanently grading a logger-controlled
    # premise: authentication failure forces UNVERIFIABLE regardless of resolution_status.
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(
        contract, direct_vm, direct_alice, pid,
        resolution_status="FULFILLED_ON_TIME", source_authenticated=False,
        source_summary="fetched page does not mention this commitment",
    )
    promise = contract.get_promise(pid)
    assert promise["resolution_status"] == "UNVERIFIABLE"
    assert promise["source_authenticated"] is False
    assert promise["resolved"] is False


def test_check_promise_forces_unverifiable_when_source_unreachable(contract, direct_vm, direct_alice):
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(
        contract, direct_vm, direct_alice, pid,
        resolution_status="FULFILLED_ON_TIME", source_authenticated=False,
        source_status=404, source_body="not found",
        source_summary="source unreachable",
    )
    promise = contract.get_promise(pid)
    assert promise["resolution_status"] == "UNVERIFIABLE"
    assert promise["source_authenticated"] is False


def test_check_promise_stores_source_summary_when_authenticated(contract, direct_vm, direct_alice):
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_alice, pid, resolution_status="FULFILLED_ON_TIME")
    promise = contract.get_promise(pid)
    assert promise["source_authenticated"] is True
    assert promise["source_summary"] == "original post confirms the commitment as described"
    assert promise["resolution_status"] == "FULFILLED_ON_TIME"


# --- corroboration (fabricated-source adversarial cases) ---


def test_check_promise_forces_unverifiable_on_fabricated_broken_without_corroboration(
    contract, direct_vm, direct_alice
):
    # The exact attack this guards against: a logger points source_reference at a page they
    # control with wording that matches promise_text closely enough to pass authentication, but
    # no independent source (GitHub, News) has ever heard of this commitment. Authentication
    # alone must not be enough to permanently record a BROKEN verdict against the entity.
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(
        contract, direct_vm, direct_alice, pid,
        resolution_status="BROKEN",
        source_authenticated=True,
        source_summary="fabricated page wording matches the claimed commitment",
        corroborated=False,
        github_summary="nothing relevant found",
        news_summary="nothing relevant found",
    )
    promise = contract.get_promise(pid)
    assert promise["resolution_status"] == "UNVERIFIABLE"
    assert promise["source_authenticated"] is True
    assert promise["corroborated"] is False
    assert promise["resolved"] is False  # stays open, challengeable, retryable


def test_check_promise_forces_unverifiable_on_fabricated_fulfilled_without_corroboration(
    contract, direct_vm, direct_alice
):
    # Same attack in the other direction: a fabricated, authenticated-but-uncorroborated source
    # must not be able to falsely credit FULFILLED_ON_TIME either.
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(
        contract, direct_vm, direct_alice, pid,
        resolution_status="FULFILLED_ON_TIME",
        source_authenticated=True,
        corroborated=False,
        github_summary="nothing relevant found",
        news_summary="nothing relevant found",
    )
    promise = contract.get_promise(pid)
    assert promise["resolution_status"] == "UNVERIFIABLE"
    assert promise["resolved"] is False


def test_check_promise_ignores_corroborated_flag_when_summaries_show_nothing_found(
    contract, direct_vm, direct_alice
):
    # Defensive cross-check: even if a validator's own corroborated flag is (mistakenly or
    # maliciously) set true, the contract does not trust it at face value when both of that same
    # validator's own summaries literally report nothing relevant found -- the same
    # never-trust-a-bare-categorical-claim discipline already applied to resolution_status and
    # source_authenticated.
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(
        contract, direct_vm, direct_alice, pid,
        resolution_status="BROKEN",
        source_authenticated=True,
        corroborated=True,  # claims true despite its own evidence below
        github_summary="nothing relevant found",
        news_summary="nothing relevant found",
    )
    promise = contract.get_promise(pid)
    assert promise["resolution_status"] == "UNVERIFIABLE"
    assert promise["corroborated"] is False
    assert promise["resolved"] is False


def test_check_promise_finalizes_broken_when_genuinely_corroborated(contract, direct_vm, direct_alice):
    # Positive control: a real cancellation, corroborated by an independent source, must still be
    # able to close out as BROKEN -- corroboration raises the bar, it does not disable the verdict.
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(
        contract, direct_vm, direct_alice, pid,
        resolution_status="BROKEN",
        source_authenticated=True,
        corroborated=True,
        github_summary="issue closed as won't-fix, citing cancellation",
        news_summary="nothing relevant found",
    )
    promise = contract.get_promise(pid)
    assert promise["resolution_status"] == "BROKEN"
    assert promise["corroborated"] is True
    assert promise["resolved"] is True


def test_check_promise_partially_fulfilled_does_not_require_corroboration(contract, direct_vm, direct_alice):
    # PARTIALLY_FULFILLED is non-terminal (stays open for a future retry), so it is not gated by
    # corroboration the way the three permanent outcomes are.
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(
        contract, direct_vm, direct_alice, pid,
        resolution_status="PARTIALLY_FULFILLED",
        source_authenticated=True,
        corroborated=False,
        github_summary="nothing relevant found",
        news_summary="nothing relevant found",
    )
    promise = contract.get_promise(pid)
    assert promise["resolution_status"] == "PARTIALLY_FULFILLED"
    assert promise["resolved"] is False


# --- keeper reward economics ---


def test_check_promise_pays_keeper_reward_and_debits_reserve(contract, direct_vm, direct_alice, direct_bob):
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_bob, pid)
    assert contract.get_summary()["reserve_balance"] == str(OPEN_FEE_WEI - KEEPER_REWARD_WEI)
    assert contract.get_promise(pid)["keeper_rewards_paid"] == 1


def test_check_promise_stops_paying_reward_past_per_promise_cap(
    contract, direct_vm, direct_alice, direct_bob, direct_charlie
):
    # Fund the shared reserve generously with a second, unrelated promise so the cap -- not
    # reserve exhaustion -- is what stops payouts on the first promise's third recheck.
    pid = log_promise(contract, direct_vm, direct_alice)
    log_promise(contract, direct_vm, direct_bob, entity_name="Second Entity Org")
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_charlie, pid, resolution_status="UNVERIFIABLE")
    warp_to(direct_vm, AFTER_COOLDOWN)
    check(contract, direct_vm, direct_charlie, pid, resolution_status="PARTIALLY_FULFILLED")
    reserve_after_two = int(contract.get_summary()["reserve_balance"])
    assert contract.get_promise(pid)["keeper_rewards_paid"] == 2

    warp_to(direct_vm, "2099-06-01T01:01:00Z")
    check(contract, direct_vm, direct_charlie, pid, resolution_status="PARTIALLY_FULFILLED")
    promise = contract.get_promise(pid)
    # A third recheck of the same promise still settles a verdict, but the shared reserve is
    # not debited again for it -- the per-promise cap, not reserve exhaustion, stopped it.
    assert promise["check_attempts"] == 3
    assert promise["keeper_rewards_paid"] == 2
    assert contract.get_summary()["reserve_balance"] == str(reserve_after_two)


def test_check_promise_reward_paid_even_when_unverifiable(contract, direct_vm, direct_alice, direct_bob):
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_bob, pid, resolution_status="UNVERIFIABLE")
    assert contract.get_summary()["reserve_balance"] == str(OPEN_FEE_WEI - KEEPER_REWARD_WEI)


def test_check_promise_succeeds_without_reward_when_reserve_below_one_reward(
    contract, direct_vm, direct_alice
):
    # With the per-promise cap in place, a single promise's own fee (5x the reward) always
    # covers its own capped draw (2x the reward) with 1x the reward left as permanent surplus
    # -- so genuine reserve depletion below one reward payment only becomes reachable once a
    # promise has already exhausted its own cap. This still exercises the original defensive
    # guarantee: check_promise must never revert or block just because the reward can't be paid.
    pid = log_promise(contract, direct_vm, direct_alice)
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_alice, pid, resolution_status="UNVERIFIABLE")
    warp_to(direct_vm, AFTER_COOLDOWN)
    check(contract, direct_vm, direct_alice, pid, resolution_status="PARTIALLY_FULFILLED")
    before_third = int(contract.get_summary()["reserve_balance"])
    assert before_third < KEEPER_REWARD_WEI

    warp_to(direct_vm, "2099-06-01T01:01:00Z")
    check(contract, direct_vm, direct_alice, pid, resolution_status="FULFILLED_LATE")  # must not raise
    promise = contract.get_promise(pid)
    assert promise["resolved"] is True
    assert contract.get_summary()["reserve_balance"] == str(before_third)


# --- views: listing and summary ---


def test_get_promise_rejects_unknown_id(contract, direct_vm):
    with pytest.raises(Exception):
        contract.get_promise("PRM-1")


def test_list_promises_respects_offset_and_limit(contract, direct_vm, direct_alice):
    log_promise(contract, direct_vm, direct_alice, entity_name="Entity Number One")
    log_promise(contract, direct_vm, direct_alice, entity_name="Entity Number Two")
    log_promise(contract, direct_vm, direct_alice, entity_name="Entity Number Three")
    page = contract.list_promises(1, 1)
    assert len(page) == 1
    assert page[0]["id"] == "PRM-2"


def test_list_promises_by_logger_filters_correctly(contract, direct_vm, direct_alice, direct_bob):
    log_promise(contract, direct_vm, direct_alice, entity_name="Alice's First Entity")
    log_promise(contract, direct_vm, direct_bob, entity_name="Bob's Only Entity")
    log_promise(contract, direct_vm, direct_alice, entity_name="Alice's Second Entity")
    alice_promises = contract.list_promises_by_logger(direct_alice, 0, 10)
    assert len(alice_promises) == 2
    assert all(p["logger"] == str(direct_alice) for p in alice_promises)


def test_get_summary_counts_fulfilled_broken_and_open_separately(
    contract, direct_vm, direct_alice, direct_bob, direct_charlie
):
    p1 = log_promise(contract, direct_vm, direct_alice, entity_name="Fulfilled Entity Org")
    p2 = log_promise(contract, direct_vm, direct_bob, entity_name="Broken Entity Org")
    p3 = log_promise(contract, direct_vm, direct_charlie, entity_name="Open Entity Org")
    warp_to(direct_vm, AFTER_DEADLINE)
    check(contract, direct_vm, direct_alice, p1, resolution_status="FULFILLED_ON_TIME")
    check(contract, direct_vm, direct_bob, p2, resolution_status="BROKEN")
    check(contract, direct_vm, direct_charlie, p3, resolution_status="UNVERIFIABLE")
    summary = contract.get_summary()
    assert summary["promise_count"] == 3
    assert summary["fulfilled_count"] == 1
    assert summary["broken_count"] == 1
    assert summary["open_count"] == 1

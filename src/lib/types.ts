export type Category = "TECH_RELEASE" | "ORG_INITIATIVE" | "PUBLIC_STATEMENT";

export type ResolutionStatus =
  | ""
  | "FULFILLED_ON_TIME"
  | "FULFILLED_LATE"
  | "PARTIALLY_FULFILLED"
  | "BROKEN"
  | "UNVERIFIABLE";

export type Promise_ = {
  id: string;
  logger: string;
  entity_name: string;
  category: Category;
  promise_text: string;
  source_reference: string;
  keywords: string;
  promised_at: string;
  deadline: string;
  created_at: string;
  resolved: boolean;
  resolution_status: ResolutionStatus;
  rationale: string;
  github_summary: string;
  news_summary: string;
  wiki_summary: string;
  source_summary: string;
  source_authenticated: boolean;
  corroborated: boolean;
  last_check_at: string;
  check_attempts: number;
  keeper_rewards_paid: number;
  resolved_at: string;
};

export type Summary = {
  admin: string;
  promise_count: number | string;
  fulfilled_count: number | string;
  broken_count: number | string;
  open_count: number | string;
  reserve_balance: string;
  open_fee_wei: string;
  keeper_reward_wei: string;
};

export type TxStage =
  | "UNINITIALIZED"
  | "PENDING"
  | "PROPOSING"
  | "COMMITTING"
  | "REVEALING"
  | "ACCEPTED"
  | "UNDETERMINED"
  | "FINALIZED"
  | "CANCELED"
  | "APPEAL_REVEALING"
  | "APPEAL_COMMITTING"
  | "READY_TO_FINALIZE"
  | "VALIDATORS_TIMEOUT"
  | "LEADER_TIMEOUT";

export type StoredTransaction = {
  hash: `0x${string}` & { length?: 66 };
  label: string;
  createdAt: string;
  status: TxStage;
  functionName: string;
};

export const CATEGORY_LABEL: Record<Category, string> = {
  TECH_RELEASE: "Software / product release",
  ORG_INITIATIVE: "Organizational initiative",
  PUBLIC_STATEMENT: "General public commitment",
};

export const VERDICT_LABEL: Record<Exclude<ResolutionStatus, "">, string> = {
  FULFILLED_ON_TIME: "Fulfilled on time",
  FULFILLED_LATE: "Fulfilled late",
  PARTIALLY_FULFILLED: "Partially fulfilled",
  BROKEN: "Broken",
  UNVERIFIABLE: "Unverifiable",
};

export const TERMINAL_VERDICTS: ResolutionStatus[] = ["FULFILLED_ON_TIME", "FULFILLED_LATE", "BROKEN"];

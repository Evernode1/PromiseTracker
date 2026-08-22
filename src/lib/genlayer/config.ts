import { localnet, studionet, testnetAsimov, testnetBradbury } from "genlayer-js/chains";

export const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_PROMISETRACKER_CONTRACT as `0x${string}` | undefined;
export const GENLAYER_ENDPOINT = process.env.NEXT_PUBLIC_GENLAYER_ENDPOINT ?? "https://studio.genlayer.com/api";

export const CHAIN_NAME = (process.env.NEXT_PUBLIC_GENLAYER_CHAIN ?? "studionet") as
  | "studionet"
  | "localnet"
  | "testnetAsimov"
  | "testnetBradbury";

const CHAINS = { studionet, localnet, testnetAsimov, testnetBradbury } as const;

export const chain = CHAINS[CHAIN_NAME];

export const EXPLORER_BASE = "https://explorer-studio.genlayer.com";
export const explorerTxUrl = (hash: string) => `${EXPLORER_BASE}/tx/${hash}`;
export const explorerAddressUrl = (address: string) => `${EXPLORER_BASE}/address/${address}`;

export const REQUIRED_METHODS = [
  "log_promise",
  "check_promise",
  "get_summary",
  "get_promise",
  "list_promises",
  "list_promises_by_logger",
];

export const OPEN_FEE_WEI = 5_000_000_000_000_000n; // 0.005 GEN
export const KEEPER_REWARD_WEI = 2_000_000_000_000_000n; // 0.002 GEN

export const CATEGORIES = ["TECH_RELEASE", "ORG_INITIATIVE", "PUBLIC_STATEMENT"] as const;
export type Category = (typeof CATEGORIES)[number];

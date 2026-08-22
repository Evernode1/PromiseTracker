import { TransactionStatus } from "genlayer-js/types";
import type { CalldataEncodable, GenLayerClient, TransactionHash } from "genlayer-js/types";
import { CONTRACT_ADDRESS, REQUIRED_METHODS } from "./config";
import { createReadClient } from "./read-client";
import type { Promise_, Summary } from "../types";

type Client = GenLayerClient<typeof import("./config").chain>;

export async function verifyContractSchema() {
  if (!CONTRACT_ADDRESS) return { ok: false, missing: REQUIRED_METHODS, configured: false };
  const address = CONTRACT_ADDRESS;
  const client = createReadClient();
  const schema = await readMaybe<{ methods: Record<string, unknown> }>(() => client.getContractSchema(address));
  if (!schema) return { ok: false, missing: REQUIRED_METHODS, configured: true };
  const missing = REQUIRED_METHODS.filter((method) => !schema.methods[method]);
  return { ok: missing.length === 0, missing, configured: true };
}

export async function getSummary(): Promise<Summary> {
  if (!CONTRACT_ADDRESS) return emptySummary();
  const address = CONTRACT_ADDRESS;
  const client = createReadClient();
  return (await readMaybe<Summary>(() => client.readContract({ address, functionName: "get_summary", args: [] }))) ?? emptySummary();
}

export async function listPromises(): Promise<Promise_[]> {
  if (!CONTRACT_ADDRESS) return [];
  const address = CONTRACT_ADDRESS;
  const client = createReadClient();
  return (await readMaybe<Promise_[]>(() => client.readContract({
    address,
    functionName: "list_promises",
    args: [0n, 100n],
  }))) ?? [];
}

export async function listPromisesByLogger(account: `0x${string}`): Promise<Promise_[]> {
  if (!CONTRACT_ADDRESS) return [];
  const address = CONTRACT_ADDRESS;
  const client = createReadClient();
  return (await readMaybe<Promise_[]>(() => client.readContract({
    address,
    functionName: "list_promises_by_logger",
    args: [account, 0n, 100n],
  }))) ?? [];
}

export async function getPromise(id: string): Promise<Promise_ | undefined> {
  if (!CONTRACT_ADDRESS) return undefined;
  const address = CONTRACT_ADDRESS;
  const client = createReadClient();
  return readMaybe<Promise_>(() => client.readContract({ address, functionName: "get_promise", args: [id] }));
}

/** Find the promise created by a finalized log_promise write using the contract's authoritative
 * global sequence and direct reads, the same discovery strategy proven for MoodMarket's
 * open_market write. */
export async function findFinalizedPromise(
  countBefore: bigint,
  logger: `0x${string}`,
  entityName: string,
): Promise<Promise_> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const summary = await getSummary();
    const countAfter = BigInt(summary.promise_count);
    for (let sequence = countAfter; sequence > countBefore; sequence -= 1n) {
      const promise = await getPromise(`PRM-${sequence}`);
      if (promise && promise.logger.toLowerCase() === logger.toLowerCase() && promise.entity_name === entityName) {
        return promise;
      }
    }
    await new Promise((resolve) => window.setTimeout(resolve, 1500));
  }
  throw new Error("Promise logged and finalized, but its on-chain record was not found.");
}

export async function writeContract(
  client: Client,
  functionName: string,
  args: CalldataEncodable[],
  value: bigint,
) {
  if (!CONTRACT_ADDRESS) throw new Error("No deployed contract address is configured.");
  const hash = await client.writeContract({
    address: CONTRACT_ADDRESS,
    functionName,
    args,
    value,
    consensusMaxRotations: 3,
  });
  return hash as TransactionHash;
}

function emptySummary(): Summary {
  return {
    admin: "",
    promise_count: 0,
    fulfilled_count: 0,
    broken_count: 0,
    open_count: 0,
    reserve_balance: "0",
    open_fee_wei: "0",
    keeper_reward_wei: "0",
  };
}

async function readMaybe<T>(read: () => Promise<unknown>): Promise<T | undefined> {
  try {
    return (await read()) as T;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (
      message.includes("execution failed") ||
      message.includes("Missing or invalid parameters") ||
      message.includes("Rate limit exceeded") ||
      message.includes("QueuePool limit") ||
      message.includes("Unexpected token")
    ) {
      return undefined;
    }
    throw error;
  }
}

export async function waitAccepted(client: Client, hash: TransactionHash) {
  const receipt = await client.waitForTransactionReceipt({
    hash,
    status: TransactionStatus.FINALIZED,
    interval: 5000,
    retries: 90,
  });
  const finalized = await client.getTransaction({ hash });
  const result = finalized?.consensus_data?.leader_receipt?.[0]?.execution_result;
  if (result && result !== "SUCCESS") {
    throw new Error(`GenLayer contract execution failed (${result}). Transaction: ${hash}`);
  }
  return receipt;
}

export function shortenAddress(address?: string) {
  if (!address) return "No address";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function formatGen(value?: string | bigint | number) {
  const raw = BigInt(value || 0);
  const whole = raw / 1_000_000_000_000_000_000n;
  const fraction = (raw % 1_000_000_000_000_000_000n).toString().padStart(18, "0").slice(0, 3);
  return `${whole}.${fraction} GEN`;
}

export function displayTime(iso?: string) {
  if (!iso) return "Not yet";
  const normalized = iso.endsWith("Z") ? iso : iso.includes("+") ? iso : `${iso}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function verdictTone(status: string) {
  if (status === "FULFILLED_ON_TIME" || status === "FULFILLED_LATE") {
    return "text-[hsl(var(--good))] border-[hsl(var(--good)/0.5)] bg-[hsl(var(--good)/0.12)]";
  }
  if (status === "BROKEN") {
    return "text-[hsl(var(--bad))] border-[hsl(var(--bad)/0.5)] bg-[hsl(var(--bad)/0.12)]";
  }
  if (status === "UNVERIFIABLE") {
    return "text-[hsl(var(--warn))] border-[hsl(var(--warn)/0.5)] bg-[hsl(var(--warn)/0.12)]";
  }
  if (status === "PARTIALLY_FULFILLED") {
    return "text-[hsl(var(--accent))] border-[hsl(var(--accent)/0.5)] bg-[hsl(var(--accent)/0.12)]";
  }
  return "text-[hsl(var(--muted-foreground))] border-[hsl(var(--border))] bg-[hsl(var(--muted)/0.5)]";
}

export function categoryLabel(category: string) {
  return (
    {
      TECH_RELEASE: "Software / product",
      ORG_INITIATIVE: "Organizational",
      PUBLIC_STATEMENT: "Public statement",
    }[category] ?? category
  );
}

export function localInputToIsoUtc(localValue: string): string {
  if (!localValue) return "";
  const date = new Date(localValue);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function isoUtcToLocalInput(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

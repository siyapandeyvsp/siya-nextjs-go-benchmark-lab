import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function clampLimit(value: string | null): number {
  const parsed = Number(value ?? 100_000);
  if (!Number.isFinite(parsed)) return 100_000;
  return Math.min(500_000, Math.max(1_000, Math.floor(parsed)));
}

function countPrimes(limit: number): number {
  let count = 0;

  for (let candidate = 2; candidate <= limit; candidate++) {
    let isPrime = true;
    for (let divisor = 2; divisor * divisor <= candidate; divisor++) {
      if (candidate % divisor === 0) {
        isPrime = false;
        break;
      }
    }
    if (isPrime) count++;
  }

  return count;
}

export async function GET(request: NextRequest) {
  const limit = clampLimit(request.nextUrl.searchParams.get("limit"));
  const startedAt = performance.now();
  const primeCount = countPrimes(limit);
  const durationMs = performance.now() - startedAt;

  return NextResponse.json({
    implementation: "TypeScript",
    workload: "Count prime numbers up to the requested limit",
    limit,
    primeCount,
    serverDurationMs: Number(durationMs.toFixed(3)),
  });
}

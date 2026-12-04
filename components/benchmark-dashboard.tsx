"use client";

import { useMemo, useState } from "react";

type ApiResult = {
  implementation: string;
  workload: string;
  limit: number;
  primeCount: number;
  serverDurationMs: number;
};

type Measurement = {
  implementation: "TypeScript" | "Go";
  requests: number;
  elapsedMs: number;
  requestsPerSecond: number;
  averageLatencyMs: number;
  p95LatencyMs: number;
  averageServerMs: number;
  primeCount: number;
};

const endpoints = {
  TypeScript: "/api/benchmark/typescript",
  Go: "/api/benchmark/go",
} as const;

function percentile(values: number[], p: number) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
}

async function timedRequest(url: string): Promise<{ data: ApiResult; latencyMs: number }> {
  const started = performance.now();
  const response = await fetch(url, { cache: "no-store" });
  const latencyMs = performance.now() - started;

  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) for ${url}`);
  }

  return { data: (await response.json()) as ApiResult, latencyMs };
}

async function runMeasurement(
  implementation: "TypeScript" | "Go",
  limit: number,
  requests: number,
  concurrency: number,
): Promise<Measurement> {
  const url = `${endpoints[implementation]}?limit=${limit}`;
  const latencies: number[] = [];
  const serverTimes: number[] = [];
  let primeCount = 0;
  let nextIndex = 0;

  const started = performance.now();
  const workers = Array.from({ length: Math.min(concurrency, requests) }, async () => {
    while (true) {
      const index = nextIndex++;
      if (index >= requests) return;

      const result = await timedRequest(url);
      latencies[index] = result.latencyMs;
      serverTimes[index] = result.data.serverDurationMs;
      primeCount = result.data.primeCount;
    }
  });

  await Promise.all(workers);
  const elapsedMs = performance.now() - started;
  const totalLatency = latencies.reduce((sum, value) => sum + value, 0);
  const totalServer = serverTimes.reduce((sum, value) => sum + value, 0);

  return {
    implementation,
    requests,
    elapsedMs,
    requestsPerSecond: requests / (elapsedMs / 1000),
    averageLatencyMs: totalLatency / requests,
    p95LatencyMs: percentile(latencies, 0.95),
    averageServerMs: totalServer / requests,
    primeCount,
  };
}

function format(value: number, digits = 2) {
  return value.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export default function BenchmarkDashboard() {
  const [limit, setLimit] = useState(100000);
  const [requests, setRequests] = useState(20);
  const [concurrency, setConcurrency] = useState(5);
  const [results, setResults] = useState<Measurement[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  const winner = useMemo(() => {
    if (results.length !== 2) return null;
    const [ts, go] = results;
    if (!ts || !go) return null;
    if (Math.abs(ts.requestsPerSecond - go.requestsPerSecond) < 0.01) return "Tie";
    return ts.requestsPerSecond > go.requestsPerSecond ? "TypeScript" : "Go";
  }, [results]);

  async function run() {
    setRunning(true);
    setError("");
    setResults([]);

    try {
      // Alternate order across runs in a future iteration to reduce order bias.
      // This first version runs each implementation with identical parameters.
      const ts = await runMeasurement("TypeScript", limit, requests, concurrency);
      const go = await runMeasurement("Go", limit, requests, concurrency);
      setResults([ts, go]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Benchmark failed.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <main className="shell">
      <header className="hero">
        <div className="eyebrow"><span className="pulse" /> EXPERIMENTAL RUNTIME COMPARISON</div>
        <h1>One workload.<br /><span>Two runtimes.</span></h1>
        <p className="intro">
          Compare a TypeScript Route Handler and a native Go Route Handler inside the same
          Next.js application. Run the benchmark yourself; results are measured live.
        </p>
        <div className="tags"><span>Next.js 16.5</span><span>TypeScript</span><span>Go 1.24+</span><span>Turbopack</span></div>
      </header>

      <section className="config panel">
        <div className="section-heading">
          <div><div className="kicker">01 / CONFIGURE</div><h2>Benchmark settings</h2></div>
          <span className="live-label">LIVE TEST</span>
        </div>
        <div className="controls">
          <label>Prime limit <strong>{limit.toLocaleString()}</strong>
            <input type="range" min="10000" max="300000" step="10000" value={limit}
              onChange={(e) => setLimit(Number(e.target.value))} />
          </label>
          <label>Requests <strong>{requests}</strong>
            <input type="range" min="5" max="100" step="5" value={requests}
              onChange={(e) => setRequests(Number(e.target.value))} />
          </label>
          <label>Concurrency <strong>{concurrency}</strong>
            <input type="range" min="1" max="20" step="1" value={concurrency}
              onChange={(e) => setConcurrency(Number(e.target.value))} />
          </label>
        </div>
        <button className="run-button" onClick={run} disabled={running}>
          {running ? <><span className="spinner" /> Running benchmark…</> : "Run TypeScript vs Go →"}
        </button>
        {error && <p className="error">{error}</p>}
        <p className="hint">Each implementation receives the same prime-counting workload and request settings. Tests run sequentially to avoid intentionally competing with each other.</p>
      </section>

      <section className="comparison">
        <div className="section-heading">
          <div><div className="kicker">02 / IMPLEMENTATIONS</div><h2>Same task, different runtime</h2></div>
        </div>
        <div className="runtime-grid">
          <article className="runtime-card ts-card">
            <div className="runtime-top"><span className="runtime-icon">TS</span><span className="runtime-type">ROUTE HANDLER</span></div>
            <h3>TypeScript</h3><code>app/api/benchmark/typescript/route.ts</code>
            <p>Runs the prime-counting function in the Next.js JavaScript runtime.</p>
          </article>
          <article className="runtime-card go-card">
            <div className="runtime-top"><span className="runtime-icon">Go</span><span className="runtime-type">NATIVE ROUTE</span></div>
            <h3>Go</h3><code>app/api/benchmark/go/route.go</code>
            <p>Uses Go&apos;s standard library and the same prime-counting algorithm.</p>
          </article>
        </div>
      </section>

      <section className="results panel">
        <div className="section-heading">
          <div><div className="kicker">03 / MEASUREMENTS</div><h2>Live results</h2></div>
          {winner && <span className="winner">{winner === "Tie" ? "Near tie" : `${winner} leads in throughput`}</span>}
        </div>
        {results.length !== 2 ? (
          <div className="empty-state"><div className="empty-mark">↗</div><h3>Your results will appear here</h3><p>Run the benchmark to measure both endpoints on this deployment.</p></div>
        ) : (
          <>
            <div className="metric-grid">
              {results.map((result) => (
                <article className={`metric-card ${result.implementation === "Go" ? "metric-go" : "metric-ts"}`} key={result.implementation}>
                  <span>{result.implementation}</span>
                  <strong>{format(result.requestsPerSecond, 1)}</strong>
                  <small>requests / second</small>
                </article>
              ))}
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Metric</th><th>TypeScript</th><th>Go</th></tr></thead>
                <tbody>
                  <tr><td>Average client latency</td><td>{format(results[0].averageLatencyMs)} ms</td><td>{format(results[1].averageLatencyMs)} ms</td></tr>
                  <tr><td>p95 client latency</td><td>{format(results[0].p95LatencyMs)} ms</td><td>{format(results[1].p95LatencyMs)} ms</td></tr>
                  <tr><td>Average server execution</td><td>{format(results[0].averageServerMs)} ms</td><td>{format(results[1].averageServerMs)} ms</td></tr>
                  <tr><td>Total test duration</td><td>{format(results[0].elapsedMs)} ms</td><td>{format(results[1].elapsedMs)} ms</td></tr>
                  <tr><td>Prime count (correctness)</td><td>{results[0].primeCount.toLocaleString()}</td><td>{results[1].primeCount.toLocaleString()}</td></tr>
                </tbody>
              </table>
            </div>
            {results[0].primeCount !== results[1].primeCount && <p className="error">Correctness check failed: the implementations returned different prime counts.</p>}
            <p className="hint">Throughput is calculated as completed requests divided by total wall-clock test time. Client latency includes network and framework overhead. Run multiple trials for more reliable conclusions.</p>
          </>
        )}
      </section>

      <footer>
        <p>Built to explore native language support in Next.js.</p>
        <p>Experimental feature · Not a universal language benchmark</p>
      </footer>
    </main>
  );
}

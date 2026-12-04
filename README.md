# Next.js Go Benchmark Lab

A small, reproducible experiment comparing equivalent CPU-bound API handlers written in TypeScript and Go inside one Next.js App Router project.

> **Status:** Experimental learning project. Do not treat a single run as a universal language benchmark.

## What it compares

Both endpoints count prime numbers up to the same configurable limit:

- TypeScript: `app/api/benchmark/typescript/route.ts`
- Go: `app/api/benchmark/go/route.go`

The dashboard measures requests per second, average client-observed latency, p95 client-observed latency, average server-reported execution time, and whether both implementations return the same prime count.

## Requirements

- Node.js version supported by Next.js 16.5
- Go 1.24 or newer
- npm
- A build environment that supports experimental Next.js Go Route Handlers

Go Route Handlers are experimental. This project uses `experimental.goRoutes` and Turbopack.

## Run locally

```bash
npm install
go version
npm run dev
```

Open http://localhost:3000.

Try the endpoints directly:

```bash
curl "http://localhost:3000/api/benchmark/typescript?limit=100000"
curl "http://localhost:3000/api/benchmark/go?limit=100000"
```

## Production build

```bash
npm run build
npm run start
```

The build environment needs Go installed so Next.js can compile the Go route handlers. Review current Next.js documentation and hosting support before deploying. A conventional static export is not suitable for this project.

## Benchmark methodology

For each implementation, the browser sends the same number of requests with the same prime limit and concurrency setting. The dashboard runs TypeScript and then Go sequentially rather than making them compete for CPU simultaneously.

Important caveats:

1. Run several trials and compare medians; one run is noisy.
2. Use the same machine, region, CPU allocation and deployment configuration.
3. Do not compare different hosting providers as if only the language changed.
4. Client latency includes network and framework overhead; server execution time measures only the prime-counting function.
5. This workload is CPU-bound and does not represent database-heavy or I/O-heavy traffic.
6. The load generator runs in the visitor's browser, so browser and network conditions affect observed throughput.
7. The benchmark is intentionally modest. Increase workload carefully and avoid high concurrency against shared/public deployments.

## API response shape

Both endpoints return the same JSON structure:

```json
{
  "implementation": "Go",
  "workload": "Count prime numbers up to the requested limit",
  "limit": 100000,
  "primeCount": 9592,
  "serverDurationMs": 12.345
}
```

The duration above is an example, not a measured result.

## Project structure

```text
app/
  api/benchmark/
    go/route.go
    typescript/route.ts
  globals.css
  layout.tsx
  page.tsx
components/
  benchmark-dashboard.tsx
next.config.ts
```

## Why this project exists

The goal is not to declare Go universally faster than TypeScript. It is to make runtime trade-offs visible, reproducible and understandable.

## References

- https://nextjs.org/docs
- https://github.com/vercel/next.js/releases
- https://go.dev/doc/

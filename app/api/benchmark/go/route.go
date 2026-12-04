package route

import (
	"encoding/json"
	"net/http"
	"strconv"
	"time"
)

type benchmarkResponse struct {
	Implementation   string  `json:"implementation"`
	Workload         string  `json:"workload"`
	Limit            int     `json:"limit"`
	PrimeCount       int     `json:"primeCount"`
	ServerDurationMs float64 `json:"serverDurationMs"`
}

func clampLimit(raw string) int {
	value, err := strconv.Atoi(raw)
	if err != nil {
		return 100000
	}
	if value < 1000 {
		return 1000
	}
	if value > 500000 {
		return 500000
	}
	return value
}

func countPrimes(limit int) int {
	count := 0

	for candidate := 2; candidate <= limit; candidate++ {
		isPrime := true
		for divisor := 2; divisor*divisor <= candidate; divisor++ {
			if candidate%divisor == 0 {
				isPrime = false
				break
			}
		}
		if isPrime {
			count++
		}
	}

	return count
}

// GET handles GET /api/benchmark/go.
func GET(w http.ResponseWriter, r *http.Request) {
	limit := clampLimit(r.URL.Query().Get("limit"))
	startedAt := time.Now()
	primeCount := countPrimes(limit)
	durationMs := float64(time.Since(startedAt).Nanoseconds()) / 1_000_000

	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")

	response := benchmarkResponse{
		Implementation:   "Go",
		Workload:         "Count prime numbers up to the requested limit",
		Limit:            limit,
		PrimeCount:       primeCount,
		ServerDurationMs: durationMs,
	}

	if err := json.NewEncoder(w).Encode(response); err != nil {
		http.Error(w, "could not encode benchmark response", http.StatusInternalServerError)
		return
	}
}

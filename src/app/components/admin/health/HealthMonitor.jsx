"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, RefreshCw, XCircle } from "lucide-react";

/**
 * Admin view of /api/health?checks. Same endpoint a monitor polls; signed in
 * as an admin it returns each check's error and detail, and a fresh round
 * rather than the shared one (lib/health.js).
 */

const LABELS = {
  redis: { name: "Redis", what: "Settings, menus, store config, rate limits" },
  elasticsearch: { name: "Elasticsearch", what: "Search, listings, product pages" },
  backend: { name: "Backend API", what: "Accounts, orders, checkout, blogs" },
};

const DETAIL_LABELS = { host: "Host", index: "Index", documents: "Documents" };

const formatUptime = (seconds) => {
  if (typeof seconds !== "number") return "—";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}m ${seconds % 60}s`;
};

const formatDetail = (value) =>
  typeof value === "number" ? value.toLocaleString() : String(value);

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-white/10 dark:bg-zinc-900">
      <div className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</div>
      <div className="mt-1 truncate font-mono text-sm text-zinc-900 dark:text-white">{value}</div>
    </div>
  );
}

function CheckCard({ id, check }) {
  const label = LABELS[id] ?? { name: id, what: "" };
  const ok = check?.ok;
  return (
    <div
      className={`rounded-xl border p-4 ${
        ok
          ? "border-zinc-200 bg-white dark:border-white/10 dark:bg-zinc-900"
          : "border-red-200 bg-red-50 dark:border-red-500/20 dark:bg-red-500/10"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          {ok ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          ) : (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
          )}
          <div>
            <div className="font-semibold text-zinc-900 dark:text-white">{label.name}</div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">{label.what}</div>
          </div>
        </div>
        <div className="shrink-0 whitespace-nowrap text-right">
          <div className={`text-sm font-semibold ${ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>
            {ok ? "OK" : "Failing"}
          </div>
          <div className="font-mono text-xs text-zinc-500 dark:text-zinc-400">{check?.ms ?? "—"} ms</div>
        </div>
      </div>

      {check?.error && (
        <p className="mt-3 break-words rounded-lg bg-white/70 p-2 font-mono text-xs text-red-700 dark:bg-black/20 dark:text-red-300">
          {check.error}
        </p>
      )}

      {check?.detail && Object.keys(check.detail).length > 0 && (
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          {Object.entries(check.detail).map(([key, value]) => (
            <React.Fragment key={key}>
              <dt className="text-zinc-500 dark:text-zinc-400">{DETAIL_LABELS[key] ?? key}</dt>
              <dd className="truncate font-mono text-zinc-800 dark:text-zinc-200" title={formatDetail(value)}>{formatDetail(value)}</dd>
            </React.Fragment>
          ))}
        </dl>
      )}
    </div>
  );
}

export default function HealthMonitor() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const run = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // 503 is a valid answer here (a check failed), so read the body either way.
      const response = await fetch("/api/health?checks", { cache: "no-store" });
      const body = await response.json().catch(() => null);
      if (!body?.checks) throw new Error(`The health endpoint answered HTTP ${response.status}.`);
      setData(body);
    } catch (err) {
      setError(err?.message || "Couldn't reach the health endpoint.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    run();
  }, [run]);

  const healthy = data?.status === "ok";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">Health</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Live checks of the services this storefront depends on. Monitors can poll{" "}
            <code className="font-mono">/api/health</code> (no checks) or{" "}
            <code className="font-mono">/api/health?checks</code>, which answers 503 when a check fails.
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href="/api/health?checks"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/5"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            JSON
          </a>
          <button
            type="button"
            onClick={run}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            {loading ? "Checking…" : "Run checks"}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      )}

      {data && (
        <>
          <div
            role="status"
            className={`flex items-center gap-2 rounded-xl border p-3 text-sm font-medium ${
              healthy
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
                : "border-red-200 bg-red-50 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
            }`}
          >
            {healthy ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {healthy
              ? "All systems operational."
              : `Degraded: ${Object.entries(data.checks)
                  .filter(([, c]) => !c.ok)
                  .map(([id]) => LABELS[id]?.name ?? id)
                  .join(", ")} failing.`}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Store" value={data.store ?? "—"} />
            <Stat label="Commit" value={data.commit ?? "—"} />
            <Stat label="Instance uptime" value={formatUptime(data.uptimeSeconds)} />
            <Stat label="Checked" value={data.time ? new Date(data.time).toLocaleTimeString() : "—"} />
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {Object.entries(data.checks).map(([id, check]) => (
              <CheckCard key={id} id={id} check={check} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

'use client';

import React, { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import {
  ACTIVE_JOB_STATUSES,
  CliStatusResponse,
  deriveCliStatusInfo,
  StudioJob,
  WorkerStatusResponse,
} from './studio.types';

const DRAWER_OPEN_STORAGE_KEY = 'loopcut_agent_drawer_open';

export const AgentStatusDrawer: FC = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [expanded, setExpanded] = useState(false);
  const [drawerHydrated, setDrawerHydrated] = useState(false);
  const [logsExpanded, setLogsExpanded] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const logBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DRAWER_OPEN_STORAGE_KEY);
      if (saved === 'true') setExpanded(true);
      else if (saved === 'false') setExpanded(false);
    } catch {
      // ignore storage errors
    } finally {
      setDrawerHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!drawerHydrated) return;
    try {
      window.localStorage.setItem(DRAWER_OPEN_STORAGE_KEY, String(expanded));
    } catch {
      // ignore storage errors
    }
  }, [expanded, drawerHydrated]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 3000);
    return () => clearInterval(id);
  }, []);

  const fetchOptionalJson = useCallback(
    async <T,>(path: string): Promise<T | undefined> => {
      try {
        const res = await fetch(path);
        if (!res.ok) return undefined;
        return (await res.json()) as T;
      } catch {
        return undefined;
      }
    },
    [fetch]
  );

  // Primary CLI status endpoint
  const { data: cliStatus } = useSWR<CliStatusResponse | undefined>(
    '/studio/cli/status',
    fetchOptionalJson,
    {
      refreshInterval: (latest) => {
        const st = String(latest?.agentState || latest?.state || latest?.status || '').toLowerCase();
        if (st && st !== 'idle' && st !== 'offline') return 3000;
        return latest?.online || latest?.connected ? 4500 : 8000;
      },
      revalidateOnFocus: true,
      shouldRetryOnError: false,
    }
  );

  // Fallback worker status
  const { data: workerStatus } = useSWR<WorkerStatusResponse | undefined>(
    '/studio/worker/status',
    fetchOptionalJson,
    {
      refreshInterval: 5000,
      revalidateOnFocus: true,
      shouldRetryOnError: false,
    }
  );

  // Active jobs for task & fallback logs
  const { data: jobs = [], mutate: mutateJobs } = useSWR<StudioJob[]>(
    '/studio/jobs',
    async (path: string) => {
      const json = await fetchOptionalJson<StudioJob[] | { jobs?: StudioJob[] }>(path);
      if (Array.isArray(json)) return json;
      if (Array.isArray(json?.jobs)) return json.jobs;
      return [];
    },
    {
      refreshInterval: 4000,
      revalidateOnFocus: false,
      shouldRetryOnError: false,
      fallbackData: [],
    }
  );

  const pausedJob = useMemo(
    () =>
      jobs.find((j) => (j.status || '').toLowerCase() === 'paused') || null,
    [jobs]
  );

  const activeJob = useMemo(
    () =>
      jobs.find((j) => ACTIVE_JOB_STATUSES.has((j.status || '').toLowerCase())) ||
      pausedJob ||
      jobs[0] ||
      null,
    [jobs, pausedJob]
  );

  const handleResumePausedJob = useCallback(async () => {
    if (!pausedJob) return;
    setResuming(true);
    try {
      const res = await fetch(
        `/studio/jobs/${encodeURIComponent(String(pausedJob.id))}/resume`,
        { method: 'POST' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.message || data?.detail || `Resume failed (${res.status})`
        );
      }
      await mutateJobs();
      toaster.show('Job resumed and queued for worker.', 'success');
    } catch (err: any) {
      toaster.show(err?.message || 'Failed to resume job.', 'warning');
    } finally {
      setResuming(false);
    }
  }, [pausedJob, fetch, mutateJobs, toaster]);

  const info = useMemo(
    () => deriveCliStatusInfo(cliStatus, workerStatus, activeJob, nowMs),
    [cliStatus, workerStatus, activeJob, nowMs]
  );

  useEffect(() => {
    if (expanded && logsExpanded && logBoxRef.current) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
    }
  }, [expanded, logsExpanded, info.logs.length]);

  const isPaused = Boolean(pausedJob && !info.working);

  if (dismissed) {
    return (
      <div className="fixed right-4 bottom-6 z-50">
        <button
          type="button"
          onClick={() => setDismissed(false)}
          title="Show Video Studio Agent Status"
          className="h-[36px] w-[36px] rounded-full bg-newTableHeader/95 backdrop-blur-md border border-newTableBorder shadow-xl flex items-center justify-center hover:bg-boxHover transition-colors cursor-pointer"
        >
          <span
            className={clsx(
              'w-[9px] h-[9px] rounded-full',
              info.working
                ? 'bg-amber-400 animate-pulse'
                : isPaused
                ? 'bg-amber-400'
                : info.online
                ? 'bg-emerald-400'
                : 'bg-red-400'
            )}
          />
        </button>
      </div>
    );
  }

  const dotClass = info.working
    ? 'bg-amber-400 animate-pulse'
    : isPaused
    ? 'bg-amber-400'
    : info.online
    ? 'bg-emerald-400'
    : 'bg-red-400';

  const statusBadgeClass =
    info.working || isPaused
      ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
      : info.online
      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
      : 'bg-red-500/15 border-red-500/35 text-red-300';

  return (
    <div className="fixed right-4 bottom-6 z-50">
      {!expanded ? (
        /* COLLAPSED FLOATING PILL */
        <div className="h-[40px] pl-[12px] pr-[8px] rounded-full bg-newTableHeader/95 backdrop-blur-md border border-newTableBorder shadow-2xl flex items-center gap-[10px]">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="flex items-center gap-[8px] text-left cursor-pointer min-w-0"
          >
            <span className={clsx('w-[8px] h-[8px] rounded-full shrink-0', dotClass)} />
            <span className="text-[12px] font-[600] text-newTextColor whitespace-nowrap">
              {isPaused ? 'Paused (Credits/Quota)' : info.agentState}
            </span>
            {info.working && (
              <span className="text-[11px] font-mono text-amber-300 whitespace-nowrap">
                {info.progress}%
              </span>
            )}
          </button>

          {isPaused && (
            <button
              type="button"
              disabled={resuming}
              onClick={handleResumePausedJob}
              className="h-[24px] px-[8px] rounded-full bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-[700] cursor-pointer disabled:opacity-50 shrink-0"
            >
              {resuming ? '...' : 'Resume'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Expand Agent Status"
            className="h-[26px] w-[26px] rounded-full bg-newBgColorInner border border-newTableBorder text-textItemBlur hover:text-newTextColor hover:bg-boxHover flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="18 15 12 9 6 15" />
            </svg>
          </button>
        </div>
      ) : (
        /* EXPANDED FLOATING CARD (~340px wide) */
        <div className="w-[340px] max-w-[calc(100vw-2rem)] rounded-[14px] bg-newTableHeader/95 backdrop-blur-md border border-newTableBorder shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-[14px] py-[11px] border-b border-newTableBorder flex items-center justify-between gap-[8px]">
            <div className="flex items-center gap-[8px] min-w-0">
              <span className={clsx('w-[8px] h-[8px] rounded-full shrink-0', dotClass)} />
              <span className="text-[12px] font-[700] text-newTextColor truncate">
                Studio Agent
              </span>
              <span
                className={clsx(
                  'inline-flex items-center px-[7px] py-[1px] rounded-full text-[10px] font-[600] border shrink-0',
                  statusBadgeClass
                )}
              >
                {isPaused ? 'Paused (Credits/Quota)' : info.agentState}
              </span>
            </div>

            <div className="flex items-center gap-[4px] shrink-0">
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Collapse Agent Status"
                title="Collapse"
                className="h-[24px] w-[24px] rounded-[6px] text-textItemBlur hover:text-newTextColor hover:bg-boxHover flex items-center justify-center cursor-pointer"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setDismissed(true)}
                aria-label="Minimize Agent Status"
                title="Minimize to dot"
                className="h-[24px] w-[24px] rounded-[6px] text-textItemBlur hover:text-newTextColor hover:bg-boxHover flex items-center justify-center cursor-pointer text-[14px]"
              >
                ×
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-[14px] flex flex-col gap-[12px]">
            {/* Current Task + Slim Progress Bar */}
            <div className="flex flex-col gap-[6px]">
              <div className="flex items-center justify-between gap-[8px]">
                <span
                  className="text-[12px] font-[500] text-newTextColor truncate"
                  title={info.task || 'Waiting for next task'}
                >
                  {info.task || (info.online ? 'Ready for topics or automation' : 'CLI worker disconnected')}
                </span>
                {info.working && (
                  <span className="text-[11px] font-mono text-amber-300 shrink-0">
                    {info.progress}%
                  </span>
                )}
              </div>

              <div className="h-[4px] w-full rounded-full bg-newBgColor overflow-hidden">
                <div
                  style={{
                    width: `${
                      info.working || isPaused
                        ? info.progress
                        : info.online
                        ? 100
                        : 0
                    }%`,
                  }}
                  className={clsx(
                    'h-full rounded-full transition-all duration-500',
                    info.working || isPaused
                      ? 'bg-amber-400'
                      : info.online
                      ? 'bg-emerald-500/60'
                      : 'bg-red-500/50'
                  )}
                />
              </div>
            </div>

            {/* Paused Job Checkpoint Callout */}
            {isPaused && pausedJob && (
              <div className="rounded-[8px] bg-amber-500/10 border border-amber-500/30 p-[10px] flex flex-col gap-[6px]">
                <div className="flex items-center justify-between gap-[6px]">
                  <span className="text-[10.5px] font-[600] text-amber-300">
                    Paused (Credits/Quota)
                  </span>
                  {pausedJob.resumeStage && (
                    <span className="text-[10px] font-mono text-amber-200/90">
                      {pausedJob.resumeStage}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-amber-200/85 leading-[1.4]">
                  {pausedJob.pausedReason ||
                    'Switch agy account and click Resume to continue from checkpoint.'}
                </p>
                <button
                  type="button"
                  disabled={resuming}
                  onClick={handleResumePausedJob}
                  className="h-[28px] w-full rounded-[6px] bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-[700] cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {resuming ? 'Resuming...' : 'Resume Job'}
                </button>
              </div>
            )}

            {/* Model, Effort & CLI Connection Badges */}
            <div className="flex flex-wrap items-center gap-[6px]">
              <span className="inline-flex items-center gap-[5px] px-[8px] py-[2px] rounded-[6px] bg-newBgColorInner border border-newTableBorder text-[10px] font-mono text-newTextColor">
                <span className="text-textItemBlur">Model:</span>
                <span>{info.model}</span>
              </span>
              <span className="inline-flex items-center gap-[5px] px-[8px] py-[2px] rounded-[6px] bg-newBgColorInner border border-newTableBorder text-[10px] font-mono text-newTextColor capitalize">
                <span className="text-textItemBlur">Effort:</span>
                <span>{info.effort}</span>
              </span>
              <span
                className={clsx(
                  'inline-flex items-center px-[8px] py-[2px] rounded-[6px] border text-[10px] font-[600]',
                  info.online
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-red-500/10 border-red-500/30 text-red-300'
                )}
              >
                {info.online ? 'CLI Connected' : 'CLI Offline'}
              </span>
            </div>

            {/* Expandable Live Worker Logs */}
            <div className="flex flex-col gap-[6px]">
              <button
                type="button"
                onClick={() => setLogsExpanded((prev) => !prev)}
                className="flex items-center justify-between text-[11px] font-[600] text-textItemBlur hover:text-newTextColor cursor-pointer"
              >
                <span>Live Worker Logs ({info.logs.length})</span>
                <span>{logsExpanded ? 'Hide' : 'Show'}</span>
              </button>

              {logsExpanded && (
                <div
                  ref={logBoxRef}
                  className="rounded-[8px] bg-newBgColor border border-newTableBorder p-[9px] max-h-[140px] overflow-y-auto font-mono text-[10.5px] leading-[1.5] text-textItemBlur"
                >
                  {info.logs.length === 0 ? (
                    <span>No live log lines yet...</span>
                  ) : (
                    info.logs.slice(-40).map((line, i) => (
                      <div key={i} className="whitespace-pre-wrap break-words">
                        {line}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Quick Link to Settings */}
            <div className="pt-[2px] flex items-center justify-between gap-[8px]">
              <Link
                href="/studio/settings"
                className="w-full h-[32px] rounded-[8px] bg-newBgColorInner border border-newTableBorder text-[11px] font-[600] text-newTextColor hover:bg-boxHover transition-colors flex items-center justify-center gap-[6px]"
              >
                <span>{info.online ? 'Switch Model / Effort' : 'Reconnect CLI in Settings'}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

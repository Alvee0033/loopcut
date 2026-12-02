'use client';

import React, { FC, useCallback, useMemo, useState } from 'react';
import clsx from 'clsx';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import {
  ACTIVE_JOB_STATUSES,
  CHANNEL_OPTIONS,
  DEFAULT_DAILY_TIME,
  deriveJobPipelineState,
  formatDateTimeDisplay,
  formatRemainingEta,
  formatShortMode,
  getJobLogLines,
  groupConnectedChannels,
  normalizeVideosResponse,
  parseTimestampMs,
  PIPELINE_STEPS,
  resolveJobVideoUrl,
  STATUS_BADGE_MAP,
  StudioJob,
  StudioVideoItem,
  TargetChannelKey,
} from './studio.types';

export const StudioHistoryComponent: FC = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const t = useT();
  const { backendUrl } = useVariables();
  const [expandedJobIds, setExpandedJobIds] = useState<Record<string, boolean>>({});

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [actingJobId, setActingJobId] = useState<string | number | null>(null);
  const [actionVideoKey, setActionVideoKey] = useState<string | null>(null);

  const [selectedChannels, setSelectedChannels] = useState<
    Record<TargetChannelKey, boolean>
  >({
    instagram: true,
    x: true,
    facebook: true,
  });

  // Modals / Drawers
  const [logsJobId, setLogsJobId] = useState<string | number | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    url: string;
    title: string;
    filename: string;
  } | null>(null);

  const { data: integrations = [] } = useIntegrationList();
  const connectedByChannel = useMemo(
    () => groupConnectedChannels(integrations),
    [integrations]
  );

  const fetchJson = useCallback(
    async <T,>(path: string): Promise<T> => {
      const res = await fetch(path);
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(text || `Request failed (${res.status})`);
      }
      return (await res.json()) as T;
    },
    [fetch]
  );

  const loadJobs = useCallback(
    async (path: string) => {
      const json = await fetchJson<StudioJob[] | { jobs?: StudioJob[] }>(path);
      if (Array.isArray(json)) return json;
      if (Array.isArray(json?.jobs)) return json.jobs;
      return [];
    },
    [fetchJson]
  );

  const {
    data: jobs = [],
    isLoading: jobsLoading,
    mutate: mutateJobs,
  } = useSWR<StudioJob[]>('/studio/jobs', loadJobs, {
    refreshInterval: 4000,
    revalidateOnFocus: true,
    fallbackData: [],
  });

  const loadVideos = useCallback(
    async (path: string) => {
      const json = await fetchJson<unknown>(path);
      return normalizeVideosResponse(json, backendUrl);
    },
    [fetchJson, backendUrl]
  );

  const {
    data: videos = [],
    isLoading: videosLoading,
    mutate: mutateVideos,
  } = useSWR<StudioVideoItem[]>('/studio/videos', loadVideos, {
    refreshInterval: 10000,
    revalidateOnFocus: true,
    shouldRetryOnError: false,
    fallbackData: [],
  });

  const newestFirstVideos = useMemo(() => {
    return [...videos].sort((a, b) => {
      const ta = parseTimestampMs(a.createdAt || a.modifiedAt) ?? 0;
      const tb = parseTimestampMs(b.createdAt || b.modifiedAt) ?? 0;
      return tb - ta;
    });
  }, [videos]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      const st = (job.status || 'queued').toLowerCase();
      if (statusFilter === 'active' && !ACTIVE_JOB_STATUSES.has(st)) {
        return false;
      }
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'active' &&
        st !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return [job.topic, job.prompt, job.mode, job.status, String(job.id)]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [jobs, search, statusFilter]);

  const logsJob = useMemo(
    () =>
      logsJobId !== null
        ? jobs.find((j) => String(j.id) === String(logsJobId)) || null
        : null,
    [jobs, logsJobId]
  );

  const activeChannelPayload = useMemo(() => {
    const activeChannels = (
      Object.keys(selectedChannels) as TargetChannelKey[]
    ).filter((key) => selectedChannels[key]);
    const integrationIds = activeChannels.flatMap((key) =>
      (connectedByChannel[key] || []).map((item) => item.id)
    );
    return { activeChannels, integrationIds };
  }, [selectedChannels, connectedByChannel]);

  const handleRetryJob = useCallback(
    async (job: StudioJob) => {
      setActingJobId(job.id);
      try {
        const res = await fetch(
          `/studio/jobs/${encodeURIComponent(String(job.id))}/retry`,
          { method: 'POST' }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data?.message || data?.detail || `Retry failed (${res.status})`
          );
        }
        await mutateJobs();
        toaster.show('Job queued for retry.', 'success');
      } catch (err: any) {
        toaster.show(err?.message || 'Failed to retry job.', 'warning');
      } finally {
        setActingJobId(null);
      }
    },
    [fetch, mutateJobs, toaster]
  );

  const handleResumeJob = useCallback(
    async (job: StudioJob) => {
      setActingJobId(job.id);
      try {
        const res = await fetch(
          `/studio/jobs/${encodeURIComponent(String(job.id))}/resume`,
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
        setActingJobId(null);
      }
    },
    [fetch, mutateJobs, toaster]
  );

  const handleCancelJob = useCallback(
    async (job: StudioJob) => {
      setActingJobId(job.id);
      try {
        const res = await fetch(
          `/studio/jobs/${encodeURIComponent(String(job.id))}/cancel`,
          { method: 'POST' }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data?.message || data?.detail || `Cancel failed (${res.status})`
          );
        }
        await mutateJobs();
        toaster.show('Job cancelled.', 'success');
      } catch (err: any) {
        toaster.show(err?.message || 'Failed to cancel job.', 'warning');
      } finally {
        setActingJobId(null);
      }
    },
    [fetch, mutateJobs, toaster]
  );

  const handleScheduleDaily = useCallback(
    async (video: StudioVideoItem) => {
      if (activeChannelPayload.activeChannels.length === 0) {
        toaster.show('Select at least one channel.', 'warning');
        return;
      }
      setActionVideoKey(`sched:${video.filename}`);
      try {
        const matchedJob =
          video.jobId !== undefined
            ? jobs.find((j) => String(j.id) === String(video.jobId))
            : jobs.find((j) => j.videoFile === video.filename);

        const res = await fetch('/studio/schedule/daily', {
          method: 'POST',
          body: JSON.stringify({
            filename: video.filename,
            caption:
              matchedJob?.caption ||
              matchedJob?.topic ||
              video.filename.replace(/\.mp4$/i, '').replace(/[_-]+/g, ' '),
            dailyTime: DEFAULT_DAILY_TIME,
            channels: activeChannelPayload.activeChannels,
            platforms: activeChannelPayload.activeChannels,
            integrationIds: activeChannelPayload.integrationIds,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data?.message || data?.detail || `Schedule failed (${res.status})`
          );
        }
        await Promise.all([mutateJobs(), mutateVideos()]);
        toaster.show(`Scheduled ${video.filename} for next daily slot.`, 'success');
      } catch (err: any) {
        toaster.show(err?.message || 'Failed to schedule video.', 'warning');
      } finally {
        setActionVideoKey(null);
      }
    },
    [activeChannelPayload, jobs, fetch, mutateJobs, mutateVideos, toaster]
  );

  const handlePostNow = useCallback(
    async (video: StudioVideoItem) => {
      if (activeChannelPayload.activeChannels.length === 0) {
        toaster.show('Select at least one channel.', 'warning');
        return;
      }
      setActionVideoKey(`post:${video.filename}`);
      try {
        const matchedJob =
          video.jobId !== undefined
            ? jobs.find((j) => String(j.id) === String(video.jobId))
            : jobs.find(
                (j) =>
                  j.videoFile === video.filename ||
                  j.video_file === video.filename
              );

        if (!matchedJob) {
          throw new Error(
            'No linked render job found for this MP4. Use Schedule Daily instead.'
          );
        }

        const res = await fetch(
          `/studio/jobs/${encodeURIComponent(String(matchedJob.id))}/post`,
          {
            method: 'POST',
            body: JSON.stringify({
              caption:
                matchedJob.caption ||
                matchedJob.topic ||
                video.filename.replace(/\.mp4$/i, '').replace(/[_-]+/g, ' '),
              channels: activeChannelPayload.activeChannels,
              platforms: activeChannelPayload.activeChannels,
              integrationIds: activeChannelPayload.integrationIds,
              scheduleAt: null,
            }),
          }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data?.postError) {
          throw new Error(
            data?.postError ||
              data?.message ||
              data?.detail ||
              `Post failed (${res.status})`
          );
        }
        await Promise.all([mutateJobs(), mutateVideos()]);
        toaster.show(`Published ${video.filename} to selected channels!`, 'success');
      } catch (err: any) {
        toaster.show(err?.message || 'Failed to post video.', 'warning');
      } finally {
        setActionVideoKey(null);
      }
    },
    [activeChannelPayload, jobs, fetch, mutateJobs, mutateVideos, toaster]
  );

  return (
    <div className="bg-newBgColorInner p-[20px] mobile:p-[12px] flex flex-1 flex-col gap-[24px] min-w-0">
      {/* 1. JOB HISTORY TABLE */}
      <section className="rounded-[12px] bg-newTableHeader border border-newTableBorder overflow-hidden">
        <div className="px-[18px] py-[14px] border-b border-newTableBorder flex flex-wrap items-center justify-between gap-[12px]">
          <div className="flex items-center gap-[10px]">
            <h2 className="text-[16px] font-[600] text-newTextColor">
              {t('studio_job_history', 'Job History')}
            </h2>
            <span className="text-[11px] font-mono px-[8px] py-[1px] rounded-full bg-newBgColorInner border border-newTableBorder text-textItemBlur">
              {jobs.length}
            </span>
          </div>

          <div className="flex items-center gap-[8px]">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topic..."
              className="h-[32px] px-[10px] rounded-[7px] bg-newBgColorInner border border-newTableBorder text-[12px] text-newTextColor placeholder:text-textItemBlur focus:border-btnPrimary w-[190px] mobile:w-[130px]"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ colorScheme: 'dark' }}
              className="h-[32px] px-[9px] rounded-[7px] bg-newBgColorInner border border-newTableBorder text-[12px] text-newTextColor focus:border-btnPrimary"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="queued">Queued</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
              <option value="posted">Posted</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {jobsLoading && jobs.length === 0 ? (
          <div className="py-[32px] flex justify-center">
            <LoadingComponent />
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="py-[32px] text-center text-[13px] text-textItemBlur">
            {jobs.length === 0
              ? 'No render jobs yet.'
              : 'No jobs match your filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-newBgColorInner border-b border-newTableBorder text-[11px] uppercase tracking-wider text-textItemBlur">
                  <th className="py-[10px] px-[16px] font-[600]">Topic</th>
                  <th className="py-[10px] px-[14px] font-[600]">Type</th>
                  <th className="py-[10px] px-[14px] font-[600]">Status</th>
                  <th className="py-[10px] px-[14px] font-[600]">Progress</th>
                  <th className="py-[10px] px-[14px] font-[600]">Created</th>
                  <th className="py-[10px] px-[16px] font-[600] text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-newTableBorder text-[13px]">
                {filteredJobs.map((job) => {
                  const statusKey = (job.status || 'queued').toLowerCase();
                  const badgeClass =
                    STATUS_BADGE_MAP[statusKey] ||
                    'bg-btnSimple text-textItemBlur border-newTableBorder';
                  const videoUrl = resolveJobVideoUrl(job, backendUrl);
                  const jobPipeline = deriveJobPipelineState(job);
                  const shortMode = formatShortMode(job).toUpperCase();
                  const isBusy = actingJobId === job.id;

                  return (
                    <tr
                      key={String(job.id)}
                      className="hover:bg-boxHover/40 transition-colors"
                    >
                      <td className="py-[11px] px-[16px] text-newTextColor font-[500] max-w-[300px]">
                        <div
                          className="truncate"
                          title={job.topic || job.prompt || ''}
                        >
                          {job.topic || job.prompt || '—'}
                        </div>
                        {statusKey === 'paused' && (job.pausedReason || job.resumeStage) && (
                          <div
                            className="text-[11px] text-amber-300/85 truncate mt-[2px]"
                            title={job.pausedReason || job.resumeStage || ''}
                          >
                            {job.resumeStage ? `[${job.resumeStage}] ` : ''}
                            {job.pausedReason || 'Paused due to credits/quota'}
                          </div>
                        )}
                      </td>
                      <td className="py-[11px] px-[14px] whitespace-nowrap">
                        <span className="text-[11px] font-mono px-[7px] py-[2px] rounded-[5px] bg-newBgColorInner border border-newTableBorder text-textItemBlur">
                          {shortMode}
                        </span>
                      </td>
                      <td className="py-[11px] px-[14px] whitespace-nowrap">
                        <span
                          className={clsx(
                            'inline-flex items-center px-[8px] py-[2px] rounded-full text-[11px] font-[600] border',
                            statusKey !== 'paused' && 'capitalize',
                            badgeClass
                          )}
                        >
                          {statusKey === 'paused'
                            ? 'Paused (Credits/Quota)'
                            : job.status}
                        </span>
                      </td>
                      <td className="py-[11px] px-[14px] whitespace-nowrap align-top">
                        {(() => {
                          const rowKey = String(job.id);
                          const isExpanded = !!expandedJobIds[rowKey];
                          const pct = jobPipeline.progress;
                          const etaText = formatRemainingEta(
                            job.startedAt || job.createdAt || job.created_at,
                            pct
                          );
                          const latestLog =
                            getJobLogLines(job).slice(-1)[0] ||
                            job.message ||
                            job.stage ||
                            '';
                          const activeStepIdx = PIPELINE_STEPS.reduce(
                            (acc, step, idx) => (pct >= step.minPct ? idx : acc),
                            0
                          );
                          return (
                            <div className="flex flex-col gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedJobIds((prev) => ({
                                    ...prev,
                                    [rowKey]: !prev[rowKey],
                                  }))
                                }
                                title="Click to view steps"
                                className="flex items-center gap-[8px] w-[138px] cursor-pointer group text-left"
                              >
                                <div className="flex-1 h-[4px] rounded-full bg-newBgColor overflow-hidden">
                                  <div
                                    style={{ width: `${pct}%` }}
                                    className={clsx(
                                      'h-full rounded-full transition-all duration-300',
                                      jobPipeline.isFailed || jobPipeline.isCancelled
                                        ? 'bg-red-400'
                                        : jobPipeline.isPaused
                                        ? 'bg-amber-400'
                                        : jobPipeline.isFinished
                                        ? 'bg-emerald-400'
                                        : 'bg-btnPrimary'
                                    )}
                                  />
                                </div>
                                <span className="font-mono text-[11px] text-textItemBlur w-[32px] text-right">
                                  {pct}%
                                </span>
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="11"
                                  height="11"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  className={clsx(
                                    'text-textItemBlur group-hover:text-white transition-transform duration-200 shrink-0',
                                    isExpanded && 'rotate-180'
                                  )}
                                >
                                  <polyline points="6 9 12 15 18 9" />
                                </svg>
                              </button>
                              <span className="text-[10px] text-textItemBlur/80 -mt-1">
                                {isExpanded ? 'Hide steps' : 'Click to view steps'}
                              </span>

                              {isExpanded && (
                                <div className="w-[240px] rounded-lg bg-[#0b0b0f] border border-white/10 p-2.5 flex flex-col gap-2 whitespace-normal">
                                  {etaText && (
                                    <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono">
                                      <span>{etaText}</span>
                                      <span className="text-[#fc69ff]">{pct}%</span>
                                    </div>
                                  )}
                                  <div className="flex flex-col gap-1">
                                    {PIPELINE_STEPS.map((step, idx) => {
                                      const isDone =
                                        pct >= 100 ||
                                        jobPipeline.isFinished ||
                                        idx < activeStepIdx;
                                      const isActive =
                                        !jobPipeline.isFinished &&
                                        pct < 100 &&
                                        idx === activeStepIdx;
                                      return (
                                        <div
                                          key={step.key}
                                          className="flex items-center justify-between text-[11px] py-0.5"
                                        >
                                          <div className="flex items-center gap-2 min-w-0">
                                            {isDone ? (
                                              <span className="w-3.5 h-3.5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                                                <svg
                                                  xmlns="http://www.w3.org/2000/svg"
                                                  width="9"
                                                  height="9"
                                                  viewBox="0 0 24 24"
                                                  fill="none"
                                                  stroke="currentColor"
                                                  strokeWidth="3"
                                                  strokeLinecap="round"
                                                  strokeLinejoin="round"
                                                >
                                                  <polyline points="20 6 9 17 4 12" />
                                                </svg>
                                              </span>
                                            ) : isActive ? (
                                              <span className="w-3.5 h-3.5 flex items-center justify-center shrink-0">
                                                <span className="w-2 h-2 rounded-full bg-[#fc69ff] animate-pulse shadow-[0_0_8px_#fc69ff]" />
                                              </span>
                                            ) : (
                                              <span className="w-3.5 h-3.5 flex items-center justify-center shrink-0">
                                                <span className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
                                              </span>
                                            )}
                                            <span
                                              className={clsx(
                                                'truncate',
                                                isDone
                                                  ? 'text-zinc-300'
                                                  : isActive
                                                  ? 'text-white font-medium'
                                                  : 'text-zinc-500'
                                              )}
                                            >
                                              {step.label}
                                            </span>
                                          </div>
                                          <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                                            {step.minPct}%+
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                  {latestLog && (
                                    <div className="text-[10px] font-mono text-zinc-400 bg-black/40 border border-white/5 rounded px-2 py-1 truncate">
                                      {latestLog}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-[11px] px-[14px] text-[12px] text-textItemBlur whitespace-nowrap">
                        {formatDateTimeDisplay(job.createdAt || job.created_at)}
                      </td>
                      <td className="py-[11px] px-[16px] whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-[6px]">
                          {videoUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewTarget({
                                  url: videoUrl,
                                  title:
                                    job.topic ||
                                    job.prompt ||
                                    `Job #${job.id}`,
                                  filename:
                                    job.videoFile ||
                                    job.video_file ||
                                    `job_${job.id}.mp4`,
                                })
                              }
                              className="text-[11px] font-[600] px-[9px] h-[27px] rounded-[6px] bg-btnPrimary text-white hover:opacity-90 cursor-pointer"
                            >
                              Preview
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setLogsJobId(job.id)}
                            className="text-[11px] font-[600] px-[9px] h-[27px] rounded-[6px] bg-newBgColorInner border border-newTableBorder text-newTextColor hover:bg-boxHover cursor-pointer"
                          >
                            Logs
                          </button>
                          {statusKey === 'paused' ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleResumeJob(job)}
                                className="text-[11px] font-[600] px-[9px] h-[27px] rounded-[6px] bg-amber-500/20 border border-amber-500/40 text-amber-200 hover:bg-amber-500/30 cursor-pointer disabled:opacity-50"
                              >
                                {isBusy ? '...' : 'Resume'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleCancelJob(job)}
                                className="text-[11px] font-[600] px-[9px] h-[27px] rounded-[6px] bg-red-500/15 border border-red-500/30 text-red-300 hover:bg-red-500/25 cursor-pointer disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            </>
                          ) : jobPipeline.isActive ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleCancelJob(job)}
                              className="text-[11px] font-[600] px-[9px] h-[27px] rounded-[6px] bg-red-500/15 border border-red-500/30 text-red-300 hover:bg-red-500/25 cursor-pointer disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRetryJob(job)}
                              className="text-[11px] font-[600] px-[9px] h-[27px] rounded-[6px] bg-newBgColorInner border border-newTableBorder text-newTextColor hover:bg-boxHover cursor-pointer disabled:opacity-50"
                            >
                              Retry
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 2. GENERATED VIDEOS 9:16 CARD GRID */}
      <section className="flex flex-col gap-[14px]">
        <div className="flex flex-wrap items-center justify-between gap-[12px]">
          <div className="flex items-center gap-[10px]">
            <h2 className="text-[16px] font-[600] text-newTextColor">
              {t('studio_generated_videos', 'Generated Videos')}
            </h2>
            <span className="text-[11px] font-mono px-[8px] py-[1px] rounded-full bg-newTableHeader border border-newTableBorder text-textItemBlur">
              {newestFirstVideos.length}
            </span>
          </div>

          {/* Target channels for 1-click Post / Schedule Daily */}
          <div className="flex flex-wrap items-center gap-[6px]">
            <span className="text-[11px] text-textItemBlur mr-[2px]">
              Post to:
            </span>
            {CHANNEL_OPTIONS.map((channel) => {
              const active = selectedChannels[channel.key];
              return (
                <button
                  key={channel.key}
                  type="button"
                  onClick={() =>
                    setSelectedChannels((prev) => ({
                      ...prev,
                      [channel.key]: !prev[channel.key],
                    }))
                  }
                  className={clsx(
                    'h-[28px] px-[10px] rounded-full border inline-flex items-center gap-[6px] text-[11px] font-[600] transition-colors cursor-pointer',
                    active
                      ? 'bg-btnPrimary/20 border-btnPrimary text-newTextColor'
                      : 'bg-newTableHeader border-newTableBorder text-textItemBlur hover:text-newTextColor'
                  )}
                >
                  <PlatformIcon
                    identifier={channel.key}
                    size={14}
                    iconClassName="w-[14px] h-[14px] rounded-full shrink-0"
                  />
                  <span>
                    {channel.key === 'x' ? 'X' : channel.label.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {videosLoading && newestFirstVideos.length === 0 ? (
          <div className="py-[32px] flex justify-center rounded-[12px] bg-newTableHeader border border-newTableBorder">
            <LoadingComponent />
          </div>
        ) : newestFirstVideos.length === 0 ? (
          <div className="py-[32px] text-center text-[13px] text-textItemBlur rounded-[12px] bg-newTableHeader border border-newTableBorder">
            No generated MP4 files yet.
          </div>
        ) : (
          <div className="grid grid-cols-4 desktop:grid-cols-3 tablet:grid-cols-2 mobile:grid-cols-1 gap-[16px]">
            {newestFirstVideos.map((video) => {
              const isScheduling =
                actionVideoKey === `sched:${video.filename}`;
              const isPosting = actionVideoKey === `post:${video.filename}`;
              const linkedJob =
                video.jobId !== undefined
                  ? jobs.find((j) => String(j.id) === String(video.jobId))
                  : jobs.find(
                      (j) =>
                        j.videoFile === video.filename ||
                        j.video_file === video.filename
                    );

              return (
                <div
                  key={String(video.id ?? video.filename)}
                  className="rounded-[12px] bg-newTableHeader border border-newTableBorder p-[12px] flex flex-col gap-[10px]"
                >
                  {/* 9:16 Video Frame */}
                  <div
                    onClick={() =>
                      setPreviewTarget({
                        url: video.url,
                        title: linkedJob?.topic || video.filename,
                        filename: video.filename,
                      })
                    }
                    className="w-full aspect-[9/16] rounded-[8px] bg-black border border-newTableBorder overflow-hidden cursor-pointer relative group"
                  >
                    <video
                      src={video.url}
                      preload="metadata"
                      playsInline
                      muted
                      className="w-full h-full object-contain bg-black"
                    />
                  </div>

                  {/* Metadata */}
                  <div className="min-w-0">
                    <p
                      className="text-[12px] font-[600] text-newTextColor truncate"
                      title={linkedJob?.topic || video.filename}
                    >
                      {linkedJob?.topic || video.filename}
                    </p>
                    <p className="text-[11px] text-textItemBlur font-mono truncate mt-[2px]">
                      {video.sizeMb.toFixed(1)} MB ·{' '}
                      {formatDateTimeDisplay(video.createdAt)}
                    </p>
                  </div>

                  {/* Card Actions */}
                  <div className="grid grid-cols-2 gap-[6px]">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewTarget({
                          url: video.url,
                          title: linkedJob?.topic || video.filename,
                          filename: video.filename,
                        })
                      }
                      className="h-[30px] rounded-[6px] bg-newBgColorInner border border-newTableBorder text-[11px] font-[600] text-newTextColor hover:bg-boxHover cursor-pointer"
                    >
                      Preview
                    </button>
                    <a
                      href={video.url}
                      download={video.filename}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-[30px] rounded-[6px] bg-newBgColorInner border border-newTableBorder text-[11px] font-[600] text-newTextColor hover:bg-boxHover inline-flex items-center justify-center"
                    >
                      Download
                    </a>
                    <button
                      type="button"
                      disabled={isScheduling || isPosting}
                      onClick={() => handleScheduleDaily(video)}
                      className="h-[30px] rounded-[6px] bg-btnPrimary/15 border border-btnPrimary/40 text-[11px] font-[600] text-newTextColor hover:bg-btnPrimary/25 cursor-pointer disabled:opacity-50"
                    >
                      {isScheduling ? '...' : 'Schedule Daily'}
                    </button>
                    <button
                      type="button"
                      disabled={isScheduling || isPosting}
                      onClick={() => handlePostNow(video)}
                      className="h-[30px] rounded-[6px] bg-btnPrimary text-[11px] font-[600] text-white hover:opacity-90 cursor-pointer disabled:opacity-50"
                    >
                      {isPosting ? '...' : 'Post Now'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* LOGS MODAL */}
      {logsJob && (
        <div
          className="fixed inset-0 z-[500] bg-black/70 flex items-center justify-center p-[16px]"
          onClick={() => setLogsJobId(null)}
        >
          <div
            className="w-full max-w-[680px] rounded-[12px] bg-newTableHeader border border-newTableBorder p-[18px] flex flex-col gap-[12px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-[10px]">
              <div className="min-w-0">
                <h3 className="text-[15px] font-[600] text-newTextColor truncate">
                  {logsJob.topic || logsJob.prompt || `Job #${logsJob.id}`}
                </h3>
                <p className="text-[11px] font-mono text-textItemBlur mt-[2px]">
                  #{String(logsJob.id).slice(0, 8)} · {logsJob.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLogsJobId(null)}
                className="w-[28px] h-[28px] rounded-[7px] bg-newBgColorInner border border-newTableBorder text-textItemBlur hover:text-newTextColor cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="rounded-[8px] bg-newBgColor border border-newTableBorder p-[12px] max-h-[340px] overflow-y-auto font-mono text-[11px] leading-[1.6] text-textItemBlur">
              {getJobLogLines(logsJob).length === 0 ? (
                <span>No log entries recorded.</span>
              ) : (
                getJobLogLines(logsJob).map((line, i) => (
                  <div key={i} className="whitespace-pre-wrap break-words">
                    {line}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 9:16 VIDEO PREVIEW MODAL */}
      {previewTarget && (
        <div
          className="fixed inset-0 z-[500] bg-black/75 flex items-center justify-center p-[16px]"
          onClick={() => setPreviewTarget(null)}
        >
          <div
            className="w-full max-w-[360px] rounded-[12px] bg-newTableHeader border border-newTableBorder p-[16px] flex flex-col gap-[12px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-[8px]">
              <div className="min-w-0">
                <h3 className="text-[14px] font-[600] text-newTextColor truncate">
                  {previewTarget.title}
                </h3>
                <p className="text-[11px] text-textItemBlur truncate">
                  {previewTarget.filename}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTarget(null)}
                className="w-[28px] h-[28px] rounded-[7px] bg-newBgColorInner border border-newTableBorder text-textItemBlur hover:text-newTextColor cursor-pointer shrink-0"
              >
                ×
              </button>
            </div>
            <div className="w-full aspect-[9/16] rounded-[8px] bg-black border border-newTableBorder overflow-hidden">
              <video
                key={previewTarget.url}
                src={previewTarget.url}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-contain bg-black"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

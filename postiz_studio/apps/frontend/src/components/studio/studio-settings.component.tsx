'use client';

import React, { FC, useCallback, useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Button } from '@gitroom/react/form/button';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { useAddProvider } from '@gitroom/frontend/components/launches/add.provider.component';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import {
  AgentEffortLevel,
  CHANNEL_OPTIONS,
  CliModelOption,
  CliStatusResponse,
  DEFAULT_CLI_MODELS,
  DEFAULT_CLI_SETUP_COMMAND,
  deriveCliStatusInfo,
  deriveWorkerInfo,
  formatDateTimeDisplay,
  groupConnectedChannels,
  normalizeTopicsResponse,
  StudioMode,
  StudioTopicItem,
  TargetChannelKey,
  WorkerStatusResponse,
} from './studio.types';

export const StudioSettingsComponent: FC = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const t = useT();

  const [newTopicText, setNewTopicText] = useState('');
  const [newTopicMode, setNewTopicMode] = useState<StudioMode>('3d');
  const [addingTopic, setAddingTopic] = useState(false);
  const [queuingTopicId, setQueuingTopicId] = useState<string | number | null>(
    null
  );
  const [deletingTopicId, setDeletingTopicId] = useState<
    string | number | null
  >(null);
  const [syncingMedia, setSyncingMedia] = useState(false);
  const [connectingChannel, setConnectingChannel] =
    useState<TargetChannelKey | null>(null);

  // No-Code Antigravity CLI Connection & Model Selector state
  const [selectedModel, setSelectedModel] = useState<string>('claude-sonnet-4-5');
  const [selectedEffort, setSelectedEffort] = useState<AgentEffortLevel>('medium');
  const [testingCli, setTestingCli] = useState(false);
  const [savingCliConfig, setSavingCliConfig] = useState(false);
  const [copiedSetupCmd, setCopiedSetupCmd] = useState(false);

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 2000);
    return () => clearInterval(id);
  }, []);

  const {
    data: integrations = [],
    isLoading: integrationsLoading,
    mutate: mutateIntegrations,
  } = useIntegrationList();

  const openAddProvider = useAddProvider(() => {
    mutateIntegrations();
  });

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

  // Worker Diagnostics
  const { data: workerStatus, error: workerError, mutate: mutateWorkerStatus } =
    useSWR<WorkerStatusResponse>(
      '/studio/worker/status',
      (path: string) => fetchJson<WorkerStatusResponse>(path),
      {
        refreshInterval: 4000,
        revalidateOnFocus: true,
        shouldRetryOnError: false,
      }
    );

  // Antigravity CLI Status & Models
  const { data: cliStatus, mutate: mutateCliStatus } = useSWR<
    CliStatusResponse | undefined
  >(
    '/studio/cli/status',
    async (path: string) => {
      try {
        return await fetchJson<CliStatusResponse>(path);
      } catch {
        return undefined;
      }
    },
    {
      refreshInterval: 5000,
      revalidateOnFocus: true,
      shouldRetryOnError: false,
    }
  );

  const { data: cliModelsRaw } = useSWR<
    CliModelOption[] | { models?: CliModelOption[] } | undefined
  >(
    '/studio/cli/models',
    async (path: string) => {
      try {
        return await fetchJson<CliModelOption[] | { models?: CliModelOption[] }>(
          path
        );
      } catch {
        return undefined;
      }
    },
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    }
  );

  const cliModels = useMemo<CliModelOption[]>(() => {
    const list = Array.isArray(cliModelsRaw)
      ? cliModelsRaw
      : Array.isArray(cliModelsRaw?.models)
      ? cliModelsRaw.models
      : [];
    return list.length > 0 ? list : DEFAULT_CLI_MODELS;
  }, [cliModelsRaw]);

  const cliInfo = useMemo(
    () => deriveCliStatusInfo(cliStatus, workerStatus, null, nowMs),
    [cliStatus, workerStatus, nowMs]
  );

  useEffect(() => {
    if (cliStatus?.model) {
      setSelectedModel(cliStatus.model);
    }
    if (cliStatus?.effort) {
      const e = String(cliStatus.effort).toLowerCase();
      if (e === 'low' || e === 'medium' || e === 'high') {
        setSelectedEffort(e);
      }
    }
  }, [cliStatus?.model, cliStatus?.effort]);

  const workerInfo = useMemo(
    () => deriveWorkerInfo(workerStatus, workerError, nowMs),
    [workerStatus, workerError, nowMs]
  );

  // Topics Library
  const loadTopics = useCallback(
    async (path: string) => {
      const json = await fetchJson<unknown>(path);
      return normalizeTopicsResponse(json);
    },
    [fetchJson]
  );

  const {
    data: topics = [],
    isLoading: topicsLoading,
    mutate: mutateTopics,
  } = useSWR<StudioTopicItem[]>('/studio/topics', loadTopics, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
    fallbackData: [],
  });

  const connectedByChannel = useMemo(
    () => groupConnectedChannels(integrations),
    [integrations]
  );

  const handleAddTopic = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = newTopicText.trim();
      if (!trimmed) {
        toaster.show('Enter a topic first.', 'warning');
        return;
      }
      setAddingTopic(true);
      try {
        const res = await fetch('/studio/topics', {
          method: 'POST',
          body: JSON.stringify({
            topic: trimmed,
            mode: newTopicMode,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data?.message || data?.detail || `Failed to add topic (${res.status})`
          );
        }
        setNewTopicText('');
        await mutateTopics();
        toaster.show('Topic added to library.', 'success');
      } catch (err: any) {
        toaster.show(err?.message || 'Failed to add topic.', 'warning');
      } finally {
        setAddingTopic(false);
      }
    },
    [newTopicText, newTopicMode, fetch, mutateTopics, toaster]
  );

  const handleQueueTopic = useCallback(
    async (item: StudioTopicItem) => {
      setQueuingTopicId(item.id);
      try {
        const res = await fetch('/studio/jobs', {
          method: 'POST',
          body: JSON.stringify({
            topic: item.topic,
            mode: item.mode,
            skill: item.mode === '3d' ? '/3d-explainer' : '/2d-explainer',
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data?.message || data?.detail || `Failed to queue (${res.status})`
          );
        }
        toaster.show(`Queued "${item.topic}" (${item.mode.toUpperCase()}).`, 'success');
      } catch (err: any) {
        toaster.show(err?.message || 'Failed to queue topic.', 'warning');
      } finally {
        setQueuingTopicId(null);
      }
    },
    [fetch, toaster]
  );

  const handleDeleteTopic = useCallback(
    async (item: StudioTopicItem) => {
      setDeletingTopicId(item.id);
      try {
        const res = await fetch(
          `/studio/topics/${encodeURIComponent(String(item.id))}`,
          { method: 'DELETE' }
        );
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(
            data?.message || data?.detail || `Delete failed (${res.status})`
          );
        }
        await mutateTopics();
        toaster.show('Topic deleted.', 'success');
      } catch (err: any) {
        toaster.show(err?.message || 'Failed to delete topic.', 'warning');
      } finally {
        setDeletingTopicId(null);
      }
    },
    [fetch, mutateTopics, toaster]
  );

  const handleSyncMedia = useCallback(async () => {
    setSyncingMedia(true);
    try {
      const res = await fetch('/studio/media/sync', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.message || data?.detail || `Sync failed (${res.status})`
        );
      }
      const count =
        data?.syncedCount ?? data?.synced ?? data?.count ?? data?.imported;
      toaster.show(
        count !== undefined
          ? `Synced ${count} video(s) to LoopCut Media.`
          : 'All studio videos synced to LoopCut Media.',
        'success'
      );
    } catch (err: any) {
      toaster.show(err?.message || 'Failed to sync media.', 'warning');
    } finally {
      setSyncingMedia(false);
    }
  }, [fetch, toaster]);

  const handleConnectChannel = useCallback(
    async (channel: (typeof CHANNEL_OPTIONS)[number]) => {
      setConnectingChannel(channel.key);
      try {
        const redirectUrl = encodeURIComponent(window.location.href);
        for (const identifier of channel.connectOrder) {
          const res = await fetch(
            `/studio/oauth/${encodeURIComponent(identifier)}?redirectUrl=${redirectUrl}`
          );
          if (res.ok) {
            const data = await res.json().catch(() => ({}));
            if (data?.url) {
              window.location.href = data.url;
              return;
            }
          }
          const fallbackRes = await fetch(
            `/integrations/social/${encodeURIComponent(identifier)}`
          );
          if (fallbackRes.ok) {
            const fallbackData = await fallbackRes.json().catch(() => ({}));
            if (fallbackData?.url) {
              window.location.href = fallbackData.url;
              return;
            }
          }
        }
        await openAddProvider();
      } catch {
        await openAddProvider();
      } finally {
        setConnectingChannel(null);
      }
    },
    [fetch, openAddProvider]
  );

  const handleTestCli = useCallback(async () => {
    setTestingCli(true);
    try {
      const res = await fetch('/studio/cli/test', { method: 'POST' });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        await Promise.all([mutateCliStatus(), mutateWorkerStatus()]);
        toaster.show(
          data?.online || data?.connected
            ? 'Antigravity CLI is online and ready.'
            : 'CLI pinged — waiting for local worker heartbeat.',
          data?.online || data?.connected ? 'success' : 'warning'
        );
        return;
      }
      // Fallback: refresh status endpoints directly
      const [cliNext, workerNext] = await Promise.all([
        mutateCliStatus(),
        mutateWorkerStatus(),
      ]);
      const nextDerived = deriveCliStatusInfo(cliNext, workerNext, null, Date.now());
      toaster.show(
        nextDerived.online
          ? 'Antigravity CLI is online.'
          : 'CLI is offline. Run the 1-line setup command below.',
        nextDerived.online ? 'success' : 'warning'
      );
    } catch {
      toaster.show('Unable to reach CLI status endpoint.', 'warning');
    } finally {
      setTestingCli(false);
    }
  }, [fetch, mutateCliStatus, mutateWorkerStatus, toaster]);

  const handleSaveCliConfig = useCallback(async () => {
    setSavingCliConfig(true);
    try {
      let res = await fetch('/studio/cli/config', {
        method: 'POST',
        body: JSON.stringify({
          model: selectedModel,
          effort: selectedEffort,
        }),
      });
      if (res.status === 404 || res.status === 405) {
        res = await fetch('/studio/cli/settings', {
          method: 'POST',
          body: JSON.stringify({
            model: selectedModel,
            effort: selectedEffort,
          }),
        });
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message || `Save failed (${res.status})`);
      }
      await mutateCliStatus();
      toaster.show(
        `Saved CLI model (${selectedModel}) & effort (${selectedEffort}).`,
        'success'
      );
    } catch (err: any) {
      toaster.show(err?.message || 'Failed to save CLI settings.', 'warning');
    } finally {
      setSavingCliConfig(false);
    }
  }, [fetch, selectedModel, selectedEffort, mutateCliStatus, toaster]);

  const handleCopySetupCommand = useCallback(async () => {
    const cmd = cliInfo.setupCommand || DEFAULT_CLI_SETUP_COMMAND;
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedSetupCmd(true);
      setTimeout(() => setCopiedSetupCmd(false), 2000);
      toaster.show('Setup command copied to clipboard.', 'success');
    } catch {
      toaster.show('Copy failed — please copy manually.', 'warning');
    }
  }, [cliInfo.setupCommand, toaster]);

  // Order OAuth cards explicitly: Instagram, Facebook, X
  const oauthChannels = useMemo(
    () => [
      CHANNEL_OPTIONS.find((c) => c.key === 'instagram')!,
      CHANNEL_OPTIONS.find((c) => c.key === 'facebook')!,
      CHANNEL_OPTIONS.find((c) => c.key === 'x')!,
    ],
    []
  );

  return (
    <div className="bg-newBgColorInner p-[20px] mobile:p-[12px] flex flex-1 flex-col gap-[20px] min-w-0 pb-[72px]">
      {/* 0. NO-CODE ANTIGRAVITY CLI CONNECTION & MODEL SELECTOR */}
      <section className="rounded-[12px] bg-newTableHeader border border-newTableBorder p-[20px] flex flex-col gap-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-[12px]">
          <div className="flex items-center gap-[10px]">
            <h2 className="text-[16px] font-[600] text-newTextColor">
              Antigravity CLI Connection &amp; Model
            </h2>
            <span
              className={clsx(
                'inline-flex items-center gap-[6px] px-[10px] py-[3px] rounded-full border text-[11px] font-[600]',
                cliInfo.online
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              )}
            >
              <span
                className={clsx(
                  'w-[7px] h-[7px] rounded-full',
                  cliInfo.online ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'
                )}
              />
              {cliInfo.online ? 'CLI Online' : 'CLI Offline'}
            </span>
          </div>

          <Button
            type="button"
            loading={testingCli}
            secondary={true}
            onClick={handleTestCli}
            className="rounded-[8px] border border-newTableBorder bg-newBgColorInner text-newTextColor text-[12px] font-[600] !h-[34px] !px-[14px] hover:bg-boxHover"
          >
            Test / Reconnect CLI
          </Button>
        </div>

        <div className="grid grid-cols-12 tablet:grid-cols-1 gap-[14px] items-end">
          {/* Model Dropdown */}
          <div className="col-span-5 tablet:col-span-1 flex flex-col gap-[6px]">
            <label
              htmlFor="cli-model-select"
              className="text-[12px] font-[600] text-newTextColor"
            >
              Antigravity Model
            </label>
            <select
              id="cli-model-select"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              style={{ colorScheme: 'dark' }}
              className="h-[38px] px-[12px] rounded-[8px] bg-newBgColorInner border border-newTableBorder text-[13px] text-newTextColor focus:border-btnPrimary"
            >
              {cliModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label || m.name || m.id}
                  {m.provider ? ` (${m.provider})` : ''}
                  {m.recommended ? ' ★' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Effort Selector */}
          <div className="col-span-4 tablet:col-span-1 flex flex-col gap-[6px]">
            <span className="text-[12px] font-[600] text-newTextColor">
              Reasoning Effort
            </span>
            <div className="grid grid-cols-3 p-[3px] rounded-[8px] bg-newBgColorInner border border-newTableBorder gap-[3px]">
              {(['low', 'medium', 'high'] as AgentEffortLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedEffort(lvl)}
                  className={clsx(
                    'h-[30px] rounded-[6px] text-[12px] font-[600] capitalize cursor-pointer transition-colors',
                    selectedEffort === lvl
                      ? 'bg-btnPrimary text-white'
                      : 'text-textItemBlur hover:text-newTextColor'
                  )}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Save Button */}
          <div className="col-span-3 tablet:col-span-1">
            <Button
              type="button"
              loading={savingCliConfig}
              onClick={handleSaveCliConfig}
              className="w-full rounded-[8px] !bg-btnPrimary text-white text-[12px] font-[600] !h-[38px]"
            >
              Save CLI Settings
            </Button>
          </div>
        </div>

        {/* 1-Line Setup Command Fallback when Offline */}
        {!cliInfo.online && (
          <div className="rounded-[9px] bg-newBgColorInner border border-amber-500/30 p-[12px] flex flex-col gap-[8px]">
            <div className="flex items-center justify-between gap-[8px]">
              <span className="text-[11px] font-[600] text-amber-300">
                CLI offline? Run this 1-line command in your terminal to connect:
              </span>
              <button
                type="button"
                onClick={handleCopySetupCommand}
                className="h-[24px] px-[10px] rounded-[6px] bg-newTableHeader border border-newTableBorder text-[11px] font-[600] text-newTextColor hover:bg-boxHover cursor-pointer shrink-0"
              >
                {copiedSetupCmd ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <code className="block w-full px-[10px] py-[7px] rounded-[6px] bg-black/40 border border-newTableBorder font-mono text-[11px] text-textItemBlur overflow-x-auto whitespace-nowrap">
              {cliInfo.setupCommand || DEFAULT_CLI_SETUP_COMMAND}
            </code>
          </div>
        )}
      </section>

      {/* 1. CLI WORKER DIAGNOSTICS + MEDIA SYNC */}
      <div className="grid grid-cols-12 tablet:grid-cols-1 gap-[20px]">
        <section className="col-span-8 tablet:col-span-1 rounded-[12px] bg-newTableHeader border border-newTableBorder p-[20px] flex flex-col gap-[16px]">
          <div className="flex items-center justify-between gap-[10px]">
            <h2 className="text-[16px] font-[600] text-newTextColor">
              {t('studio_worker_diagnostics', 'CLI Worker Diagnostics')}
            </h2>
            <span
              className={clsx(
                'inline-flex items-center gap-[6px] px-[10px] py-[3px] rounded-full border text-[11px] font-[600]',
                workerInfo.online
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              )}
            >
              <span
                className={clsx(
                  'w-[7px] h-[7px] rounded-full',
                  workerInfo.online
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-red-400'
                )}
              />
              {workerInfo.online ? 'Online' : 'Offline'}
            </span>
          </div>

          <div className="grid grid-cols-4 tablet:grid-cols-2 mobile:grid-cols-1 gap-[12px]">
            <div className="rounded-[9px] bg-newBgColorInner border border-newTableBorder p-[12px]">
              <div className="text-[11px] text-textItemBlur">workerId</div>
              <div
                className="text-[13px] font-mono font-[600] text-newTextColor truncate mt-[4px]"
                title={workerInfo.workerId || ''}
              >
                {workerInfo.workerId || '—'}
              </div>
            </div>
            <div className="rounded-[9px] bg-newBgColorInner border border-newTableBorder p-[12px]">
              <div className="text-[11px] text-textItemBlur">model</div>
              <div
                className="text-[13px] font-mono font-[600] text-newTextColor truncate mt-[4px]"
                title={workerInfo.model || ''}
              >
                {workerInfo.model || '—'}
              </div>
            </div>
            <div className="rounded-[9px] bg-newBgColorInner border border-newTableBorder p-[12px]">
              <div className="text-[11px] text-textItemBlur">gpu</div>
              <div
                className="text-[13px] font-mono font-[600] text-newTextColor truncate mt-[4px]"
                title={workerInfo.gpu || ''}
              >
                {workerInfo.gpu || '—'}
              </div>
            </div>
            <div className="rounded-[9px] bg-newBgColorInner border border-newTableBorder p-[12px]">
              <div className="text-[11px] text-textItemBlur">lastSeenAt</div>
              <div className="text-[13px] font-mono font-[600] text-newTextColor truncate mt-[4px]">
                {workerInfo.lastSeenAt
                  ? `${formatDateTimeDisplay(workerInfo.lastSeenAt)}${
                      workerInfo.secondsAgo !== null
                        ? ` (${workerInfo.secondsAgo}s)`
                        : ''
                    }`
                  : 'Never'}
              </div>
            </div>
          </div>
        </section>

        {/* Media Sync Card */}
        <section className="col-span-4 tablet:col-span-1 rounded-[12px] bg-newTableHeader border border-newTableBorder p-[20px] flex flex-col justify-between gap-[16px]">
          <div className="flex flex-col gap-[6px]">
            <h2 className="text-[16px] font-[600] text-newTextColor">
              {t('studio_media_sync', 'LoopCut Media Library')}
            </h2>
            <p className="text-[12px] text-textItemBlur leading-[1.5]">
              Import rendered Studio MP4 files into your LoopCut Media library for
              manual scheduling and reuse.
            </p>
          </div>
          <Button
            loading={syncingMedia}
            onClick={handleSyncMedia}
            className="w-full rounded-[8px] !bg-btnPrimary text-white text-[13px] font-[600] !h-[42px]"
          >
            {t('sync_all_videos', 'Sync All Videos to LoopCut Media')}
          </Button>
        </section>
      </div>

      {/* 2. SOCIAL OAUTH CONNECTION CARDS */}
      <section className="rounded-[12px] bg-newTableHeader border border-newTableBorder p-[20px] flex flex-col gap-[14px]">
        <h2 className="text-[16px] font-[600] text-newTextColor">
          {t('studio_oauth_connections', 'Social Channels')}
        </h2>

        <div className="grid grid-cols-3 tablet:grid-cols-1 gap-[14px]">
          {oauthChannels.map((channel) => {
            const connected = connectedByChannel[channel.key] || [];
            const isConnected = connected.length > 0;
            const isConnecting = connectingChannel === channel.key;

            return (
              <div
                key={channel.key}
                className="rounded-[10px] bg-newBgColorInner border border-newTableBorder p-[16px] flex flex-col justify-between gap-[14px]"
              >
                <div className="flex items-start justify-between gap-[10px]">
                  <div className="flex items-center gap-[10px] min-w-0">
                    <PlatformIcon
                      identifier={channel.key}
                      size={28}
                      iconClassName="w-[28px] h-[28px] rounded-full shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[14px] font-[600] text-newTextColor">
                        {channel.label}
                      </div>
                      <div className="text-[11px] text-textItemBlur truncate mt-[2px]">
                        {integrationsLoading
                          ? 'Checking...'
                          : isConnected
                          ? connected.map((c) => c.name).join(', ')
                          : 'Not connected'}
                      </div>
                    </div>
                  </div>
                  <span
                    className={clsx(
                      'inline-flex items-center gap-[5px] px-[8px] py-[2px] rounded-full text-[10px] font-[600] border shrink-0',
                      isConnected
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        : 'bg-zinc-500/15 border-zinc-500/30 text-zinc-300'
                    )}
                  >
                    <span
                      className={clsx(
                        'w-[6px] h-[6px] rounded-full',
                        isConnected ? 'bg-emerald-400' : 'bg-zinc-400'
                      )}
                    />
                    {isConnected ? `Connected (${connected.length})` : 'Offline'}
                  </span>
                </div>

                <Button
                  loading={isConnecting}
                  onClick={() => handleConnectChannel(channel)}
                  secondary={isConnected}
                  className={clsx(
                    'w-full rounded-[8px] text-[12px] font-[600] !h-[36px]',
                    isConnected
                      ? 'border border-newTableBorder bg-newTableHeader text-newTextColor hover:bg-boxHover'
                      : '!bg-btnPrimary text-white'
                  )}
                >
                  {isConnected ? 'Reconnect / Add Account' : `Connect ${channel.label.split(' ')[0]}`}
                </Button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. TOPICS LIBRARY MANAGER */}
      <section className="rounded-[12px] bg-newTableHeader border border-newTableBorder p-[20px] flex flex-col gap-[16px]">
        <div className="flex items-center justify-between gap-[10px]">
          <div className="flex items-center gap-[10px]">
            <h2 className="text-[16px] font-[600] text-newTextColor">
              {t('studio_topics_library', 'Topics Library')}
            </h2>
            <span className="text-[11px] font-mono px-[8px] py-[1px] rounded-full bg-newBgColorInner border border-newTableBorder text-textItemBlur">
              {topics.length}
            </span>
          </div>
        </div>

        {/* Add Topic Form */}
        <form
          onSubmit={handleAddTopic}
          className="flex flex-wrap items-center gap-[10px]"
        >
          <input
            type="text"
            value={newTopicText}
            onChange={(e) => setNewTopicText(e.target.value)}
            placeholder="Add a video topic (e.g. How a Differential Gear Works)"
            className="flex-1 min-w-[220px] h-[38px] px-[12px] rounded-[8px] bg-newBgColorInner border border-newTableBorder text-[13px] text-newTextColor placeholder:text-textItemBlur focus:border-btnPrimary transition-colors"
          />

          <div className="grid grid-cols-2 p-[3px] rounded-[8px] bg-newBgColorInner border border-newTableBorder gap-[3px]">
            {(['3d', '2d'] as StudioMode[]).map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setNewTopicMode(val)}
                className={clsx(
                  'h-[30px] px-[12px] rounded-[6px] text-[12px] font-[600] cursor-pointer transition-colors',
                  newTopicMode === val
                    ? 'bg-btnPrimary text-white'
                    : 'text-textItemBlur hover:text-newTextColor'
                )}
              >
                {val.toUpperCase()}
              </button>
            ))}
          </div>

          <Button
            type="submit"
            loading={addingTopic}
            className="rounded-[8px] !bg-btnPrimary text-white text-[12px] font-[600] !h-[38px] !px-[18px]"
          >
            Add
          </Button>
        </form>

        {/* Topics List */}
        {topicsLoading && topics.length === 0 ? (
          <div className="py-[24px] flex justify-center">
            <LoadingComponent />
          </div>
        ) : topics.length === 0 ? (
          <div className="py-[24px] text-center text-[13px] text-textItemBlur">
            No saved topics yet.
          </div>
        ) : (
          <div className="divide-y divide-newTableBorder rounded-[10px] border border-newTableBorder bg-newBgColorInner overflow-hidden">
            {topics.map((item) => {
              const isQueuing = queuingTopicId === item.id;
              const isDeleting = deletingTopicId === item.id;
              return (
                <div
                  key={String(item.id)}
                  className="px-[14px] py-[11px] flex flex-wrap items-center justify-between gap-[10px] hover:bg-boxHover/40 transition-colors"
                >
                  <div className="flex items-center gap-[10px] min-w-0 flex-1">
                    <span className="text-[11px] font-mono px-[7px] py-[2px] rounded-[5px] bg-newTableHeader border border-newTableBorder text-textItemBlur shrink-0">
                      {item.mode.toUpperCase()}
                    </span>
                    <span className="text-[13px] font-[500] text-newTextColor truncate">
                      {item.topic}
                    </span>
                  </div>

                  <div className="flex items-center gap-[7px] shrink-0">
                    <button
                      type="button"
                      disabled={isQueuing || isDeleting}
                      onClick={() => handleQueueTopic(item)}
                      className="h-[29px] px-[11px] rounded-[6px] bg-btnPrimary text-white text-[11px] font-[600] hover:opacity-90 cursor-pointer disabled:opacity-50"
                    >
                      {isQueuing ? 'Queuing...' : 'Queue'}
                    </button>
                    <button
                      type="button"
                      disabled={isQueuing || isDeleting}
                      onClick={() => handleDeleteTopic(item)}
                      className="h-[29px] px-[11px] rounded-[6px] bg-red-500/15 border border-red-500/30 text-red-300 text-[11px] font-[600] hover:bg-red-500/25 cursor-pointer disabled:opacity-50"
                    >
                      {isDeleting ? '...' : 'Delete'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

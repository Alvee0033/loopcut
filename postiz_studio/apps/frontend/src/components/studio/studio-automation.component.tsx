'use client';

import React, {
  FC,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import clsx from 'clsx';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { Button } from '@gitroom/react/form/button';
import { Slider } from '@gitroom/react/form/slider';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import {
  AutomationConfig,
  AutomationRunItem,
  AutomationScheduleType,
  AutomationSettingsTab,
  AutomationSubTab,
  CAMERA_ENERGY_OPTIONS,
  CHANNEL_OPTIONS,
  COLOR_MOOD_OPTIONS,
  DEFAULT_AUTOMATION_CONFIG,
  DEFAULT_AUTOMATION_NICHES,
  formatDateTimeDisplay,
  formatSecondsPerScene,
  getDefaultVisualStyle,
  getVisualStylesForMode,
  groupConnectedChannels,
  HUD_STYLE_OPTIONS,
  MODE_OPTIONS,
  normalizeAutomationConfig,
  PRODUCTION_PRESETS,
  ProductionPreset,
  SCENE_COUNT_OPTIONS,
  SFX_INTENSITY_OPTIONS,
  STATUS_BADGE_MAP,
  StudioDuration,
  StudioMode,
  TargetChannelKey,
  TRANSITION_STYLE_OPTIONS,
  VFX_DENSITY_OPTIONS,
  VIDEO_CATEGORY_OPTIONS,
} from './studio.types';

const INTERVAL_OPTIONS = [4, 6, 12, 24];

function formatScheduleLabel(item: AutomationConfig): string {
  if (item.scheduleType === 'daily') {
    return `Daily ${item.dailyTime || '18:00'}`;
  }
  if (item.scheduleType === 'interval') {
    return `Every ${item.intervalHours || 6}h`;
  }
  const times = Array.isArray(item.selectedTimes) ? item.selectedTimes : [];
  if (times.length === 0) return 'Selected Times';
  return times.length <= 2
    ? `Times: ${times.join(', ')}`
    : `Selected Times (${times.length})`;
}

export const StudioAutomationComponent: FC = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const { data: integrations = [] } = useIntegrationList();

  const connectedByChannel = useMemo(
    () => groupConnectedChannels(integrations),
    [integrations]
  );

  // Sub-menu navigation: Saved Automations | + New Automation | Recent Runs
  const [activeSubTab, setActiveSubTab] = useState<AutomationSubTab>('saved');
  const [editingId, setEditingId] = useState<string | number | null>(null);

  const [config, setConfig] = useState<AutomationConfig>(
    DEFAULT_AUTOMATION_CONFIG
  );
  const hasHydratedRef = useRef(false);

  const [saving, setSaving] = useState(false);
  const [runningNow, setRunningNow] = useState(false);
  const [runningCardId, setRunningCardId] = useState<string | number | null>(
    null
  );
  const [togglingCardId, setTogglingCardId] = useState<string | number | null>(
    null
  );
  const [deletingCardId, setDeletingCardId] = useState<string | number | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<
    string | number | null
  >(null);

  const [customNicheInput, setCustomNicheInput] = useState('');
  const [newTimeInput, setNewTimeInput] = useState('12:00');

  // Collapsible section states in Builder
  const [nichesOpen, setNichesOpen] = useState(true);
  const [styleSocialsOpen, setStyleSocialsOpen] = useState(true);
  const [productionSettingsOpen, setProductionSettingsOpen] = useState(true);
  const [activeSettingsTab, setActiveSettingsTab] =
    useState<AutomationSettingsTab>('scenes');
  const [scheduleOpen, setScheduleOpen] = useState(true);

  const fetchOptionalConfig = useCallback(
    async (path: string): Promise<AutomationConfig | undefined> => {
      try {
        const res = await fetch(path);
        if (!res.ok) return undefined;
        return (await res.json()) as AutomationConfig;
      } catch {
        return undefined;
      }
    },
    [fetch]
  );

  const fetchAutomationsList = useCallback(
    async (path: string): Promise<AutomationConfig[] | undefined> => {
      try {
        const res = await fetch(path);
        if (!res.ok) return undefined;
        const data = await res.json();
        if (Array.isArray(data)) return data as AutomationConfig[];
        if (Array.isArray(data?.automations)) {
          return data.automations as AutomationConfig[];
        }
        if (Array.isArray(data?.items)) {
          return data.items as AutomationConfig[];
        }
        if (Array.isArray(data?.data)) {
          return data.data as AutomationConfig[];
        }
        return undefined;
      } catch {
        return undefined;
      }
    },
    [fetch]
  );

  const { data: automationsList, mutate: mutateAutomations } = useSWR<
    AutomationConfig[] | undefined
  >('/studio/automations', fetchAutomationsList, {
    refreshInterval: 15000,
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  const { data: serverConfig, mutate: mutateConfig } = useSWR<
    AutomationConfig | undefined
  >('/studio/automation', fetchOptionalConfig, {
    refreshInterval: 15000,
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  // Hydrate builder config ONCE on initial load only — never wipe unsaved edits or post-save state
  useEffect(() => {
    if (hasHydratedRef.current) return;
    if (serverConfig) {
      hasHydratedRef.current = true;
      setConfig(normalizeAutomationConfig(serverConfig));
    }
  }, [serverConfig]);

  const savedAutomations = useMemo<AutomationConfig[]>(() => {
    if (Array.isArray(automationsList) && automationsList.length > 0) {
      return automationsList.map((item, idx) =>
        normalizeAutomationConfig({
          ...item,
          id: item.id ?? `auto-${idx}`,
          name: item.name || `Automation #${idx + 1}`,
        })
      );
    }
    if (serverConfig) {
      return [
        normalizeAutomationConfig({
          ...serverConfig,
          id: serverConfig.id ?? 'primary',
          name: serverConfig.name || 'Primary Automation Loop',
        }),
      ];
    }
    return [];
  }, [automationsList, serverConfig]);

  const allRuns = useMemo<AutomationRunItem[]>(() => {
    const map = new Map<string, AutomationRunItem>();
    for (const auto of savedAutomations) {
      for (const run of auto.runs || []) {
        const key = String(run.id);
        if (!map.has(key)) {
          map.set(key, {
            ...run,
            automationId: run.automationId ?? auto.id,
            automationName: run.automationName ?? auto.name,
          });
        }
      }
    }
    for (const run of serverConfig?.runs || []) {
      const key = String(run.id);
      if (!map.has(key)) {
        map.set(key, run);
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      const ta = Date.parse(a.startedAt || a.createdAt || '') || 0;
      const tb = Date.parse(b.startedAt || b.createdAt || '') || 0;
      return tb - ta;
    });
  }, [savedAutomations, serverConfig?.runs]);

  const handleStartNewAutomation = useCallback(() => {
    hasHydratedRef.current = true;
    setEditingId(null);
    setConfig({
      ...DEFAULT_AUTOMATION_CONFIG,
      name: '',
      niches: [],
      customNiches: [],
    });
    setActiveSubTab('builder');
  }, []);

  const handleEditAutomation = useCallback((item: AutomationConfig) => {
    hasHydratedRef.current = true;
    setEditingId(item.id ?? 'primary');
    setConfig(normalizeAutomationConfig(item));
    setActiveSubTab('builder');
  }, []);

  const triggerRunRequest = useCallback(
    async (target: AutomationConfig) => {
      const payload = {
        niches: target.niches,
        mode: target.mode,
        visualStyle: target.visualStyle,
        duration: target.duration,
        presetId: target.presetId,
        sceneCount: target.sceneCount,
        videoCategory: target.videoCategory,
        explodedDismantle: target.explodedDismantle,
        macroCutaways: target.macroCutaways,
        cameraEnergy: target.cameraEnergy,
        colorMood: target.colorMood,
        hudStyle: target.hudStyle,
        vfxDensity: target.vfxDensity,
        transitionStyle: target.transitionStyle,
        audioEnabled: target.audioEnabled,
        voiceoverEnabled: target.voiceoverEnabled,
        sfxEnabled: target.sfxEnabled,
        bgmEnabled: target.bgmEnabled,
        sfxIntensity: target.sfxIntensity,
        channels: target.channels,
        autoPost: target.autoPost,
      };

      const hasMultiId =
        target.id !== undefined &&
        target.id !== null &&
        target.id !== 'primary';

      let res: Response;
      if (hasMultiId) {
        res = await fetch(
          `/studio/automations/${encodeURIComponent(String(target.id))}/run`,
          {
            method: 'POST',
            body: JSON.stringify(payload),
          }
        );
        if (res.status === 404 || res.status === 405) {
          res = await fetch('/studio/automation/run', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
        }
      } else {
        res = await fetch('/studio/automation/run', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.message || data?.detail || `Run failed (${res.status})`
        );
      }
      return data;
    },
    [fetch]
  );

  const saveAutomation = useCallback(
    async (
      next: AutomationConfig,
      options?: { silent?: boolean; runAfter?: boolean }
    ): Promise<AutomationConfig | null> => {
      const payload: AutomationConfig & {
        selectedNiches?: string[];
        activeNiche?: string;
      } = {
        ...next,
        name: (next.name || '').trim() || 'Untitled Automation',
        selectedNiches: next.niches,
        ...(next.niches.length > 0 ? { activeNiche: next.niches[0] } : {}),
      };

      setSaving(true);
      try {
        const isPrimaryEdit = editingId === 'primary';
        const isExistingMulti = editingId !== null && !isPrimaryEdit;

        let res: Response;
        if (isExistingMulti) {
          res = await fetch(
            `/studio/automations/${encodeURIComponent(String(editingId))}`,
            {
              method: 'PUT',
              body: JSON.stringify(payload),
            }
          );
          if (res.status === 404 || res.status === 405) {
            res = await fetch('/studio/automation', {
              method: 'PUT',
              body: JSON.stringify(payload),
            });
          }
        } else if (isPrimaryEdit) {
          res = await fetch('/studio/automation', {
            method: 'PUT',
            body: JSON.stringify(payload),
          });
          if (res.status === 404 || res.status === 405) {
            res = await fetch('/studio/automation', {
              method: 'POST',
              body: JSON.stringify(payload),
            });
          }
        } else {
          res = await fetch('/studio/automations', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          if (res.status === 404 || res.status === 405) {
            res = await fetch('/studio/automation', {
              method: 'PUT',
              body: JSON.stringify(payload),
            });
            if (res.status === 404 || res.status === 405) {
              res = await fetch('/studio/automation', {
                method: 'POST',
                body: JSON.stringify(payload),
              });
            }
          }
        }

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.message || `Save failed (${res.status})`);
        }

        const rawJson = await res.json().catch(() => null);
        const rawRecord =
          rawJson && typeof rawJson === 'object'
            ? rawJson.automation ?? rawJson.data ?? rawJson
            : null;

        // Merge API response with payload so no local field (duration, presetId, channels, niches, etc.) is ever wiped
        const merged = normalizeAutomationConfig(rawRecord, payload);
        hasHydratedRef.current = true;
        setConfig(merged);

        // Update SWR caches cleanly without triggering a form reset
        if (Array.isArray(rawJson?.automations)) {
          await mutateAutomations(
            rawJson.automations.map((a: Record<string, any>) =>
              normalizeAutomationConfig(a)
            ),
            false
          );
        } else {
          await mutateAutomations((prev) => {
            if (!Array.isArray(prev)) return [merged];
            const targetId = merged.id ?? editingId;
            if (targetId === undefined || targetId === null) {
              return [merged, ...prev];
            }
            const exists = prev.some(
              (a) => String(a.id) === String(targetId)
            );
            return exists
              ? prev.map((a) =>
                  String(a.id) === String(targetId) ? merged : a
                )
              : [merged, ...prev];
          }, false);
        }

        await mutateConfig(merged, false);
        void mutateAutomations();

        if (!options?.silent) {
          toaster.show('Automation saved.', 'success');
          setEditingId(null);
          setActiveSubTab('saved');
        } else if (merged.id !== undefined && merged.id !== null) {
          setEditingId(merged.id);
        }

        if (options?.runAfter) {
          if (merged.niches.length === 0) {
            toaster.show('Select at least one niche before running.', 'warning');
          } else {
            setRunningNow(true);
            try {
              await triggerRunRequest(merged);
              await Promise.all([mutateAutomations(), mutateConfig()]);
              toaster.show(
                'Autonomous trend research & video run triggered!',
                'success'
              );
            } finally {
              setRunningNow(false);
            }
          }
        }

        return merged;
      } catch (err: any) {
        if (!options?.silent) {
          toaster.show(
            err?.message || 'Unable to save automation settings.',
            'warning'
          );
        }
        return null;
      } finally {
        setSaving(false);
      }
    },
    [
      editingId,
      fetch,
      mutateAutomations,
      mutateConfig,
      toaster,
      triggerRunRequest,
    ]
  );

  const handleToggleCardEnabled = useCallback(
    async (item: AutomationConfig, enabled: boolean) => {
      const cardId = item.id ?? 'primary';
      setTogglingCardId(cardId);
      const updated = normalizeAutomationConfig({ ...item, enabled }, item);

      try {
        let res: Response;
        if (cardId !== 'primary') {
          res = await fetch(
            `/studio/automations/${encodeURIComponent(String(cardId))}`,
            {
              method: 'PUT',
              body: JSON.stringify(updated),
            }
          );
          if (res.status === 404 || res.status === 405) {
            res = await fetch('/studio/automation', {
              method: 'PUT',
              body: JSON.stringify(updated),
            });
          }
        } else {
          res = await fetch('/studio/automation', {
            method: 'PUT',
            body: JSON.stringify(updated),
          });
        }

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.message || `Update failed (${res.status})`);
        }

        const rawJson = await res.json().catch(() => null);
        const rawRecord =
          rawJson && typeof rawJson === 'object'
            ? rawJson.automation ?? rawJson.data ?? rawJson
            : null;
        const merged = normalizeAutomationConfig(rawRecord, updated);

        await mutateAutomations((prev) => {
          if (!Array.isArray(prev)) return prev;
          return prev.map((a) =>
            String(a.id) === String(cardId) ? merged : a
          );
        }, false);

        if (cardId === 'primary') {
          await mutateConfig(merged, false);
        }
        if (editingId !== null && String(editingId) === String(cardId)) {
          setConfig((prev) => ({ ...prev, enabled: merged.enabled }));
        }

        toaster.show(
          enabled ? 'Automation activated.' : 'Automation paused.',
          'success'
        );
      } catch (err: any) {
        toaster.show(
          err?.message || 'Unable to update automation status.',
          'warning'
        );
      } finally {
        setTogglingCardId(null);
      }
    },
    [editingId, fetch, mutateAutomations, mutateConfig, toaster]
  );

  const handleRunCardNow = useCallback(
    async (item: AutomationConfig) => {
      if (item.niches.length === 0) {
        toaster.show('Select at least one niche before running.', 'warning');
        return;
      }
      const cardId = item.id ?? 'primary';
      setRunningCardId(cardId);
      try {
        await triggerRunRequest(item);
        await Promise.all([mutateAutomations(), mutateConfig()]);
        toaster.show(
          `Run triggered for "${item.name || 'Automation'}"!`,
          'success'
        );
      } catch (err: any) {
        toaster.show(
          err?.message || 'Failed to trigger automation run.',
          'warning'
        );
      } finally {
        setRunningCardId(null);
      }
    },
    [mutateAutomations, mutateConfig, toaster, triggerRunRequest]
  );

  const handleDeleteCard = useCallback(
    async (item: AutomationConfig) => {
      const cardId = item.id;
      if (cardId === undefined || cardId === null) {
        setConfirmDeleteId(null);
        return;
      }

      setDeletingCardId(cardId);
      try {
        if (cardId === 'primary') {
          const res = await fetch('/studio/automation', {
            method: 'PUT',
            body: JSON.stringify({ enabled: false }),
          });
          if (!res.ok) {
            throw new Error(`Disable failed (${res.status})`);
          }
          await mutateConfig(undefined, true);
          setConfirmDeleteId(null);
          toaster.show('Primary automation disabled.', 'success');
          return;
        }
        const res = await fetch(
          `/studio/automations/${encodeURIComponent(String(cardId))}`,
          { method: 'DELETE' }
        );
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.message || `Delete failed (${res.status})`);
        }

        await mutateAutomations((prev) => {
          if (!Array.isArray(prev)) return prev;
          return prev.filter((a) => String(a.id) !== String(cardId));
        }, false);

        if (editingId !== null && String(editingId) === String(cardId)) {
          setEditingId(null);
        }
        setConfirmDeleteId(null);
        toaster.show('Automation deleted.', 'success');
      } catch (err: any) {
        toaster.show(
          err?.message || 'Failed to delete automation.',
          'warning'
        );
      } finally {
        setDeletingCardId(null);
      }
    },
    [editingId, fetch, mutateAutomations, toaster]
  );

  const handleApplyProductionPreset = useCallback(
    (preset: ProductionPreset) => {
      setConfig((prev) => ({
        ...prev,
        presetId: preset.id,
        mode: preset.mode,
        visualStyle: preset.visualStyle,
        duration: preset.duration,
        sceneCount: preset.sceneCount,
        videoCategory: preset.videoCategory,
        explodedDismantle: preset.explodedDismantle,
        macroCutaways: preset.macroCutaways,
        cameraEnergy: preset.cameraEnergy,
        colorMood: preset.colorMood,
        hudStyle: preset.hudStyle,
        vfxDensity: preset.vfxDensity,
        transitionStyle: preset.transitionStyle,
        sfxIntensity: preset.sfxIntensity,
      }));
    },
    []
  );

  const toggleNiche = useCallback((niche: string) => {
    setConfig((prev) => {
      const exists = prev.niches.includes(niche);
      return {
        ...prev,
        niches: exists
          ? prev.niches.filter((n) => n !== niche)
          : [...prev.niches, niche],
      };
    });
  }, []);

  const handleAddCustomNiche = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = customNicheInput.trim();
      if (!trimmed) return;
      if (
        DEFAULT_AUTOMATION_NICHES.includes(trimmed) ||
        config.customNiches.includes(trimmed)
      ) {
        toaster.show('Niche already exists.', 'warning');
        return;
      }
      setConfig((prev) => ({
        ...prev,
        customNiches: [...prev.customNiches, trimmed],
        niches: [...prev.niches, trimmed],
      }));
      setCustomNicheInput('');
    },
    [customNicheInput, config.customNiches, toaster]
  );

  const handleDeleteCustomNiche = useCallback((niche: string) => {
    setConfig((prev) => ({
      ...prev,
      customNiches: prev.customNiches.filter((n) => n !== niche),
      niches: prev.niches.filter((n) => n !== niche),
    }));
  }, []);

  const toggleChannel = useCallback((key: TargetChannelKey) => {
    setConfig((prev) => {
      const exists = prev.channels.includes(key);
      return {
        ...prev,
        channels: exists
          ? prev.channels.filter((c) => c !== key)
          : [...prev.channels, key],
      };
    });
  }, []);

  const handleAddTimeSlot = useCallback(() => {
    const val = newTimeInput.trim();
    if (!val || config.selectedTimes.includes(val)) return;
    setConfig((prev) => ({
      ...prev,
      selectedTimes: [...prev.selectedTimes, val].sort(),
    }));
  }, [newTimeInput, config.selectedTimes]);

  const handleRemoveTimeSlot = useCallback((time: string) => {
    setConfig((prev) => ({
      ...prev,
      selectedTimes: prev.selectedTimes.filter((t) => t !== time),
    }));
  }, []);

  const allNiches = useMemo(
    () => [...DEFAULT_AUTOMATION_NICHES, ...config.customNiches],
    [config.customNiches]
  );

  const activeVisualStyles = useMemo(
    () => getVisualStylesForMode(config.mode),
    [config.mode]
  );

  const audioSummaryLabel = useMemo(() => {
    if (!config.audioEnabled) return 'Silent / No Audio';
    const parts: string[] = [];
    if (config.voiceoverEnabled) parts.push('VO');
    if (config.sfxEnabled) parts.push(`SFX (${config.sfxIntensity})`);
    if (config.bgmEnabled) parts.push('BGM');
    return parts.length > 0 ? parts.join(' • ') : 'Audio ON (Muted)';
  }, [
    config.audioEnabled,
    config.voiceoverEnabled,
    config.sfxEnabled,
    config.bgmEnabled,
    config.sfxIntensity,
  ]);

  const builderTitle = editingId
    ? `Editing: ${config.name?.trim() || 'Automation'}`
    : 'New Automation';

  return (
    <div className="bg-newBgColorInner p-[20px] mobile:p-[12px] flex flex-1 flex-col gap-[16px] min-w-0 pb-[72px]">
      {/* CLEAN HEADER: Saved Automations | Recent Runs + "+ Add Automation" (hidden when inside Builder) */}
      {activeSubTab !== 'builder' && (
        <div className="rounded-[12px] bg-newTableHeader border border-newTableBorder p-[12px] flex flex-wrap items-center justify-between gap-[10px]">
          <div className="flex flex-wrap items-center gap-[6px]">
            <button
              type="button"
              onClick={() => setActiveSubTab('saved')}
              className={clsx(
                'h-[34px] px-[14px] rounded-[8px] text-[12px] font-[600] transition-colors cursor-pointer inline-flex items-center gap-[7px]',
                activeSubTab === 'saved'
                  ? 'bg-[#612bd3]/25 border border-[#fc69ff]/60 text-newTextColor'
                  : 'bg-newBgColorInner border border-newTableBorder text-textItemBlur hover:text-newTextColor'
              )}
            >
              <span>Saved Automations</span>
              <span className="text-[10px] font-mono px-[6px] py-[1px] rounded-full bg-black/30 text-textItemBlur">
                {savedAutomations.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('runs')}
              className={clsx(
                'h-[34px] px-[14px] rounded-[8px] text-[12px] font-[600] transition-colors cursor-pointer inline-flex items-center gap-[7px]',
                activeSubTab === 'runs'
                  ? 'bg-[#612bd3]/25 border border-[#fc69ff]/60 text-newTextColor'
                  : 'bg-newBgColorInner border border-newTableBorder text-textItemBlur hover:text-newTextColor'
              )}
            >
              <span>Recent Runs</span>
              <span className="text-[10px] font-mono px-[6px] py-[1px] rounded-full bg-black/30 text-textItemBlur">
                {allRuns.length}
              </span>
            </button>
          </div>

          <Button
            type="button"
            onClick={handleStartNewAutomation}
            className="rounded-[8px] !bg-btnPrimary text-white text-[12px] font-[600] !h-[34px] !px-[14px]"
          >
            + Add Automation
          </Button>
        </div>
      )}

      {/* TAB 1: SAVED AUTOMATIONS */}
      {activeSubTab === 'saved' && (
        <section className="flex flex-col gap-[12px]">
          {savedAutomations.length === 0 ? (
            <div className="rounded-[12px] bg-newTableHeader border border-newTableBorder p-[36px] text-center flex flex-col items-center gap-[12px]">
              <h2 className="text-[15px] font-[600] text-newTextColor">
                No Saved Automations Yet
              </h2>
              <p className="text-[12px] text-textItemBlur max-w-[440px]">
                Create an autonomous loop to research trending topics in your niches, render 9:16 videos, and auto-post on schedule.
              </p>
              <Button
                type="button"
                onClick={handleStartNewAutomation}
                className="rounded-[8px] !bg-btnPrimary text-white text-[12px] font-[600] !h-[36px] !px-[16px]"
              >
                + Add Automation
              </Button>
            </div>
          ) : (
            <div className="rounded-[12px] bg-newTableHeader border border-newTableBorder overflow-hidden divide-y divide-newTableBorder">
              {/* List Header */}
              <div className="hidden lg:grid lg:grid-cols-[minmax(220px,2fr)_minmax(180px,1.5fr)_minmax(170px,1.2fr)_auto] items-center gap-[12px] px-[16px] py-[10px] bg-newBgColorInner/60 text-[11px] font-[600] uppercase tracking-wider text-textItemBlur">
                <span>Automation</span>
                <span>Niches & Channels</span>
                <span>Schedule & Next Run</span>
                <span className="text-right">Actions</span>
              </div>

              {savedAutomations.map((item) => {
                const cardId = item.id ?? 'primary';
                const presetObj = item.presetId
                  ? PRODUCTION_PRESETS.find((p) => p.id === item.presetId)
                  : null;
                const styleLabel =
                  getVisualStylesForMode(item.mode).find(
                    (s) => s.id === item.visualStyle
                  )?.label || item.visualStyle;
                const isRunning = runningCardId === cardId;
                const isToggling = togglingCardId === cardId;
                const isDeleting = deletingCardId === cardId;
                const isConfirmingDelete = confirmDeleteId === cardId;

                return (
                  <div
                    key={String(cardId)}
                    className="grid grid-cols-1 lg:grid-cols-[minmax(220px,2fr)_minmax(180px,1.5fr)_minmax(170px,1.2fr)_auto] items-center gap-[12px] px-[16px] py-[12px] hover:bg-boxHover/40 transition-colors"
                  >
                    {/* Column 1: Toggle + Name + Style */}
                    <div className="flex items-center gap-[12px] min-w-0">
                      <Slider
                        value={item.enabled ? 'on' : 'off'}
                        fill={true}
                        label={item.name || 'Toggle Automation'}
                        onChange={(val) => {
                          if (!isToggling) {
                            void handleToggleCardEnabled(item, val === 'on');
                          }
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-[8px] flex-wrap">
                          <span className="text-[14px] font-[600] text-newTextColor truncate">
                            {item.name || 'Untitled Automation'}
                          </span>
                          <span
                            className={clsx(
                              'inline-flex items-center gap-[4px] px-[7px] py-[1px] rounded-full text-[10px] font-[600] border',
                              item.enabled
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                : 'bg-zinc-500/15 border-zinc-500/30 text-zinc-300'
                            )}
                          >
                            <span
                              className={clsx(
                                'w-[5px] h-[5px] rounded-full',
                                item.enabled
                                  ? 'bg-emerald-400 animate-pulse'
                                  : 'bg-zinc-400'
                              )}
                            />
                            {item.enabled ? 'ON' : 'OFF'}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[#fc69ff] truncate mt-[2px]">
                          {item.mode.toUpperCase()} • {styleLabel}
                          {presetObj ? ` • ${presetObj.badge}` : ' • Custom'}
                          {` • ${item.duration}`}
                        </div>
                      </div>
                    </div>

                    {/* Column 2: Niches & Channels */}
                    <div className="flex flex-wrap items-center gap-[6px] min-w-0">
                      {item.niches.length === 0 ? (
                        <span className="text-[11px] text-zinc-500">
                          No niches
                        </span>
                      ) : (
                        item.niches.slice(0, 3).map((niche) => (
                          <span
                            key={niche}
                            className="px-[8px] py-[2px] rounded-full bg-newBgColorInner border border-newTableBorder text-[11px] text-newTextColor truncate max-w-[140px]"
                          >
                            {niche}
                          </span>
                        ))
                      )}
                      {item.niches.length > 3 && (
                        <span className="text-[11px] text-textItemBlur">
                          +{item.niches.length - 3}
                        </span>
                      )}
                      {item.channels.length > 0 && (
                        <div className="flex items-center gap-[4px] ml-[4px]">
                          {item.channels.map((chKey) => (
                            <PlatformIcon
                              key={chKey}
                              identifier={chKey}
                              size={15}
                              iconClassName="w-[15px] h-[15px] rounded-full"
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Column 3: Schedule + Next/Last */}
                    <div className="flex flex-col gap-[2px] text-[11px] text-textItemBlur min-w-0">
                      <span className="text-newTextColor font-[500] truncate">
                        {formatScheduleLabel(item)}
                      </span>
                      <span className="truncate">
                        Next:{' '}
                        <strong className="text-newTextColor">
                          {item.nextRunAt
                            ? formatDateTimeDisplay(item.nextRunAt)
                            : '—'}
                        </strong>
                        {' • '}Last:{' '}
                        <strong className="text-newTextColor">
                          {item.lastRunAt
                            ? formatDateTimeDisplay(item.lastRunAt)
                            : 'Never'}
                        </strong>
                      </span>
                    </div>

                    {/* Column 4: Actions */}
                    <div className="flex items-center lg:justify-end gap-[6px]">
                      <Button
                        type="button"
                        loading={isRunning}
                        onClick={() => void handleRunCardNow(item)}
                        secondary={true}
                        className="rounded-[8px] border border-btnPrimary/50 bg-btnPrimary/15 text-newTextColor text-[11.5px] font-[600] !h-[30px] !px-[10px] hover:bg-btnPrimary/25"
                      >
                        Run Now
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handleEditAutomation(item)}
                        secondary={true}
                        className="rounded-[8px] border border-newTableBorder bg-newBgColorInner text-newTextColor text-[11.5px] font-[600] !h-[30px] !px-[10px] hover:bg-boxHover"
                      >
                        Edit
                      </Button>
                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-[4px]">
                          <Button
                            type="button"
                            loading={isDeleting}
                            onClick={() => void handleDeleteCard(item)}
                            className="rounded-[8px] !bg-red-600 text-white text-[11px] font-[600] !h-[30px] !px-[9px]"
                          >
                            Confirm
                          </Button>
                          <Button
                            type="button"
                            secondary={true}
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-[8px] border border-newTableBorder bg-newBgColorInner text-textItemBlur text-[11px] font-[600] !h-[30px] !px-[9px]"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          secondary={true}
                          onClick={() => setConfirmDeleteId(cardId)}
                          className="rounded-[8px] border border-red-500/30 bg-red-500/10 text-red-300 text-[11.5px] font-[600] !h-[30px] !px-[10px] hover:bg-red-500/20"
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: + ADD AUTOMATION / EDITING <NAME> */}
      {activeSubTab === 'builder' && (
        <>
          {/* BUILDER HEADER & SAVE BAR */}
          <section className="rounded-[12px] bg-newTableHeader border border-newTableBorder p-[18px] flex flex-col gap-[14px]">
            <div className="flex flex-wrap items-center justify-between gap-[12px]">
              <div className="flex items-center gap-[12px] min-w-0">
                <Button
                  type="button"
                  secondary={true}
                  onClick={() => setActiveSubTab('saved')}
                  className="rounded-[8px] border border-newTableBorder bg-newBgColorInner text-newTextColor text-[12px] font-[600] !h-[34px] !px-[12px] hover:bg-boxHover shrink-0"
                >
                  ← Back to Automations
                </Button>
                <Slider
                  value={config.enabled ? 'on' : 'off'}
                  fill={true}
                  label="Automation Active"
                  onChange={(val) =>
                    setConfig((prev) => ({
                      ...prev,
                      enabled: val === 'on',
                    }))
                  }
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-[8px]">
                    <h1 className="text-[16px] font-[600] text-newTextColor truncate">
                      {builderTitle}
                    </h1>
                    <span
                      className={clsx(
                        'inline-flex items-center gap-[5px] px-[8px] py-[2px] rounded-full text-[10px] font-[600] border',
                        config.enabled
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                          : 'bg-zinc-500/15 border-zinc-500/30 text-zinc-300'
                      )}
                    >
                      <span
                        className={clsx(
                          'w-[6px] h-[6px] rounded-full',
                          config.enabled
                            ? 'bg-emerald-400 animate-pulse'
                            : 'bg-zinc-400'
                        )}
                      />
                      {config.enabled ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <p className="text-[12px] text-textItemBlur mt-[2px]">
                    Researches trending topics in your niches, renders 9:16 videos, and auto-posts on schedule.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-[8px]">

                <Button
                  type="button"
                  loading={saving || runningNow}
                  onClick={() =>
                    void saveAutomation(config, { runAfter: true })
                  }
                  secondary={true}
                  className="rounded-[8px] border border-btnPrimary/50 bg-btnPrimary/15 text-newTextColor text-[12px] font-[600] !h-[36px] !px-[14px] hover:bg-btnPrimary/25"
                >
                  Save &amp; Run Now
                </Button>

                <Button
                  type="button"
                  loading={saving && !runningNow}
                  onClick={() => void saveAutomation(config)}
                  className="rounded-[8px] !bg-btnPrimary text-white text-[12px] font-[600] !h-[36px] !px-[18px]"
                >
                  Save Automation
                </Button>
              </div>
            </div>

            {/* AUTOMATION NAME INPUT */}
            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="automation-name-input"
                className="text-[12px] font-[600] text-newTextColor"
              >
                Automation Name
              </label>
              <input
                id="automation-name-input"
                type="text"
                value={config.name ?? ''}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Daily Tech & Aerospace 3D"
                className="w-full h-[38px] px-[12px] rounded-[8px] bg-newBgColorInner border border-newTableBorder text-[13px] text-newTextColor placeholder:text-textItemBlur focus:border-btnPrimary"
              />
            </div>
          </section>

          {/* 1. TARGET NICHES */}
          <section className="rounded-[12px] bg-newTableHeader border border-newTableBorder overflow-hidden">
            <button
              type="button"
              onClick={() => setNichesOpen((p) => !p)}
              className="w-full px-[18px] py-[14px] flex items-center justify-between gap-[10px] hover:bg-boxHover/30 transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-[10px]">
                <h2 className="text-[14px] font-[600] text-newTextColor">
                  Target Niches
                </h2>
                <span className="text-[11px] font-mono px-[7px] py-[1px] rounded-full bg-newBgColorInner border border-newTableBorder text-textItemBlur">
                  {config.niches.length} selected
                </span>
              </div>
              <span className="text-[12px] text-textItemBlur">
                {nichesOpen ? 'Collapse' : 'Expand'}
              </span>
            </button>

            {nichesOpen && (
              <div className="px-[18px] pb-[18px] pt-[4px] border-t border-newTableBorder flex flex-col gap-[14px]">
                <div className="flex flex-wrap gap-[8px] pt-[10px]">
                  {allNiches.map((niche) => {
                    const selected = config.niches.includes(niche);
                    const isCustom = config.customNiches.includes(niche);
                    return (
                      <div
                        key={niche}
                        className={clsx(
                          'inline-flex items-center gap-[6px] h-[34px] px-[12px] rounded-full border text-[12px] font-[600] transition-colors',
                          selected
                            ? 'bg-btnPrimary/20 border-btnPrimary text-newTextColor'
                            : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor'
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => toggleNiche(niche)}
                          className="cursor-pointer"
                        >
                          {niche}
                        </button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomNiche(niche)}
                            aria-label={`Remove ${niche}`}
                            className="text-textItemBlur hover:text-red-300 ml-[2px] cursor-pointer text-[14px] leading-none"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleAddCustomNiche}
                  className="flex flex-wrap gap-[8px]"
                >
                  <input
                    type="text"
                    value={customNicheInput}
                    onChange={(e) => setCustomNicheInput(e.target.value)}
                    placeholder="Add custom niche (e.g. Electric Vehicles, Quantum Computing)"
                    className="flex-1 min-w-[220px] h-[36px] px-[12px] rounded-[8px] bg-newBgColorInner border border-newTableBorder text-[12px] text-newTextColor placeholder:text-textItemBlur focus:border-btnPrimary"
                  />
                  <Button
                    type="submit"
                    secondary={true}
                    className="rounded-[8px] border border-newTableBorder bg-newBgColorInner text-newTextColor text-[12px] font-[600] !h-[36px] !px-[14px] hover:bg-boxHover"
                  >
                    + Add Niche
                  </Button>
                </form>
              </div>
            )}
          </section>

          {/* 2. ONE-CLICK PRODUCTION PACKAGES */}
          <section className="rounded-[12px] bg-newTableHeader border border-newTableBorder p-[14px] flex flex-col gap-[10px]">
            <div className="flex items-center justify-between gap-[10px]">
              <div className="flex items-center gap-[8px]">
                <h2 className="text-[12px] font-[600] uppercase tracking-wider text-textItemBlur">
                  Production Packages
                </h2>
                <span className="text-[10px] font-mono px-[8px] py-[1px] rounded-full bg-[#612bd3]/20 border border-[#612bd3]/40 text-[#fc69ff]">
                  {config.presetId
                    ? PRODUCTION_PRESETS.find((p) => p.id === config.presetId)
                        ?.badge || 'Preset'
                    : 'Custom'}
                </span>
              </div>
              <span className="text-[11px] text-textItemBlur mobile:hidden">
                1-click fills scenes, style, camera, HUD, VFX &amp; audio
              </span>
            </div>

            <div className="grid grid-cols-5 tablet:grid-cols-2 mobile:grid-cols-1 gap-[8px]">
              {PRODUCTION_PRESETS.map((preset) => {
                const active = config.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleApplyProductionPreset(preset)}
                    title={preset.description}
                    className={clsx(
                      'px-[10px] py-[8px] rounded-[9px] border text-left transition-all cursor-pointer flex flex-col gap-[3px] min-w-0',
                      active
                        ? 'bg-[#612bd3]/20 border-[#fc69ff] ring-1 ring-[#612bd3] text-newTextColor shadow-sm shadow-[#612bd3]/30'
                        : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor hover:border-white/20'
                    )}
                  >
                    <span className="text-[11.5px] font-[600] leading-tight truncate">
                      {preset.label}
                    </span>
                    <span
                      className={clsx(
                        'text-[10px] font-mono truncate',
                        active ? 'text-[#fc69ff]' : 'opacity-70'
                      )}
                    >
                      {preset.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. VIDEO STYLE & CHANNELS */}
          <section className="rounded-[12px] bg-newTableHeader border border-newTableBorder overflow-hidden">
            <button
              type="button"
              onClick={() => setStyleSocialsOpen((p) => !p)}
              className="w-full px-[18px] py-[14px] flex items-center justify-between gap-[10px] hover:bg-boxHover/30 transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-[10px]">
                <h2 className="text-[14px] font-[600] text-newTextColor">
                  Video Style &amp; Channels
                </h2>
                <span className="text-[11px] font-mono px-[7px] py-[1px] rounded-full bg-newBgColorInner border border-newTableBorder text-textItemBlur">
                  {config.mode.toUpperCase()} • {config.channels.length} channels
                </span>
              </div>
              <span className="text-[12px] text-textItemBlur">
                {styleSocialsOpen ? 'Collapse' : 'Expand'}
              </span>
            </button>

            {styleSocialsOpen && (
              <div className="px-[18px] pb-[18px] pt-[14px] border-t border-newTableBorder grid grid-cols-12 tablet:grid-cols-1 gap-[18px]">
                {/* Video Style */}
                <div className="col-span-6 tablet:col-span-1 flex flex-col gap-[12px]">
                  <div className="flex flex-col gap-[8px]">
                    <span className="text-[12px] font-[600] text-newTextColor">
                      Video Mode
                    </span>
                    <div className="grid grid-cols-2 gap-[10px]">
                      {MODE_OPTIONS.map((opt) => {
                        const active = config.mode === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              setConfig((prev) => {
                                const nextMode = opt.value as StudioMode;
                                const validForMode =
                                  getVisualStylesForMode(nextMode);
                                const nextStyle = validForMode.some(
                                  (s) => s.id === prev.visualStyle
                                )
                                  ? prev.visualStyle
                                  : getDefaultVisualStyle(nextMode);
                                return {
                                  ...prev,
                                  presetId: null,
                                  mode: nextMode,
                                  visualStyle: nextStyle,
                                };
                              })
                            }
                            className={clsx(
                              'p-[12px] rounded-[10px] border text-left transition-colors cursor-pointer flex flex-col gap-[4px]',
                              active
                                ? 'bg-btnPrimary/15 border-btnPrimary text-newTextColor'
                                : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor'
                            )}
                          >
                            <span className="text-[13px] font-[600]">
                              {opt.title}
                            </span>
                            <span className="text-[11px] opacity-80 line-clamp-2">
                              {opt.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Visual Render Style */}
                  <div className="flex flex-col gap-[8px]">
                    <div className="flex items-center justify-between gap-[8px]">
                      <span className="text-[12px] font-[600] text-newTextColor">
                        Visual Style
                      </span>
                      <span className="text-[10px] font-mono px-[7px] py-[1px] rounded-full bg-[#612bd3]/20 border border-[#612bd3]/40 text-[#fc69ff]">
                        {config.mode.toUpperCase()}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {activeVisualStyles.map((style) => {
                        const active = config.visualStyle === style.id;
                        return (
                          <button
                            key={style.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              setConfig((prev) => ({
                                ...prev,
                                presetId: null,
                                visualStyle: style.id,
                              }))
                            }
                            className={clsx(
                              'p-2.5 rounded-[10px] border text-left transition-all cursor-pointer flex flex-col gap-[3px]',
                              active
                                ? 'bg-[#612bd3]/20 border-[#fc69ff] ring-1 ring-[#612bd3] text-newTextColor shadow-sm shadow-[#612bd3]/30'
                                : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor hover:border-white/20'
                            )}
                          >
                            <img
                              src={`/styles/${style.id}.png`}
                              alt={style.label}
                              className="w-full h-20 object-cover rounded-lg mb-2 border border-white/10"
                            />
                            <div className="flex items-center justify-between gap-[6px]">
                              <span className="text-[12px] font-[600] truncate">
                                {style.label}
                              </span>
                              {active ? (
                                <span className="text-[9px] font-[600] uppercase tracking-wider px-[5px] py-[1px] rounded bg-[#fc69ff]/20 text-[#fc69ff] border border-[#fc69ff]/40 shrink-0">
                                  Active
                                </span>
                              ) : (
                                <span className="w-[6px] h-[6px] rounded-full bg-zinc-600 shrink-0" />
                              )}
                            </div>
                            <span className="text-[10px] opacity-75 line-clamp-2">
                              {style.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Channels */}
                <div className="col-span-6 tablet:col-span-1 flex flex-col gap-[8px]">
                  <span className="text-[12px] font-[600] text-newTextColor">
                    Channels
                  </span>
                  <div className="flex flex-col gap-[8px]">
                    {CHANNEL_OPTIONS.map((ch) => {
                      const checked = config.channels.includes(ch.key);
                      const connectedCount = (connectedByChannel[ch.key] || [])
                        .length;
                      return (
                        <label
                          key={ch.key}
                          className={clsx(
                            'px-[12px] py-[9px] rounded-[9px] border flex items-center justify-between gap-[10px] cursor-pointer transition-colors',
                            checked
                              ? 'bg-btnPrimary/15 border-btnPrimary text-newTextColor'
                              : 'bg-newBgColorInner border-newTableBorder text-textItemBlur'
                          )}
                        >
                          <div className="flex items-center gap-[9px]">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleChannel(ch.key)}
                              className="accent-btnPrimary cursor-pointer"
                            />
                            <PlatformIcon
                              identifier={ch.key}
                              size={18}
                              iconClassName="w-[18px] h-[18px] rounded-full shrink-0"
                            />
                            <span className="text-[12px] font-[600]">
                              {ch.label}
                            </span>
                          </div>
                          <span
                            className={clsx(
                              'text-[10px] font-[600] px-[7px] py-[1px] rounded-full border',
                              connectedCount > 0
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                : 'bg-zinc-500/15 border-zinc-500/30 text-zinc-400'
                            )}
                          >
                            {connectedCount > 0
                              ? `Connected (${connectedCount})`
                              : 'Not connected'}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 4. TABBED SETTINGS MENU (Scenes & Story | Cinematography & VFX | Audio & SFX Mix) */}
          <section className="rounded-[12px] bg-newTableHeader border border-newTableBorder overflow-hidden">
            <button
              type="button"
              onClick={() => setProductionSettingsOpen((p) => !p)}
              className="w-full px-[18px] py-[14px] flex items-center justify-between gap-[10px] hover:bg-boxHover/30 transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-[10px] flex-wrap">
                <h2 className="text-[14px] font-[600] text-newTextColor">
                  Production Settings
                </h2>
                <span className="text-[11px] font-mono px-[8px] py-[1px] rounded-full bg-newBgColorInner border border-newTableBorder text-textItemBlur">
                  {config.duration} •{' '}
                  {config.sceneCount === 'auto'
                    ? 'Auto scenes'
                    : `${config.sceneCount} scenes`}{' '}
                  • {formatSecondsPerScene(config.duration, config.sceneCount)}
                </span>
                <span
                  className={clsx(
                    'text-[11px] font-mono px-[8px] py-[1px] rounded-full border',
                    config.audioEnabled
                      ? 'bg-[#612bd3]/20 border-[#612bd3]/50 text-[#fc69ff]'
                      : 'bg-zinc-500/15 border-zinc-500/30 text-zinc-400'
                  )}
                >
                  {audioSummaryLabel}
                </span>
              </div>
              <span className="text-[12px] text-textItemBlur">
                {productionSettingsOpen ? 'Collapse' : 'Expand'}
              </span>
            </button>

            {productionSettingsOpen && (
              <div className="border-t border-newTableBorder flex flex-col">
                <div className="px-[18px] pt-[10px] border-b border-newTableBorder flex flex-wrap items-center gap-[6px] bg-newBgColorInner/40">
                  {(
                    [
                      { key: 'scenes', label: 'Scenes & Story' },
                      {
                        key: 'cinematography',
                        label: 'Cinematography & VFX',
                      },
                      { key: 'audio', label: 'Audio & SFX Mix' },
                    ] as { key: AutomationSettingsTab; label: string }[]
                  ).map((tab) => {
                    const active = activeSettingsTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setActiveSettingsTab(tab.key)}
                        className={clsx(
                          'px-[12px] py-[8px] text-[12px] font-[600] rounded-t-[8px] border-b-2 transition-colors cursor-pointer',
                          active
                            ? 'border-[#fc69ff] text-newTextColor bg-newTableHeader'
                            : 'border-transparent text-textItemBlur hover:text-newTextColor'
                        )}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="px-[18px] pb-[18px] pt-[14px] flex flex-col gap-[14px]">
                  {activeSettingsTab === 'scenes' && (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-[10px]">
                        <span className="text-[12px] font-[600] text-newTextColor">
                          Target Duration
                        </span>
                        <div className="inline-flex p-[2px] rounded-[8px] bg-newBgColorInner border border-newTableBorder gap-[2px]">
                          {(['15s', '30s', '60s'] as StudioDuration[]).map(
                            (d) => {
                              const active = config.duration === d;
                              return (
                                <button
                                  key={d}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() =>
                                    setConfig((prev) => ({
                                      ...prev,
                                      presetId: null,
                                      duration: d,
                                    }))
                                  }
                                  className={clsx(
                                    'h-[28px] px-[10px] rounded-[6px] text-[11px] font-mono font-[600] transition-colors cursor-pointer',
                                    active
                                      ? 'bg-[#612bd3]/30 text-[#fc69ff] border border-[#612bd3]/60'
                                      : 'text-textItemBlur hover:text-newTextColor border border-transparent'
                                  )}
                                >
                                  {d}
                                </button>
                              );
                            }
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-[8px]">
                        <div className="flex items-center justify-between gap-[8px]">
                          <span className="text-[12px] font-[600] text-newTextColor">
                            Scenes Count
                          </span>
                          <span className="text-[11px] font-mono px-[8px] py-[1px] rounded-full bg-[#612bd3]/20 border border-[#612bd3]/40 text-[#fc69ff]">
                            {formatSecondsPerScene(
                              config.duration,
                              config.sceneCount
                            )}
                          </span>
                        </div>
                        <div className="grid grid-cols-7 tablet:grid-cols-4 mobile:grid-cols-4 gap-[6px]">
                          {SCENE_COUNT_OPTIONS.map((opt) => {
                            const active = config.sceneCount === opt;
                            return (
                              <button
                                key={String(opt)}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  setConfig((prev) => ({
                                    ...prev,
                                    presetId: null,
                                    sceneCount: opt,
                                  }))
                                }
                                className={clsx(
                                  'py-[7px] px-[8px] rounded-[8px] border text-center transition-colors cursor-pointer flex flex-col items-center gap-[2px]',
                                  active
                                    ? 'bg-[#612bd3]/25 border-[#fc69ff] text-newTextColor'
                                    : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor'
                                )}
                              >
                                <span className="text-[12px] font-mono font-[600] capitalize">
                                  {opt === 'auto' ? 'Auto' : opt}
                                </span>
                                <span className="text-[9.5px] font-mono opacity-75">
                                  {opt === 'auto'
                                    ? 'Smart'
                                    : formatSecondsPerScene(
                                        config.duration,
                                        opt
                                      ).replace('/scene', '')}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-col gap-[8px]">
                        <span className="text-[12px] font-[600] text-newTextColor">
                          Video Format
                        </span>
                        <div className="grid grid-cols-2 mobile:grid-cols-1 gap-[8px]">
                          {VIDEO_CATEGORY_OPTIONS.map((cat) => {
                            const active = config.videoCategory === cat.value;
                            return (
                              <button
                                key={cat.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  setConfig((prev) => ({
                                    ...prev,
                                    presetId: null,
                                    videoCategory: cat.value,
                                  }))
                                }
                                className={clsx(
                                  'p-[10px] rounded-[9px] border text-left transition-colors cursor-pointer flex flex-col gap-[2px]',
                                  active
                                    ? 'bg-[#612bd3]/20 border-[#fc69ff] text-newTextColor'
                                    : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor'
                                )}
                              >
                                <span className="text-[12px] font-[600]">
                                  {cat.label}
                                </span>
                                <span className="text-[10.5px] opacity-75 line-clamp-1">
                                  {cat.description}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 mobile:grid-cols-1 gap-[10px]">
                        <div className="flex items-center justify-between gap-[10px] px-[12px] py-[9px] rounded-[9px] bg-newBgColorInner border border-newTableBorder">
                          <span className="text-[12px] font-[600] text-newTextColor">
                            Exploded / Dismantle Views
                          </span>
                          <Slider
                            value={config.explodedDismantle ? 'on' : 'off'}
                            fill={true}
                            label="Exploded / Dismantle Views"
                            onChange={(val) =>
                              setConfig((prev) => ({
                                ...prev,
                                presetId: null,
                                explodedDismantle: val === 'on',
                              }))
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between gap-[10px] px-[12px] py-[9px] rounded-[9px] bg-newBgColorInner border border-newTableBorder">
                          <span className="text-[12px] font-[600] text-newTextColor">
                            Macro Cutaways &amp; Callouts
                          </span>
                          <Slider
                            value={config.macroCutaways ? 'on' : 'off'}
                            fill={true}
                            label="Macro Cutaways & Callouts"
                            onChange={(val) =>
                              setConfig((prev) => ({
                                ...prev,
                                presetId: null,
                                macroCutaways: val === 'on',
                              }))
                            }
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {activeSettingsTab === 'cinematography' && (
                    <div className="flex flex-col gap-[12px]">
                      <div className="flex flex-col gap-[6px]">
                        <span className="text-[12px] font-[600] text-newTextColor">
                          Camera Pacing
                        </span>
                        <div className="grid grid-cols-4 mobile:grid-cols-2 gap-[6px]">
                          {CAMERA_ENERGY_OPTIONS.map((opt) => {
                            const active = config.cameraEnergy === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  setConfig((prev) => ({
                                    ...prev,
                                    presetId: null,
                                    cameraEnergy: opt.value,
                                  }))
                                }
                                className={clsx(
                                  'h-[32px] px-[10px] rounded-[8px] border text-[11.5px] font-[600] transition-colors cursor-pointer',
                                  active
                                    ? 'bg-[#612bd3]/25 border-[#fc69ff] text-newTextColor'
                                    : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor'
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-col gap-[6px]">
                        <span className="text-[12px] font-[600] text-newTextColor">
                          Color Mood
                        </span>
                        <div className="flex flex-wrap gap-[6px]">
                          {COLOR_MOOD_OPTIONS.map((opt) => {
                            const active = config.colorMood === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  setConfig((prev) => ({
                                    ...prev,
                                    presetId: null,
                                    colorMood: opt.value,
                                  }))
                                }
                                className={clsx(
                                  'h-[32px] px-[12px] rounded-[8px] border text-[11.5px] font-[600] transition-colors cursor-pointer',
                                  active
                                    ? 'bg-[#612bd3]/25 border-[#fc69ff] text-newTextColor'
                                    : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor'
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-col gap-[6px]">
                        <span className="text-[12px] font-[600] text-newTextColor">
                          HUD &amp; Callouts
                        </span>
                        <div className="flex flex-wrap gap-[6px]">
                          {HUD_STYLE_OPTIONS.map((opt) => {
                            const active = config.hudStyle === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  setConfig((prev) => ({
                                    ...prev,
                                    presetId: null,
                                    hudStyle: opt.value,
                                  }))
                                }
                                className={clsx(
                                  'h-[32px] px-[12px] rounded-[8px] border text-[11.5px] font-[600] transition-colors cursor-pointer',
                                  active
                                    ? 'bg-[#612bd3]/25 border-[#fc69ff] text-newTextColor'
                                    : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor'
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 mobile:grid-cols-1 gap-[12px]">
                        <div className="flex flex-col gap-[6px]">
                          <span className="text-[12px] font-[600] text-newTextColor">
                            VFX &amp; Particle Density
                          </span>
                          <div className="grid grid-cols-3 gap-[6px]">
                            {VFX_DENSITY_OPTIONS.map((opt) => {
                              const active = config.vfxDensity === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() =>
                                    setConfig((prev) => ({
                                      ...prev,
                                      presetId: null,
                                      vfxDensity: opt.value,
                                    }))
                                  }
                                  className={clsx(
                                    'h-[32px] px-[8px] rounded-[8px] border text-[11.5px] font-[600] transition-colors cursor-pointer',
                                    active
                                      ? 'bg-[#612bd3]/25 border-[#fc69ff] text-newTextColor'
                                      : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor'
                                  )}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-col gap-[6px]">
                          <span className="text-[12px] font-[600] text-newTextColor">
                            Transition Style
                          </span>
                          <div className="flex flex-wrap gap-[6px]">
                            {TRANSITION_STYLE_OPTIONS.map((opt) => {
                              const active =
                                config.transitionStyle === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() =>
                                    setConfig((prev) => ({
                                      ...prev,
                                      presetId: null,
                                      transitionStyle: opt.value,
                                    }))
                                  }
                                  className={clsx(
                                    'h-[32px] px-[10px] rounded-[8px] border text-[11.5px] font-[600] transition-colors cursor-pointer',
                                    active
                                      ? 'bg-[#612bd3]/25 border-[#fc69ff] text-newTextColor'
                                      : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor'
                                  )}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeSettingsTab === 'audio' && (
                    <div className="flex flex-col gap-[12px]">
                      <div className="flex flex-wrap items-center justify-between gap-[10px]">
                        <span className="text-[12px] font-[600] text-newTextColor">
                          Master Audio
                        </span>
                        <div className="inline-flex p-[2px] rounded-[8px] bg-newBgColorInner border border-newTableBorder gap-[2px]">
                          {(
                            [
                              { val: true, label: 'With Audio' },
                              { val: false, label: 'Silent / No Audio' },
                            ] as const
                          ).map((opt) => {
                            const active = config.audioEnabled === opt.val;
                            return (
                              <button
                                key={opt.label}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  setConfig((prev) => ({
                                    ...prev,
                                    audioEnabled: opt.val,
                                  }))
                                }
                                className={clsx(
                                  'h-[30px] px-[12px] rounded-[6px] text-[12px] font-[600] transition-colors cursor-pointer',
                                  active
                                    ? opt.val
                                      ? 'bg-[#612bd3] text-white'
                                      : 'bg-zinc-700 text-white'
                                    : 'text-textItemBlur hover:text-newTextColor'
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {config.audioEnabled && (
                        <>
                          <div className="grid grid-cols-3 mobile:grid-cols-1 gap-[10px]">
                            {(
                              [
                                {
                                  key: 'voiceoverEnabled' as const,
                                  label: 'Voiceover',
                                  enabled: config.voiceoverEnabled,
                                },
                                {
                                  key: 'sfxEnabled' as const,
                                  label: 'SFX',
                                  enabled: config.sfxEnabled,
                                },
                                {
                                  key: 'bgmEnabled' as const,
                                  label: 'Background Music',
                                  enabled: config.bgmEnabled,
                                },
                              ] as const
                            ).map((track) => (
                              <div
                                key={track.key}
                                className="flex items-center justify-between gap-[10px] px-[12px] py-[9px] rounded-[9px] bg-newBgColorInner border border-newTableBorder"
                              >
                                <span className="text-[12px] font-[600] text-newTextColor">
                                  {track.label}
                                </span>
                                <Slider
                                  value={track.enabled ? 'on' : 'off'}
                                  fill={true}
                                  label={track.label}
                                  onChange={(val) =>
                                    setConfig((prev) => ({
                                      ...prev,
                                      [track.key]: val === 'on',
                                    }))
                                  }
                                />
                              </div>
                            ))}
                          </div>

                          {config.sfxEnabled && (
                            <div className="flex flex-wrap items-center justify-between gap-[10px] pt-[2px]">
                              <span className="text-[12px] font-[600] text-newTextColor">
                                SFX Intensity
                              </span>
                              <div className="inline-flex p-[2px] rounded-[8px] bg-newBgColorInner border border-newTableBorder gap-[2px]">
                                {SFX_INTENSITY_OPTIONS.map((opt) => {
                                  const active =
                                    config.sfxIntensity === opt.value;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      aria-pressed={active}
                                      onClick={() =>
                                        setConfig((prev) => ({
                                          ...prev,
                                          presetId: null,
                                          sfxIntensity: opt.value,
                                        }))
                                      }
                                      className={clsx(
                                        'h-[30px] px-[12px] rounded-[6px] text-[12px] font-[600] transition-colors cursor-pointer',
                                        active
                                          ? 'bg-[#612bd3]/30 text-[#fc69ff] border border-[#612bd3]/60'
                                          : 'text-textItemBlur hover:text-newTextColor border border-transparent'
                                      )}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* 5. SCHEDULE */}
          <section className="rounded-[12px] bg-newTableHeader border border-newTableBorder overflow-hidden">
            <button
              type="button"
              onClick={() => setScheduleOpen((p) => !p)}
              className="w-full px-[18px] py-[14px] flex items-center justify-between gap-[10px] hover:bg-boxHover/30 transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-[10px]">
                <h2 className="text-[14px] font-[600] text-newTextColor">
                  Schedule
                </h2>
                <span className="text-[11px] font-mono px-[7px] py-[1px] rounded-full bg-newBgColorInner border border-newTableBorder text-textItemBlur">
                  {formatScheduleLabel(config)}
                </span>
              </div>
              <span className="text-[12px] text-textItemBlur">
                {scheduleOpen ? 'Collapse' : 'Expand'}
              </span>
            </button>

            {scheduleOpen && (
              <div className="px-[18px] pb-[18px] pt-[14px] border-t border-newTableBorder flex flex-col gap-[14px]">
                <div className="grid grid-cols-3 mobile:grid-cols-1 gap-[8px]">
                  {(
                    [
                      { key: 'daily', label: 'Every Day' },
                      { key: 'interval', label: 'Every X Hours' },
                      { key: 'times', label: 'Selected Times' },
                    ] as { key: AutomationScheduleType; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          scheduleType: tab.key,
                        }))
                      }
                      className={clsx(
                        'h-[36px] rounded-[8px] border text-[12px] font-[600] cursor-pointer transition-colors',
                        config.scheduleType === tab.key
                          ? 'bg-btnPrimary text-white border-btnPrimary'
                          : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor'
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {config.scheduleType === 'daily' && (
                  <div className="flex items-center gap-[12px]">
                    <label className="text-[12px] font-[600] text-newTextColor">
                      Daily Run Time:
                    </label>
                    <input
                      type="time"
                      value={config.dailyTime}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          dailyTime: e.target.value,
                        }))
                      }
                      style={{ colorScheme: 'dark' }}
                      className="h-[36px] px-[12px] rounded-[8px] bg-newBgColorInner border border-newTableBorder text-[12px] text-newTextColor"
                    />
                  </div>
                )}

                {config.scheduleType === 'interval' && (
                  <div className="flex flex-wrap items-center gap-[8px]">
                    <span className="text-[12px] font-[600] text-newTextColor mr-[4px]">
                      Run every:
                    </span>
                    {INTERVAL_OPTIONS.map((hrs) => (
                      <button
                        key={hrs}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            intervalHours: hrs,
                          }))
                        }
                        className={clsx(
                          'h-[34px] px-[14px] rounded-[8px] border text-[12px] font-[600] cursor-pointer transition-colors',
                          config.intervalHours === hrs
                            ? 'bg-btnPrimary/20 border-btnPrimary text-newTextColor'
                            : 'bg-newBgColorInner border-newTableBorder text-textItemBlur hover:text-newTextColor'
                        )}
                      >
                        {hrs}h
                      </button>
                    ))}
                  </div>
                )}

                {config.scheduleType === 'times' && (
                  <div className="flex flex-col gap-[10px]">
                    <div className="flex flex-wrap gap-[8px]">
                      {config.selectedTimes.map((time) => (
                        <span
                          key={time}
                          className="inline-flex items-center gap-[6px] h-[32px] px-[11px] rounded-full bg-btnPrimary/15 border border-btnPrimary text-[12px] font-mono text-newTextColor"
                        >
                          <span>{time}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTimeSlot(time)}
                            className="text-textItemBlur hover:text-red-300 cursor-pointer text-[14px]"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-[8px]">
                      <input
                        type="time"
                        value={newTimeInput}
                        onChange={(e) => setNewTimeInput(e.target.value)}
                        style={{ colorScheme: 'dark' }}
                        className="h-[34px] px-[10px] rounded-[8px] bg-newBgColorInner border border-newTableBorder text-[12px] text-newTextColor"
                      />
                      <Button
                        type="button"
                        secondary={true}
                        onClick={handleAddTimeSlot}
                        className="rounded-[8px] border border-newTableBorder bg-newBgColorInner text-newTextColor text-[12px] font-[600] !h-[34px] !px-[12px]"
                      >
                        + Add Time
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      )}

      {/* TAB 3: RECENT RUNS */}
      {activeSubTab === 'runs' && (
        <section className="rounded-[12px] bg-newTableHeader border border-newTableBorder overflow-hidden">
          <div className="px-[18px] py-[14px] border-b border-newTableBorder flex items-center justify-between gap-[10px]">
            <div className="flex items-center gap-[10px]">
              <h2 className="text-[14px] font-[600] text-newTextColor">
                Recent Automation Runs
              </h2>
              <span className="text-[11px] font-mono px-[7px] py-[1px] rounded-full bg-newBgColorInner border border-newTableBorder text-textItemBlur">
                {allRuns.length}
              </span>
            </div>
          </div>

          {allRuns.length === 0 ? (
            <div className="py-[36px] text-center text-[12px] text-textItemBlur">
              No autonomous runs recorded yet. Trigger &ldquo;Run Now&rdquo; on any saved automation or enable its schedule.
            </div>
          ) : (
            <div className="divide-y divide-newTableBorder">
              {allRuns.map((run) => {
                const st = (run.status || 'queued').toLowerCase();
                return (
                  <div
                    key={String(run.id)}
                    className="px-[18px] py-[12px] flex flex-wrap items-center justify-between gap-[10px]"
                  >
                    <div className="flex flex-col gap-[3px] min-w-0">
                      <div className="flex items-center gap-[8px]">
                        <span className="text-[13px] font-[500] text-newTextColor truncate">
                          {run.topic || run.niche || `Run #${run.id}`}
                        </span>
                        {run.mode && (
                          <span className="text-[10px] font-mono px-[6px] py-[1px] rounded bg-newBgColorInner border border-newTableBorder text-textItemBlur uppercase">
                            {run.mode}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-textItemBlur">
                        {run.automationName ? `${run.automationName} • ` : ''}
                        {run.niche ? `${run.niche} • ` : ''}
                        {formatDateTimeDisplay(run.startedAt || run.createdAt)}
                      </span>
                    </div>
                    <span
                      className={clsx(
                        'inline-flex items-center px-[8px] py-[2px] rounded-full text-[10px] font-[600] border capitalize',
                        STATUS_BADGE_MAP[st] ||
                          'bg-btnSimple text-textItemBlur border-newTableBorder'
                      )}
                    >
                      {run.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

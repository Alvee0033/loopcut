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
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Button } from '@gitroom/react/form/button';
import { Slider } from '@gitroom/react/form/slider';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import {
  ACTIVE_JOB_STATUSES,
  buildDefaultCaption,
  CAMERA_ENERGY_OPTIONS,
  CameraEnergy,
  CHANNEL_OPTIONS,
  COLOR_MOOD_OPTIONS,
  ColorMood,
  computePresetScheduleLocal,
  DEFAULT_DAILY_TIME,
  DEFAULT_STUDIO_CREATE_PREFERENCES,
  formatRemainingEta,
  formatSecondsPerScene,
  getDefaultVisualStyle,
  getJobLogLines,
  getVisualStylesForMode,
  groupConnectedChannels,
  HUD_STYLE_OPTIONS,
  HudStyle,
  nextOccurrenceForDailyTime,
  normalizeVideosResponse,
  parseTimestampMs,
  PIPELINE_STEPS,
  PresetId,
  PRODUCTION_PRESETS,
  ProductionPreset,
  resolveJobVideoUrl,
  SCENE_COUNT_OPTIONS,
  SceneCountOption,
  SFX_INTENSITY_OPTIONS,
  SfxIntensity,
  STUDIO_CREATE_PREFS_STORAGE_KEY,
  StudioCreatePreferences,
  StudioDuration,
  StudioJob,
  StudioMode,
  StudioSettingsTab,
  StudioVideoItem,
  TargetChannelKey,
  TRANSITION_STYLE_OPTIONS,
  TransitionStyle,
  VFX_DENSITY_OPTIONS,
  VfxDensity,
  VIDEO_CATEGORY_OPTIONS,
  VideoCategory,
  VisualStyleId,
  X_CHAR_LIMIT,
} from './studio.types';

type SchedulePreset = 'now' | 'today' | 'tomorrow' | 'daily' | 'custom';

const SCHEDULE_PRESETS: { key: Exclude<SchedulePreset, 'custom'>; label: string }[] = [
  { key: 'now', label: 'Post Now' },
  { key: 'today', label: 'Today 18:00' },
  { key: 'tomorrow', label: 'Tomorrow 18:00' },
  { key: 'daily', label: 'Next Daily Slot' },
];

const TRENDING_TOPICS: string[] = [
  'How a Turbofan Jet Engine Works',
  'How a 4-Stroke Engine Works',
  'Why AI Agents Need Memory',
  'How CRISPR Gene Editing Works',
];

export const StudioComponent: FC = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const t = useT();
  const { backendUrl } = useVariables();

  // Create & Schedule state
  const [topic, setTopic] = useState('');
  const [progressExpanded, setProgressExpanded] = useState(false);
  const [mode, setMode] = useState<StudioMode>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.mode
  );
  const [visualStyle, setVisualStyle] = useState<VisualStyleId>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.visualStyle
  );
  const [duration, setDuration] = useState<StudioDuration>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.duration
  );
  const [presetId, setPresetId] = useState<PresetId | null>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.presetId
  );
  const [sceneCount, setSceneCount] = useState<SceneCountOption>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.sceneCount
  );
  const [videoCategory, setVideoCategory] = useState<VideoCategory>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.videoCategory
  );
  const [explodedDismantle, setExplodedDismantle] = useState<boolean>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.explodedDismantle
  );
  const [macroCutaways, setMacroCutaways] = useState<boolean>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.macroCutaways
  );
  const [cameraEnergy, setCameraEnergy] = useState<CameraEnergy>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.cameraEnergy
  );
  const [colorMood, setColorMood] = useState<ColorMood>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.colorMood
  );
  const [hudStyle, setHudStyle] = useState<HudStyle>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.hudStyle
  );
  const [vfxDensity, setVfxDensity] = useState<VfxDensity>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.vfxDensity
  );
  const [transitionStyle, setTransitionStyle] = useState<TransitionStyle>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.transitionStyle
  );
  const [audioEnabled, setAudioEnabled] = useState(
    DEFAULT_STUDIO_CREATE_PREFERENCES.audioEnabled
  );
  const [voiceoverEnabled, setVoiceoverEnabled] = useState(
    DEFAULT_STUDIO_CREATE_PREFERENCES.voiceoverEnabled
  );
  const [sfxEnabled, setSfxEnabled] = useState(
    DEFAULT_STUDIO_CREATE_PREFERENCES.sfxEnabled
  );
  const [bgmEnabled, setBgmEnabled] = useState(
    DEFAULT_STUDIO_CREATE_PREFERENCES.bgmEnabled
  );
  const [sfxIntensity, setSfxIntensity] = useState<SfxIntensity>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.sfxIntensity
  );
  const [autoPost, setAutoPost] = useState(
    DEFAULT_STUDIO_CREATE_PREFERENCES.autoPost
  );
  const [schedulePreset, setSchedulePreset] = useState<SchedulePreset>('daily');
  const [scheduleAt, setScheduleAt] = useState('');
  const [selectedChannels, setSelectedChannels] = useState<
    Record<TargetChannelKey, boolean>
  >({
    instagram: DEFAULT_STUDIO_CREATE_PREFERENCES.platforms.includes('instagram'),
    x: DEFAULT_STUDIO_CREATE_PREFERENCES.platforms.includes('x'),
    facebook: DEFAULT_STUDIO_CREATE_PREFERENCES.platforms.includes('facebook'),
  });
  const [activeSettingsTab, setActiveSettingsTab] = useState<StudioSettingsTab>(
    DEFAULT_STUDIO_CREATE_PREFERENCES.activeSettingsTab
  );
  const [submitting, setSubmitting] = useState(false);

  // Persistence hydration & sync refs
  const [prefsHydrated, setPrefsHydrated] = useState(false);
  const hasLocalEditRef = useRef(false);
  const skipNextRemoteSyncRef = useRef(true);
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Preview & Publish state
  const [caption, setCaption] = useState('');
  const [captionDirty, setCaptionDirty] = useState(false);
  const [schedulingVideo, setSchedulingVideo] = useState(false);
  const [postingVideo, setPostingVideo] = useState(false);
  const [resumingJobId, setResumingJobId] = useState<string | number | null>(null);

  const [notes, setNotes] = useState('');

  const { data: integrations = [] } = useIntegrationList();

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

  // Jobs list (4s poll)
  const loadJobs = useCallback(
    async (path: string) => {
      const json = await fetchJson<StudioJob[] | { jobs?: StudioJob[] }>(path);
      if (Array.isArray(json)) return json;
      if (Array.isArray(json?.jobs)) return json.jobs;
      return [];
    },
    [fetchJson]
  );

  const { data: jobs = [], mutate: mutateJobs } = useSWR<StudioJob[]>(
    '/studio/jobs',
    loadJobs,
    {
      refreshInterval: 4000,
      revalidateOnFocus: true,
      fallbackData: [],
    }
  );

  // Generated videos list (10s poll, newest-first)
  const loadVideos = useCallback(
    async (path: string) => {
      const json = await fetchJson<unknown>(path);
      return normalizeVideosResponse(json, backendUrl);
    },
    [fetchJson, backendUrl]
  );

  const { data: videos = [], mutate: mutateVideos } = useSWR<
    StudioVideoItem[]
  >('/studio/videos', loadVideos, {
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

  const connectedByChannel = useMemo(
    () => groupConnectedChannels(integrations),
    [integrations]
  );

  const runningJob = useMemo(
    () =>
      jobs.find((j) =>
        ACTIVE_JOB_STATUSES.has((j.status || '').toLowerCase())
      ) || null,
    [jobs]
  );

  const pausedJob = useMemo(
    () =>
      jobs.find((j) => (j.status || '').toLowerCase() === 'paused') || null,
    [jobs]
  );

  const handleResumeJob = useCallback(
    async (job: StudioJob) => {
      setResumingJobId(job.id);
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
        setResumingJobId(null);
      }
    },
    [fetch, mutateJobs, toaster]
  );

  // Right Card Preview: newest video (videos[0]) or active/latest job video
  const activePreview = useMemo(() => {
    if (runningJob) {
      const activeUrl = resolveJobVideoUrl(runningJob, backendUrl);
      if (activeUrl) {
        return {
          url: activeUrl,
          filename:
            runningJob.videoFile ||
            runningJob.video_file ||
            `job_${runningJob.id}.mp4`,
          topic: runningJob.topic || runningJob.prompt || `Job #${runningJob.id}`,
          job: runningJob,
        };
      }
    }

    if (newestFirstVideos.length > 0) {
      const newest = newestFirstVideos[0];
      const linkedJob =
        newest.jobId !== undefined
          ? jobs.find((j) => String(j.id) === String(newest.jobId))
          : jobs.find(
              (j) =>
                j.videoFile === newest.filename ||
                j.video_file === newest.filename
            );
      return {
        url: newest.url,
        filename: newest.filename,
        topic: linkedJob?.topic || linkedJob?.prompt || newest.filename,
        job: linkedJob || null,
      };
    }

    const newestJobWithVideo = jobs.find((j) =>
      resolveJobVideoUrl(j, backendUrl)
    );
    if (newestJobWithVideo) {
      return {
        url: resolveJobVideoUrl(newestJobWithVideo, backendUrl)!,
        filename:
          newestJobWithVideo.videoFile ||
          newestJobWithVideo.video_file ||
          `job_${newestJobWithVideo.id}.mp4`,
        topic:
          newestJobWithVideo.topic ||
          newestJobWithVideo.prompt ||
          `Job #${newestJobWithVideo.id}`,
        job: newestJobWithVideo,
      };
    }

    return null;
  }, [runningJob, newestFirstVideos, jobs, backendUrl]);

  // Sync caption when preview video changes unless user edited it
  useEffect(() => {
    if (captionDirty) return;
    if (activePreview?.job?.caption) {
      setCaption(activePreview.job.caption);
    } else if (activePreview?.topic) {
      const guessedMode: StudioMode = activePreview.job
        ? (activePreview.job.skill || activePreview.job.mode || '3d')
            .toLowerCase()
            .includes('2d')
          ? '2d'
          : '3d'
        : mode;
      setCaption(buildDefaultCaption(activePreview.topic, guessedMode));
    }
  }, [
    activePreview?.url,
    activePreview?.job?.id,
    activePreview?.job?.caption,
    activePreview?.topic,
    captionDirty,
    mode,
  ]);

  const applyCreatePreferences = useCallback(
    (raw: Partial<StudioCreatePreferences> | null | undefined) => {
      if (!raw || typeof raw !== 'object') return;
      if (raw.mode === '3d' || raw.mode === '2d') setMode(raw.mode);
      if (raw.visualStyle) setVisualStyle(raw.visualStyle);
      if (
        raw.duration === '10s' ||
        raw.duration === '15s' ||
        raw.duration === '30s' ||
        raw.duration === '60s'
      ) {
        setDuration(raw.duration);
      }
      if (raw.presetId !== undefined) setPresetId(raw.presetId);
      if (raw.sceneCount !== undefined) setSceneCount(raw.sceneCount);
      if (raw.videoCategory) setVideoCategory(raw.videoCategory);
      if (typeof raw.explodedDismantle === 'boolean') {
        setExplodedDismantle(raw.explodedDismantle);
      }
      if (typeof raw.macroCutaways === 'boolean') {
        setMacroCutaways(raw.macroCutaways);
      }
      if (raw.cameraEnergy) setCameraEnergy(raw.cameraEnergy);
      if (raw.colorMood) setColorMood(raw.colorMood);
      if (raw.hudStyle) setHudStyle(raw.hudStyle);
      if (raw.vfxDensity) setVfxDensity(raw.vfxDensity);
      if (raw.transitionStyle) setTransitionStyle(raw.transitionStyle);
      if (typeof raw.audioEnabled === 'boolean') {
        setAudioEnabled(raw.audioEnabled);
      }
      if (typeof raw.voiceoverEnabled === 'boolean') {
        setVoiceoverEnabled(raw.voiceoverEnabled);
      }
      if (typeof raw.sfxEnabled === 'boolean') setSfxEnabled(raw.sfxEnabled);
      if (typeof raw.bgmEnabled === 'boolean') setBgmEnabled(raw.bgmEnabled);
      if (raw.sfxIntensity) setSfxIntensity(raw.sfxIntensity);
      if (Array.isArray(raw.platforms)) {
        setSelectedChannels({
          instagram: raw.platforms.includes('instagram'),
          x: raw.platforms.includes('x'),
          facebook: raw.platforms.includes('facebook'),
        });
      }
      if (typeof raw.autoPost === 'boolean') setAutoPost(raw.autoPost);
      if (raw.activeSettingsTab) setActiveSettingsTab(raw.activeSettingsTab);
    },
    []
  );

  // Restore synchronously from localStorage on mount & fetch remote /studio/preferences
  useEffect(() => {
    let cancelled = false;
    try {
      const saved = window.localStorage.getItem(
        STUDIO_CREATE_PREFS_STORAGE_KEY
      );
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StudioCreatePreferences>;
        applyCreatePreferences(parsed);
      }
    } catch {
      // ignore malformed storage
    } finally {
      setPrefsHydrated(true);
    }

    (async () => {
      try {
        const res = await fetch('/studio/preferences');
        if (!res.ok || cancelled || hasLocalEditRef.current) return;
        const remote = (await res.json()) as Partial<StudioCreatePreferences>;
        if (!cancelled && !hasLocalEditRef.current && remote) {
          skipNextRemoteSyncRef.current = true;
          applyCreatePreferences(remote);
          try {
            window.localStorage.setItem(
              STUDIO_CREATE_PREFS_STORAGE_KEY,
              JSON.stringify({
                ...DEFAULT_STUDIO_CREATE_PREFERENCES,
                ...remote,
              })
            );
          } catch {
            // ignore storage errors
          }
        }
      } catch {
        // ignore if backend preferences endpoint is unavailable
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [applyCreatePreferences, fetch]);

  const currentPreferences = useMemo<StudioCreatePreferences>(() => {
    const platforms = (
      Object.keys(selectedChannels) as TargetChannelKey[]
    ).filter((k) => selectedChannels[k]);
    return {
      mode,
      visualStyle,
      duration,
      presetId,
      sceneCount,
      videoCategory,
      explodedDismantle,
      macroCutaways,
      cameraEnergy,
      colorMood,
      hudStyle,
      vfxDensity,
      transitionStyle,
      audioEnabled,
      voiceoverEnabled,
      sfxEnabled,
      bgmEnabled,
      sfxIntensity,
      platforms,
      autoPost,
      activeSettingsTab,
    };
  }, [
    mode,
    visualStyle,
    duration,
    presetId,
    sceneCount,
    videoCategory,
    explodedDismantle,
    macroCutaways,
    cameraEnergy,
    colorMood,
    hudStyle,
    vfxDensity,
    transitionStyle,
    audioEnabled,
    voiceoverEnabled,
    sfxEnabled,
    bgmEnabled,
    sfxIntensity,
    selectedChannels,
    autoPost,
    activeSettingsTab,
  ]);

  // Persist immediately to localStorage + debounce-sync to PUT /studio/preferences
  useEffect(() => {
    if (!prefsHydrated) return;
    try {
      window.localStorage.setItem(
        STUDIO_CREATE_PREFS_STORAGE_KEY,
        JSON.stringify(currentPreferences)
      );
    } catch {
      // ignore storage errors
    }

    if (skipNextRemoteSyncRef.current) {
      skipNextRemoteSyncRef.current = false;
      return;
    }

    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }
    syncTimeoutRef.current = setTimeout(() => {
      void fetch('/studio/preferences', {
        method: 'PUT',
        body: JSON.stringify(currentPreferences),
      }).catch(() => {
        // silent background sync
      });
    }, 600);

    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [currentPreferences, prefsHydrated, fetch]);

  const markLocalEdit = useCallback(() => {
    hasLocalEditRef.current = true;
    skipNextRemoteSyncRef.current = false;
  }, []);

  const handleApplyProductionPreset = useCallback(
    (preset: ProductionPreset) => {
      markLocalEdit();
      setPresetId(preset.id);
      setMode(preset.mode);
      setVisualStyle(preset.visualStyle);
      setDuration(preset.duration);
      setSceneCount(preset.sceneCount);
      setVideoCategory(preset.videoCategory);
      setExplodedDismantle(preset.explodedDismantle);
      setMacroCutaways(preset.macroCutaways);
      setCameraEnergy(preset.cameraEnergy);
      setColorMood(preset.colorMood);
      setHudStyle(preset.hudStyle);
      setVfxDensity(preset.vfxDensity);
      setTransitionStyle(preset.transitionStyle);
      setSfxIntensity(preset.sfxIntensity);
    },
    [markLocalEdit]
  );

  const handleModeChange = useCallback(
    (nextMode: StudioMode) => {
      markLocalEdit();
      setPresetId(null);
      setMode(nextMode);
      setVisualStyle(getDefaultVisualStyle(nextMode));
    },
    [markLocalEdit]
  );

  const handleSelectPreset = useCallback(
    (preset: Exclude<SchedulePreset, 'custom'>) => {
      setSchedulePreset(preset);
      if (preset === 'now') {
        setScheduleAt('');
      } else if (preset === 'today') {
        setScheduleAt(computePresetScheduleLocal('today', 18, 0));
      } else if (preset === 'tomorrow') {
        setScheduleAt(computePresetScheduleLocal('tomorrow', 18, 0));
      } else if (preset === 'daily') {
        setScheduleAt('');
      }
    },
    []
  );

  const toggleChannel = useCallback(
    (key: TargetChannelKey) => {
      markLocalEdit();
      setSelectedChannels((prev) => ({
        ...prev,
        [key]: !prev[key],
      }));
    },
    [markLocalEdit]
  );

  const resolveChannelAndSchedule = useCallback(() => {
    const activeChannels = (
      Object.keys(selectedChannels) as TargetChannelKey[]
    ).filter((key) => selectedChannels[key]);

    const integrationIds = activeChannels.flatMap((key) =>
      (connectedByChannel[key] || []).map((item) => item.id)
    );

    let isoSchedule: string | null = null;
    if (schedulePreset === 'daily') {
      isoSchedule = nextOccurrenceForDailyTime(DEFAULT_DAILY_TIME);
    } else if (scheduleAt) {
      const parsed = new Date(scheduleAt);
      if (!Number.isNaN(parsed.getTime())) {
        isoSchedule = parsed.toISOString();
      }
    }

    return { activeChannels, integrationIds, isoSchedule };
  }, [selectedChannels, connectedByChannel, schedulePreset, scheduleAt]);

  // Primary Left Card Submit: Generate & Schedule
  const handleGenerateAndSchedule = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmedTopic = topic.trim();
      if (!trimmedTopic) {
        toaster.show(
          t('studio_topic_required', 'Please enter a video topic.'),
          'warning'
        );
        return;
      }

      const { activeChannels, integrationIds, isoSchedule } =
        resolveChannelAndSchedule();

      if (autoPost && activeChannels.length === 0) {
        toaster.show(
          t(
            'studio_channel_required',
            'Select at least one channel or disable Auto-Post.'
          ),
          'warning'
        );
        return;
      }

      setSubmitting(true);
      try {
        const res = await fetch('/studio/jobs', {
          method: 'POST',
          body: JSON.stringify({
            topic: trimmedTopic,
            mode,
            skill: mode === '3d' ? '/3d-explainer' : '/2d-explainer',
            visualStyle,
            duration,
            presetId,
            sceneCount,
            videoCategory,
            explodedDismantle,
            macroCutaways,
            cameraEnergy,
            colorMood,
            hudStyle,
            vfxDensity,
            transitionStyle,
            audioEnabled,
            voiceoverEnabled,
            sfxEnabled,
            bgmEnabled,
            sfxIntensity,
            autoPost,
            auto_post: autoPost,
            scheduleAt: isoSchedule,
            schedule_at: isoSchedule,
            channels: activeChannels,
            platforms: activeChannels,
            integrationIds,
            notes: notes.trim() || undefined,
            caption: caption.trim() || undefined,
          }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) {
          const msg =
            body?.message ||
            body?.detail ||
            `Failed to queue job (${res.status})`;
          throw new Error(Array.isArray(msg) ? msg.join(', ') : String(msg));
        }

        setTopic('');
        await mutateJobs();
        toaster.show(
          isoSchedule
            ? 'Video queued and scheduled on calendar.'
            : 'Video queued in Studio.',
          'success'
        );
      } catch (err: any) {
        toaster.show(
          err?.message || 'Unable to queue video job.',
          'warning'
        );
      } finally {
        setSubmitting(false);
      }
    },
    [
      topic,
      mode,
      visualStyle,
      duration,
      presetId,
      sceneCount,
      videoCategory,
      explodedDismantle,
      macroCutaways,
      cameraEnergy,
      colorMood,
      hudStyle,
      vfxDensity,
      transitionStyle,
      audioEnabled,
      voiceoverEnabled,
      sfxEnabled,
      bgmEnabled,
      sfxIntensity,
      autoPost,
      notes,
      caption,
      resolveChannelAndSchedule,
      fetch,
      mutateJobs,
      toaster,
      t,
    ]
  );

  // Right Card: Schedule to Calendar or Post Now
  const publishPreviewVideo = useCallback(
    async (immediate: boolean) => {
      if (!activePreview) {
        toaster.show('No rendered video available yet.', 'warning');
        return;
      }

      const { activeChannels, integrationIds, isoSchedule } =
        resolveChannelAndSchedule();

      if (activeChannels.length === 0) {
        toaster.show(
          'Select at least one channel (Instagram, X, or Facebook).',
          'warning'
        );
        return;
      }

      if (selectedChannels.x && caption.length > X_CHAR_LIMIT) {
        toaster.show(
          `Caption is ${caption.length} chars (X limit is ${X_CHAR_LIMIT}). Shorten it or uncheck X.`,
          'warning'
        );
        return;
      }

      const setBusy = immediate ? setPostingVideo : setSchedulingVideo;
      setBusy(true);
      try {
        const cleanCaption = caption.trim() || activePreview.filename;

        // Use daily slot scheduler when scheduling via Next Daily Slot or when no job is linked
        if (!immediate && (schedulePreset === 'daily' || !activePreview.job)) {
          const res = await fetch('/studio/schedule/daily', {
            method: 'POST',
            body: JSON.stringify({
              filename: activePreview.filename,
              caption: cleanCaption,
              dailyTime: DEFAULT_DAILY_TIME,
              channels: activeChannels,
              platforms: activeChannels,
              integrationIds,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(
              data?.message || data?.detail || `Schedule failed (${res.status})`
            );
          }
          await Promise.all([mutateJobs(), mutateVideos()]);
          toaster.show('Scheduled to LoopCut Calendar!', 'success');
          return;
        }

        const matchedJob =
          activePreview.job ||
          jobs.find(
            (j) =>
              j.videoFile === activePreview.filename ||
              j.video_file === activePreview.filename
          );

        if (!matchedJob) {
          throw new Error(
            'This video is not linked to a job. Use Schedule to Calendar or pick a job from Studio History.'
          );
        }

        const targetScheduleAt = immediate
          ? null
          : isoSchedule || nextOccurrenceForDailyTime(DEFAULT_DAILY_TIME);

        const res = await fetch(
          `/studio/jobs/${encodeURIComponent(String(matchedJob.id))}/post`,
          {
            method: 'POST',
            body: JSON.stringify({
              caption: cleanCaption,
              channels: activeChannels,
              platforms: activeChannels,
              integrationIds,
              scheduleAt: targetScheduleAt,
            }),
          }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data?.postError) {
          throw new Error(
            data?.postError ||
              data?.message ||
              data?.detail ||
              `Publish failed (${res.status})`
          );
        }
        await Promise.all([mutateJobs(), mutateVideos()]);
        toaster.show(
          immediate
            ? 'Published to selected channels!'
            : 'Scheduled to LoopCut Calendar!',
          'success'
        );
      } catch (err: any) {
        toaster.show(err?.message || 'Failed to publish video.', 'warning');
      } finally {
        setBusy(false);
      }
    },
    [
      activePreview,
      resolveChannelAndSchedule,
      selectedChannels.x,
      caption,
      schedulePreset,
      fetch,
      jobs,
      mutateJobs,
      mutateVideos,
      toaster,
    ]
  );

  const xRemaining = X_CHAR_LIMIT - caption.length;
  const activeChannelCount = (
    Object.keys(selectedChannels) as TargetChannelKey[]
  ).filter((k) => selectedChannels[k]).length;
  const currentScheduleLabel =
    schedulePreset === 'custom' && scheduleAt
      ? scheduleAt.replace('T', ' ')
      : SCHEDULE_PRESETS.find((p) => p.key === schedulePreset)?.label || 'Next Daily Slot';

  const runningProgress = runningJob
    ? Math.max(8, Math.min(95, Number(runningJob.progress ?? 35)))
    : 0;

  const activeVisualStyles = useMemo(() => getVisualStylesForMode(mode), [mode]);
  const selectedVisualStyleOption = useMemo(
    () =>
      activeVisualStyles.find((s) => s.id === visualStyle) ||
      activeVisualStyles[0],
    [activeVisualStyles, visualStyle]
  );

  const audioSummaryLabel = useMemo(() => {
    if (!audioEnabled) return 'Silent / No Audio';
    const parts: string[] = [];
    if (voiceoverEnabled) parts.push('VO');
    if (sfxEnabled) parts.push(`SFX (${sfxIntensity})`);
    if (bgmEnabled) parts.push('BGM');
    return parts.length > 0 ? parts.join(' • ') : 'Audio ON (Muted)';
  }, [audioEnabled, voiceoverEnabled, sfxEnabled, bgmEnabled, sfxIntensity]);

  return (
    <div className="bg-[#0b0b0f] p-5 mobile:p-3 flex flex-1 flex-col gap-5 min-w-0 pb-16">
      {/* PRO SAAS STUDIO WORKSPACE (12-COL) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start max-w-[1440px] w-full mx-auto">
        {/* LEFT / MAIN WORKSPACE (lg:col-span-8) */}
        <form
          onSubmit={handleGenerateAndSchedule}
          className="lg:col-span-8 flex flex-col gap-4 min-w-0"
        >
          {/* One-Click Production Package Presets Bar */}
          <div className="rounded-xl bg-[#131318] border border-white/10 p-3 flex flex-col gap-2 shadow-lg shadow-black/20">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Production Packages
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#612bd3]/20 border border-[#612bd3]/40 text-[#fc69ff]">
                  {presetId
                    ? PRODUCTION_PRESETS.find((p) => p.id === presetId)?.badge ||
                      'Preset'
                    : 'Custom'}
                </span>
              </div>
              <span className="text-[10.5px] text-zinc-500 hidden sm:inline">
                1-click fills scenes, style, camera, HUD, VFX &amp; audio
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {PRODUCTION_PRESETS.map((preset) => {
                const active = presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleApplyProductionPreset(preset)}
                    title={preset.description}
                    className={clsx(
                      'px-2.5 py-2 rounded-lg border text-left transition-all cursor-pointer flex flex-col gap-1 min-w-0',
                      active
                        ? 'bg-[#612bd3]/25 border-[#fc69ff] ring-1 ring-[#612bd3] text-white shadow-sm shadow-[#612bd3]/30'
                        : 'bg-[#0b0b0f] border-white/10 text-zinc-400 hover:text-white hover:border-white/25'
                    )}
                  >
                    <span className="text-[11px] font-semibold leading-tight truncate">
                      {preset.label}
                    </span>
                    <span
                      className={clsx(
                        'text-[9.5px] font-mono truncate',
                        active ? 'text-[#fc69ff]' : 'text-zinc-500'
                      )}
                    >
                      {preset.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Top Toolbar: Mode | Aspect Ratio | Duration */}
          <div className="rounded-xl bg-[#131318] border border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-lg shadow-black/20">
            {/* Mode Segmented Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 hidden sm:inline">
                {t('studio_mode', 'Mode')}
              </span>
              <div className="inline-flex p-0.5 rounded-lg bg-[#0b0b0f] border border-white/10 gap-0.5">
                {(['3d', '2d'] as StudioMode[]).map((val) => {
                  const active = mode === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleModeChange(val)}
                      className={clsx(
                        'h-7 px-3 rounded-md text-[12px] font-semibold transition-all cursor-pointer flex items-center gap-1.5',
                        active
                          ? 'bg-gradient-to-r from-[#612bd3] to-[#7c3aed] text-white shadow-sm shadow-[#612bd3]/40'
                          : 'text-zinc-400 hover:text-white hover:bg-white/5'
                      )}
                    >
                      <span
                        className={clsx(
                          'w-1.5 h-1.5 rounded-full',
                          active ? 'bg-[#fc69ff]' : 'bg-zinc-600'
                        )}
                      />
                      {val === '3d' ? '3D Explainer' : '2D Motion Graphics'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Aspect Ratio & Duration */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[11px] font-mono px-2.5 h-7 inline-flex items-center rounded-lg bg-[#0b0b0f] border border-white/10 text-zinc-300">
                9:16 • 1080×1920
              </span>

              <div className="inline-flex p-0.5 rounded-lg bg-[#0b0b0f] border border-white/10 gap-0.5">
                {(['10s', '15s', '30s', '60s'] as const).map((d) => {
                  const active = duration === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        markLocalEdit();
                        setPresetId(null);
                        setDuration(d);
                      }}
                      className={clsx(
                        'h-7 px-2.5 rounded-md text-[11px] font-mono font-semibold transition-colors cursor-pointer',
                        active
                          ? 'bg-[#612bd3]/30 text-[#fc69ff] border border-[#612bd3]/60'
                          : 'text-zinc-400 hover:text-white border border-transparent'
                      )}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Visual Render Style Selector */}
          <div className="rounded-xl bg-[#131318] border border-white/10 p-3.5 flex flex-col gap-2.5 shadow-lg shadow-black/20">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-semibold text-zinc-100">
                  Visual Style
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#612bd3]/20 border border-[#612bd3]/40 text-[#fc69ff]">
                  {mode.toUpperCase()}
                </span>
              </div>
              <span className="text-[11px] text-zinc-400 truncate">
                {selectedVisualStyleOption?.label}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {activeVisualStyles.map((style) => {
                const active = visualStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      markLocalEdit();
                      setPresetId(null);
                      setVisualStyle(style.id);
                    }}
                    className={clsx(
                      'p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1',
                      active
                        ? 'bg-[#612bd3]/20 border-[#fc69ff] ring-1 ring-[#612bd3] text-white shadow-sm shadow-[#612bd3]/30'
                        : 'bg-[#0b0b0f] border-white/10 text-zinc-400 hover:text-white hover:border-white/20'
                    )}
                  >
                    <img
                      src={`/styles/${style.id}.png`}
                      alt={style.label}
                      className="w-full h-20 object-cover rounded-lg mb-2 border border-white/10"
                    />
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[12px] font-semibold leading-tight truncate">
                        {style.label}
                      </span>
                      {active ? (
                        <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#fc69ff]/20 text-[#fc69ff] border border-[#fc69ff]/40 shrink-0">
                          Active
                        </span>
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-zinc-700 shrink-0" />
                      )}
                    </div>
                    <span className="text-[10px] leading-snug text-zinc-400 line-clamp-2">
                      {style.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prompt / Topic Composer Card */}
          <div className="rounded-xl bg-[#131318] border border-white/10 p-5 flex flex-col gap-3.5 shadow-xl shadow-black/20">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="studio-topic"
                className="text-[13px] font-semibold text-white tracking-tight"
              >
                {t('studio_topic_label', 'Topic / Prompt')}
              </label>
              <span className="text-[11px] font-mono text-zinc-500">
                {topic.length} chars
              </span>
            </div>

            <textarea
              id="studio-topic"
              rows={4}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Describe your explainer video (e.g. How a Turbofan Jet Engine Works)..."
              className="w-full p-3.5 rounded-xl bg-[#0b0b0f] border border-white/10 text-[13px] leading-relaxed text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#612bd3] focus:ring-1 focus:ring-[#612bd3]/50 transition-colors resize-y min-h-[112px]"
            />

            {/* Trending / Quick-pick Topic Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-zinc-500 mr-1">Quick picks:</span>
              {TRENDING_TOPICS.map((presetTopic) => (
                <button
                  key={presetTopic}
                  type="button"
                  onClick={() => setTopic(presetTopic)}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#0b0b0f] border border-white/10 text-zinc-300 hover:text-white hover:border-[#fc69ff]/50 hover:bg-[#612bd3]/15 transition-colors cursor-pointer"
                >
                  + {presetTopic}
                </button>
              ))}
            </div>

            {/* Composer Footer with Right-Aligned Primary CTA */}
            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-zinc-400">
                {autoPost
                  ? `Auto-post to ${activeChannelCount} channel${activeChannelCount === 1 ? '' : 's'} • ${currentScheduleLabel}`
                  : 'Manual publish after render'}
              </span>
              <Button
                type="submit"
                loading={submitting}
                className="rounded-xl !bg-[#612bd3] hover:!bg-[#7038e4] text-white font-semibold text-[13px] !h-10 px-5 shadow-lg shadow-[#612bd3]/25 transition-all"
              >
                {t('studio_generate_schedule', 'Generate Video')}
              </Button>
            </div>
          </div>

          {/* Formatted Tabbed Settings Menu */}
          <div className="rounded-xl bg-[#131318] border border-white/10 overflow-hidden shadow-lg shadow-black/20">
            {/* Tab Bar */}
            <div className="px-3 pt-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#0b0b0f]/40">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { key: 'scenes', label: 'Scenes & Story' },
                    { key: 'cinematography', label: 'Cinematography & VFX' },
                    { key: 'audio', label: 'Audio & SFX Mix' },
                    { key: 'channels', label: 'Channels & Schedule' },
                  ] as { key: StudioSettingsTab; label: string }[]
                ).map((tab) => {
                  const active = activeSettingsTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        markLocalEdit();
                        setActiveSettingsTab(tab.key);
                      }}
                      className={clsx(
                        'px-3 py-2 text-[12px] font-semibold rounded-t-lg border-b-2 transition-colors cursor-pointer',
                        active
                          ? 'border-[#fc69ff] text-white bg-[#131318]'
                          : 'border-transparent text-zinc-400 hover:text-white hover:bg-white/[0.03]'
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-[10.5px] font-mono text-zinc-500 pb-2 px-1 hidden sm:inline">
                {activeSettingsTab === 'scenes'
                  ? `${sceneCount === 'auto' ? 'Auto' : `${sceneCount} scenes`} • ${formatSecondsPerScene(duration, sceneCount)}`
                  : activeSettingsTab === 'cinematography'
                  ? `${cameraEnergy} • ${hudStyle}`
                  : activeSettingsTab === 'audio'
                  ? audioSummaryLabel
                  : `${activeChannelCount} ch • ${currentScheduleLabel}`}
              </span>
            </div>

            {/* Tab Content */}
            <div className="p-4 flex flex-col gap-4">
              {activeSettingsTab === 'scenes' && (
                <>
                  {/* Scenes Selector */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-zinc-200">
                        Scenes Count
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#612bd3]/20 border border-[#612bd3]/40 text-[#fc69ff]">
                        {formatSecondsPerScene(duration, sceneCount)}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                      {SCENE_COUNT_OPTIONS.map((opt) => {
                        const active = sceneCount === opt;
                        return (
                          <button
                            key={String(opt)}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              markLocalEdit();
                              setPresetId(null);
                              setSceneCount(opt);
                            }}
                            className={clsx(
                              'py-2 px-2 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center gap-0.5',
                              active
                                ? 'bg-[#612bd3]/25 border-[#fc69ff] text-white'
                                : 'bg-[#0b0b0f] border-white/10 text-zinc-400 hover:text-white hover:border-white/25'
                            )}
                          >
                            <span className="text-[12px] font-mono font-semibold capitalize">
                              {opt === 'auto' ? 'Auto' : opt}
                            </span>
                            <span className="text-[9.5px] font-mono text-zinc-500">
                              {opt === 'auto'
                                ? 'Smart'
                                : formatSecondsPerScene(duration, opt).replace(
                                    '/scene',
                                    ''
                                  )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Video Format */}
                  <div className="flex flex-col gap-2">
                    <span className="text-[12px] font-semibold text-zinc-200">
                      Video Format
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {VIDEO_CATEGORY_OPTIONS.map((cat) => {
                        const active = videoCategory === cat.value;
                        return (
                          <button
                            key={cat.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              markLocalEdit();
                              setPresetId(null);
                              setVideoCategory(cat.value);
                            }}
                            className={clsx(
                              'p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col gap-0.5',
                              active
                                ? 'bg-[#612bd3]/20 border-[#fc69ff] text-white'
                                : 'bg-[#0b0b0f] border-white/10 text-zinc-400 hover:text-white hover:border-white/25'
                            )}
                          >
                            <span className="text-[12px] font-semibold">
                              {cat.label}
                            </span>
                            <span className="text-[10.5px] text-zinc-500 line-clamp-1">
                              {cat.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dismantle & Macro Cutaway Toggles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-[#0b0b0f] border border-white/10">
                      <div className="flex flex-col">
                        <span className="text-[12px] font-medium text-zinc-200">
                          Exploded / Dismantle Views
                        </span>
                        <span className="text-[10px] text-zinc-500">
                          Separate assemblies &amp; internal layers
                        </span>
                      </div>
                      <Slider
                        value={explodedDismantle ? 'on' : 'off'}
                        fill={true}
                        label="Exploded / Dismantle Views"
                        onChange={(val) => {
                          markLocalEdit();
                          setPresetId(null);
                          setExplodedDismantle(val === 'on');
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-[#0b0b0f] border border-white/10">
                      <div className="flex flex-col">
                        <span className="text-[12px] font-medium text-zinc-200">
                          Macro Cutaways &amp; Callouts
                        </span>
                        <span className="text-[10px] text-zinc-500">
                          Close-up detail shots with label pins
                        </span>
                      </div>
                      <Slider
                        value={macroCutaways ? 'on' : 'off'}
                        fill={true}
                        label="Macro Cutaways & Callouts"
                        onChange={(val) => {
                          markLocalEdit();
                          setPresetId(null);
                          setMacroCutaways(val === 'on');
                        }}
                      />
                    </div>
                  </div>
                </>
              )}

              {activeSettingsTab === 'cinematography' && (
                <div className="flex flex-col gap-3.5">
                  {/* Camera Pacing */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-semibold text-zinc-200">
                      Camera Pacing
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {CAMERA_ENERGY_OPTIONS.map((opt) => {
                        const active = cameraEnergy === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              markLocalEdit();
                              setPresetId(null);
                              setCameraEnergy(opt.value);
                            }}
                            className={clsx(
                              'h-8 px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer',
                              active
                                ? 'bg-[#612bd3]/25 border-[#fc69ff] text-white'
                                : 'bg-[#0b0b0f] border-white/10 text-zinc-400 hover:text-white'
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Color Mood */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-semibold text-zinc-200">
                      Color Mood
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {COLOR_MOOD_OPTIONS.map((opt) => {
                        const active = colorMood === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              markLocalEdit();
                              setPresetId(null);
                              setColorMood(opt.value);
                            }}
                            className={clsx(
                              'h-8 px-3 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer',
                              active
                                ? 'bg-[#612bd3]/25 border-[#fc69ff] text-white'
                                : 'bg-[#0b0b0f] border-white/10 text-zinc-400 hover:text-white'
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* HUD & Callouts */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-semibold text-zinc-200">
                      HUD &amp; Callouts
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {HUD_STYLE_OPTIONS.map((opt) => {
                        const active = hudStyle === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              markLocalEdit();
                              setPresetId(null);
                              setHudStyle(opt.value);
                            }}
                            className={clsx(
                              'h-8 px-3 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer',
                              active
                                ? 'bg-[#612bd3]/25 border-[#fc69ff] text-white'
                                : 'bg-[#0b0b0f] border-white/10 text-zinc-400 hover:text-white'
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* VFX & Particle Density + Transition Style */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[12px] font-semibold text-zinc-200">
                        VFX &amp; Particle Density
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {VFX_DENSITY_OPTIONS.map((opt) => {
                          const active = vfxDensity === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                markLocalEdit();
                                setPresetId(null);
                                setVfxDensity(opt.value);
                              }}
                              className={clsx(
                                'h-8 px-2 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer',
                                active
                                  ? 'bg-[#612bd3]/25 border-[#fc69ff] text-white'
                                  : 'bg-[#0b0b0f] border-white/10 text-zinc-400 hover:text-white'
                              )}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[12px] font-semibold text-zinc-200">
                        Transition Style
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {TRANSITION_STYLE_OPTIONS.map((opt) => {
                          const active = transitionStyle === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                markLocalEdit();
                                setPresetId(null);
                                setTransitionStyle(opt.value);
                              }}
                              className={clsx(
                                'h-8 px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer',
                                active
                                  ? 'bg-[#612bd3]/25 border-[#fc69ff] text-white'
                                  : 'bg-[#0b0b0f] border-white/10 text-zinc-400 hover:text-white'
                              )}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Optional Director Notes */}
                  <div className="flex flex-col gap-1.5 pt-1 border-t border-white/10">
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span className="font-semibold text-zinc-300">
                        Director Notes (Optional)
                      </span>
                      <span className="font-mono">
                        1080×1920 • 7-Pillar QA + NVENC
                      </span>
                    </div>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional director notes (e.g. emphasize cutaway view)"
                      className="w-full h-9 px-3 rounded-lg bg-[#0b0b0f] border border-white/10 text-[12px] text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#612bd3]"
                    />
                  </div>
                </div>
              )}

              {activeSettingsTab === 'audio' && (
                <div className="flex flex-col gap-3">
                  {/* Master Audio Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-zinc-200">
                      Master Audio
                    </span>
                    <div className="inline-flex p-0.5 rounded-lg bg-[#0b0b0f] border border-white/10 gap-0.5">
                      {(
                        [
                          { val: true, label: 'With Audio' },
                          { val: false, label: 'Silent / No Audio' },
                        ] as const
                      ).map((opt) => {
                        const active = audioEnabled === opt.val;
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              markLocalEdit();
                              setAudioEnabled(opt.val);
                            }}
                            className={clsx(
                              'h-7 px-3 rounded-md text-[11px] font-semibold transition-colors cursor-pointer',
                              active
                                ? opt.val
                                  ? 'bg-[#612bd3] text-white'
                                  : 'bg-zinc-700 text-white'
                                : 'text-zinc-400 hover:text-white'
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Individual Track Toggles when Audio is ON */}
                  {audioEnabled && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {(
                          [
                            {
                              label: 'Voiceover',
                              enabled: voiceoverEnabled,
                              onToggle: (v: boolean) => {
                                markLocalEdit();
                                setVoiceoverEnabled(v);
                              },
                            },
                            {
                              label: 'SFX',
                              enabled: sfxEnabled,
                              onToggle: (v: boolean) => {
                                markLocalEdit();
                                setSfxEnabled(v);
                              },
                            },
                            {
                              label: 'Background Music',
                              enabled: bgmEnabled,
                              onToggle: (v: boolean) => {
                                markLocalEdit();
                                setBgmEnabled(v);
                              },
                            },
                          ] as const
                        ).map((track) => (
                          <div
                            key={track.label}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0b0b0f] border border-white/10"
                          >
                            <span className="text-[12px] font-medium text-zinc-200">
                              {track.label}
                            </span>
                            <Slider
                              value={track.enabled ? 'on' : 'off'}
                              fill={true}
                              label={track.label}
                              onChange={(val) => track.onToggle(val === 'on')}
                            />
                          </div>
                        ))}
                      </div>

                      {/* SFX Intensity Segmented Selector when SFX is ON */}
                      {sfxEnabled && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-[12px] font-medium text-zinc-300">
                            SFX Intensity
                          </span>
                          <div className="inline-flex p-0.5 rounded-lg bg-[#0b0b0f] border border-white/10 gap-0.5">
                            {SFX_INTENSITY_OPTIONS.map((opt) => {
                              const active = sfxIntensity === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => {
                                    markLocalEdit();
                                    setPresetId(null);
                                    setSfxIntensity(opt.value);
                                  }}
                                  className={clsx(
                                    'h-7 px-3 rounded-md text-[11px] font-semibold transition-colors cursor-pointer',
                                    active
                                      ? 'bg-[#612bd3]/30 text-[#fc69ff] border border-[#612bd3]/60'
                                      : 'text-zinc-400 hover:text-white border border-transparent'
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

              {activeSettingsTab === 'channels' && (
                <div className="flex flex-col gap-4">
                  {/* Connected Socials + Auto-Post */}
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-zinc-200">
                        {t('studio_channels', 'Connected Socials')}
                      </span>
                      <span className="text-[11px] font-mono text-zinc-400">
                        {activeChannelCount} selected •{' '}
                        {autoPost ? 'Auto-Post ON' : 'Manual'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {CHANNEL_OPTIONS.map((channel) => {
                        const active = selectedChannels[channel.key];
                        const connectedCount =
                          (connectedByChannel[channel.key] || []).length;
                        return (
                          <button
                            key={channel.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleChannel(channel.key)}
                            className={clsx(
                              'h-8 px-3 rounded-full border inline-flex items-center gap-1.5 text-[12px] font-semibold transition-colors cursor-pointer',
                              active
                                ? 'bg-[#612bd3]/25 border-[#612bd3] text-white'
                                : 'bg-[#0b0b0f] border-white/10 text-zinc-400 hover:text-white'
                            )}
                          >
                            <PlatformIcon
                              identifier={channel.key}
                              size={15}
                              iconClassName="w-[15px] h-[15px] rounded-full shrink-0"
                            />
                            <span>
                              {channel.key === 'x'
                                ? 'X'
                                : channel.label.split(' ')[0]}
                            </span>
                            <span
                              className={clsx(
                                'w-1.5 h-1.5 rounded-full',
                                connectedCount > 0
                                  ? 'bg-emerald-400'
                                  : 'bg-zinc-500'
                              )}
                            />
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg bg-[#0b0b0f] border border-white/10">
                      <span className="text-[12px] font-semibold text-zinc-200">
                        {t('studio_auto_post', 'Auto-Post when ready')}
                      </span>
                      <Slider
                        value={autoPost ? 'on' : 'off'}
                        fill={true}
                        label="Auto-Post"
                        onChange={(val) => {
                          markLocalEdit();
                          setAutoPost(val === 'on');
                        }}
                      />
                    </div>
                  </div>

                  {/* Caption */}
                  <div className="flex flex-col gap-1.5 pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-zinc-200">
                        {t('studio_caption', 'Social Caption')}
                      </span>
                      <span
                        className={clsx(
                          'text-[10px] font-mono px-1.5 py-0.5 rounded border',
                          xRemaining < 0
                            ? 'bg-red-500/15 border-red-500/30 text-red-300'
                            : xRemaining <= 25
                            ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                            : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        )}
                      >
                        X: {caption.length}/{X_CHAR_LIMIT}
                      </span>
                    </div>
                    <textarea
                      id="studio-caption"
                      rows={3}
                      value={caption}
                      onChange={(e) => {
                        setCaptionDirty(true);
                        setCaption(e.target.value);
                      }}
                      placeholder="Write a caption for Instagram, X, and Facebook..."
                      className="w-full p-2.5 rounded-lg bg-[#0b0b0f] border border-white/10 text-[12px] text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#612bd3] transition-colors resize-y"
                    />
                  </div>

                  {/* Schedule */}
                  <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-zinc-200">
                        {t('studio_schedule_label', 'Schedule')}
                      </span>
                      <span className="text-[11px] font-mono text-zinc-400">
                        {currentScheduleLabel}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SCHEDULE_PRESETS.map((preset) => {
                        const active = schedulePreset === preset.key;
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() => handleSelectPreset(preset.key)}
                            className={clsx(
                              'h-7 px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer',
                              active
                                ? 'bg-[#612bd3]/25 border-[#612bd3] text-white'
                                : 'bg-[#0b0b0f] border-white/10 text-zinc-400 hover:text-white'
                            )}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      id="studio-schedule-datetime"
                      type="datetime-local"
                      value={scheduleAt}
                      onChange={(e) => {
                        setScheduleAt(e.target.value);
                        setSchedulePreset(e.target.value ? 'custom' : 'now');
                      }}
                      style={{ colorScheme: 'dark' }}
                      className="w-full h-9 px-3 rounded-lg bg-[#0b0b0f] border border-white/10 text-[12px] text-white focus:outline-none focus:border-[#612bd3] transition-colors"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </form>

        {/* RIGHT PREVIEW & OUTPUT RAIL (lg:col-span-4) */}
        <div className="lg:col-span-4 flex flex-col gap-4 min-w-0">
          {/* Studio Monitor Frame */}
          <div className="rounded-xl bg-[#131318] border border-white/10 p-4 flex flex-col gap-3.5 shadow-xl shadow-black/20">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-[14px] font-bold text-white tracking-tight">
                    {t('studio_latest_preview', 'Studio Monitor')}
                  </h2>
                  {runningJob ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#612bd3]/25 border border-[#fc69ff]/40 text-[#fc69ff]">
                      {runningJob.status || 'Rendering'}
                    </span>
                  ) : pausedJob ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300">
                      Paused (Credits/Quota)
                    </span>
                  ) : activePreview ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                      Ready
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-400">
                      Idle
                    </span>
                  )}
                </div>
                <p
                  className="text-[11px] text-zinc-400 truncate mt-0.5"
                  title={activePreview?.filename || ''}
                >
                  {runningJob
                    ? runningJob.topic || runningJob.prompt || `Job #${runningJob.id}`
                    : activePreview
                    ? activePreview.filename
                    : 'No rendered MP4 yet.'}
                </p>
              </div>
              {activePreview?.url && (
                <a
                  href={activePreview.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-semibold px-2.5 h-7 inline-flex items-center rounded-lg bg-[#0b0b0f] border border-white/10 text-zinc-200 hover:text-white hover:border-[#fc69ff]/50 transition-colors shrink-0"
                >
                  Open MP4
                </a>
              )}
            </div>

            {/* Paused Job Checkpoint Card */}
            {pausedJob && (
              <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-amber-200 truncate">
                    {pausedJob.topic || pausedJob.prompt || `Job #${pausedJob.id}`}
                  </span>
                  {pausedJob.resumeStage && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/35 text-amber-200 shrink-0">
                      {pausedJob.resumeStage}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-amber-200/85 leading-snug">
                  {pausedJob.pausedReason ||
                    'Paused due to credits/quota limit. Switch agy account and click Resume to continue from checkpoint.'}
                </p>
                <div className="flex items-center justify-end">
                  <Button
                    type="button"
                    loading={resumingJobId === pausedJob.id}
                    onClick={() => handleResumeJob(pausedJob)}
                    className="rounded-lg !bg-amber-500 hover:!bg-amber-400 !text-black font-semibold text-[11px] !h-7 px-3"
                  >
                    Resume
                  </Button>
                </div>
              </div>
            )}

            {/* Slim Progress Bar when Rendering */}
            {runningJob && (() => {
              const etaText = formatRemainingEta(
                runningJob.startedAt || runningJob.createdAt || runningJob.created_at,
                runningProgress
              );
              const latestLog =
                getJobLogLines(runningJob).slice(-1)[0] ||
                runningJob.message ||
                runningJob.stage ||
                '';
              const activeStepIdx = PIPELINE_STEPS.reduce(
                (acc, step, idx) => (runningProgress >= step.minPct ? idx : acc),
                0
              );
              return (
                <div className="rounded-lg bg-[#0b0b0f] border border-white/10 p-2.5 flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => setProgressExpanded((v) => !v)}
                    className="w-full text-left flex flex-col gap-1.5 cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-zinc-300 font-medium truncate">
                        Rendering{' '}
                        {runningJob.skill ||
                          (runningJob.mode === '2d'
                            ? '/2d-explainer'
                            : '/3d-explainer')}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] text-zinc-500 group-hover:text-zinc-300 transition-colors">
                          {progressExpanded ? 'Hide steps' : 'Click to view steps'}
                        </span>
                        <span className="font-mono text-[#fc69ff]">
                          {runningProgress}%
                        </span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className={clsx(
                            'text-zinc-400 transition-transform duration-200',
                            progressExpanded && 'rotate-180'
                          )}
                        >
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#612bd3] to-[#fc69ff] transition-all duration-500"
                        style={{ width: `${runningProgress}%` }}
                      />
                    </div>
                  </button>

                  {progressExpanded && (
                    <div className="mt-1.5 pt-2 border-t border-white/10 flex flex-col gap-2">
                      {etaText && (
                        <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono">
                          <span>{etaText}</span>
                          <span className="text-[#fc69ff]">{runningProgress}%</span>
                        </div>
                      )}
                      <div className="flex flex-col gap-1">
                        {PIPELINE_STEPS.map((step, idx) => {
                          const isDone =
                            runningProgress >= 100 || idx < activeStepIdx;
                          const isActive =
                            runningProgress < 100 && idx === activeStepIdx;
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

            {/* Compact 9:16 Video Previewer */}
            <div className="w-full rounded-xl bg-[#0b0b0f] border border-white/10 p-3 flex justify-center">
              <div className="w-full max-w-[240px] mx-auto aspect-[9/16] max-h-[420px] rounded-lg bg-black border border-white/10 overflow-hidden flex items-center justify-center">
                {activePreview?.url ? (
                  <video
                    key={activePreview.url}
                    src={activePreview.url}
                    controls
                    playsInline
                    className="w-full h-full object-contain rounded-lg"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 p-4 text-center text-zinc-500">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="28"
                      height="28"
                      viewBox="0 0 24 24"
                      fill="none"
                      className="opacity-50"
                    >
                      <path
                        d="M15 10L19.5528 7.72361C20.2177 7.39116 21 7.87465 21 8.61803V15.382C21 16.1253 20.2177 16.6088 19.5528 16.2764L15 14M5 18H13C14.1046 18 15 17.1046 15 16V8C15 6.89543 14.1046 6 13 6H5C3.89543 6 3 6.89543 3 8V16C3 17.1046 3.89543 18 5 18Z"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="text-[11px]">No 9:16 MP4 yet</span>
                  </div>
                )}
              </div>
            </div>

            {/* Publish Actions */}
            <div className="grid grid-cols-2 gap-2.5">
              <Button
                loading={schedulingVideo}
                disabled={!activePreview || postingVideo}
                onClick={() => publishPreviewVideo(false)}
                secondary={true}
                className="w-full rounded-xl border border-[#612bd3]/60 bg-[#612bd3]/15 text-white font-semibold text-[12px] !h-9 hover:bg-[#612bd3]/25"
              >
                {t('studio_schedule_calendar', 'Schedule')}
              </Button>
              <Button
                loading={postingVideo}
                disabled={!activePreview || schedulingVideo}
                onClick={() => publishPreviewVideo(true)}
                className="w-full rounded-xl !bg-[#612bd3] hover:!bg-[#7038e4] text-white font-semibold text-[12px] !h-9"
              >
                {t('studio_post_now', 'Post Now')}
              </Button>
            </div>
          </div>

          {/* Compact Recent Outputs / Quick Actions */}
          <div className="rounded-xl bg-[#131318] border border-white/10 p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-zinc-200">
                Recent Outputs
              </span>
              <span className="text-[11px] font-mono text-zinc-500">
                {newestFirstVideos.length} total
              </span>
            </div>

            {newestFirstVideos.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                {newestFirstVideos.slice(0, 3).map((vid) => (
                  <a
                    key={vid.filename}
                    href={vid.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0b0b0f] border border-white/10 hover:border-[#fc69ff]/40 transition-colors group"
                  >
                    <span className="text-[11px] font-mono text-zinc-300 truncate group-hover:text-white">
                      {vid.filename}
                    </span>
                    <span className="text-[10px] font-semibold text-[#fc69ff] shrink-0">
                      MP4 ↗
                    </span>
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-zinc-500">
                Rendered videos will appear here.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

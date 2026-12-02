export type StudioMode = '3d' | '2d';
export type TargetChannelKey = 'instagram' | 'x' | 'facebook';
export type SfxIntensity = 'subtle' | 'balanced' | 'intense';
export type StudioDuration = '10s' | '15s' | '30s' | '60s';
export type SceneCountOption = 'auto' | 4 | 6 | 8 | 10 | 12 | 16;
export type VideoCategory =
  | 'explainer_dismantle'
  | 'story_animation'
  | 'process_breakdown'
  | 'cinematic_showcase';
export type CameraEnergy = 'calm' | 'balanced' | 'dynamic' | 'intense';
export type ColorMood =
  | 'studio_neutral'
  | 'cyber_neon'
  | 'blueprint_cyan'
  | 'warm_cinematic'
  | 'high_contrast';
export type HudStyle =
  | 'none'
  | 'minimal'
  | 'telemetry'
  | 'cad_callouts'
  | 'kinetic_labels';
export type VfxDensity = 'clean' | 'balanced' | 'rich';
export type TransitionStyle =
  | 'smooth_morph'
  | 'beat_cut'
  | 'whip_pan'
  | 'dissolve'
  | 'glitch_slice';
export type PresetId =
  | 'engineering_dismantle'
  | 'tactical_hud'
  | 'colored_cad'
  | 'story_documentary'
  | 'kinetic_2d';
export type StudioSettingsTab =
  | 'scenes'
  | 'cinematography'
  | 'audio'
  | 'channels';
export type AutomationSettingsTab = 'scenes' | 'cinematography' | 'audio';
export type AutomationSubTab = 'saved' | 'builder' | 'runs';

export interface ProductionPreset {
  id: PresetId;
  label: string;
  badge: string;
  description: string;
  mode: StudioMode;
  visualStyle: VisualStyleId;
  duration: StudioDuration;
  sceneCount: SceneCountOption;
  videoCategory: VideoCategory;
  explodedDismantle: boolean;
  macroCutaways: boolean;
  cameraEnergy: CameraEnergy;
  colorMood: ColorMood;
  hudStyle: HudStyle;
  vfxDensity: VfxDensity;
  transitionStyle: TransitionStyle;
  sfxIntensity: SfxIntensity;
}
export type VisualStyleId =
  | 'cinematic_3d'
  | 'dot_matrix_3d'
  | 'blueprint_3d'
  | 'blueprint_colored_3d'
  | 'cyberpunk_3d'
  | 'stylized_3d'
  | 'hologram_3d'
  | 'isometric_3d'
  | 'after_effects'
  | 'pixel_art'
  | 'dot_matrix'
  | 'minimal_vector'
  | 'blueprint_2d'
  | 'kinetic_typo'
  | 'hud_telemetry'
  | 'retro_crt';

export interface VisualStyleOption {
  id: VisualStyleId;
  label: string;
  description: string;
  mode: StudioMode;
}

export interface AudioMixConfig {
  audioEnabled: boolean;
  voiceoverEnabled: boolean;
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  sfxIntensity: SfxIntensity;
}

export interface IntegrationItem {
  id: string;
  name: string;
  identifier: string;
  picture?: string;
  disabled?: boolean;
  display?: string;
}

export interface StudioJobLogEntry {
  timestamp?: string;
  message?: string;
  status?: string;
  progress?: number;
}

export interface StudioPostedResult {
  postId?: string;
  integrationId?: string;
  platform?: string;
  name?: string;
}

export type StudioJobStatus =
  | 'queued'
  | 'pending'
  | 'generating'
  | 'rendering'
  | 'processing'
  | 'uploading'
  | 'posting'
  | 'scheduled'
  | 'posted'
  | 'completed'
  | 'done'
  | 'paused'
  | 'failed'
  | 'error'
  | 'cancelled'
  | 'canceled'
  | (string & {});

export interface StudioJob {
  id: string | number;
  topic?: string;
  prompt?: string;
  mode?: string;
  skill?: string;
  status: StudioJobStatus;
  pausedReason?: string;
  resumeProjectDir?: string;
  resumeStage?: string;
  progress?: number;
  stage?: string;
  currentStage?: string;
  step?: string;
  stages?: Record<string, string> | { name?: string; status?: string }[];
  activeAgent?: string;
  agent?: string;
  qaRound?: number;
  qa_round?: number;
  frame?: number;
  currentFrame?: number;
  totalFrames?: number;
  videoUrl?: string;
  video_url?: string;
  videoFile?: string;
  video_file?: string;
  videoPath?: string;
  mediaId?: string;
  error?: string;
  postError?: string;
  log?: string;
  logs?: string;
  history?: StudioJobLogEntry[];
  message?: string;
  postiz_response?: string;
  caption?: string;
  scheduleAt?: string | null;
  schedule_at?: string | null;
  autoPost?: boolean;
  auto_post?: boolean;
  channels?: string[];
  platforms?: string[];
  posts?: StudioPostedResult[];
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface WorkerStatusResponse {
  online?: boolean;
  isOnline?: boolean;
  status?: string;
  model?: string | null;
  gpu?: string | null;
  lastSeenAt?: string | number | null;
  lastHeartbeat?: string | number | null;
  last_heartbeat?: string | number | null;
  heartbeatAt?: string | number | null;
  updatedAt?: string | number | null;
  secondsAgo?: number | null;
  ageSeconds?: number | null;
  lastSeenSeconds?: number | null;
  workerId?: string | null;
  worker_id?: string | null;
  activeJobId?: string | number | null;
  currentJobId?: string | number | null;
  activeAgent?: string | null;
}

export interface StudioTopicItem {
  id: string | number;
  topic: string;
  mode: StudioMode;
  category?: string;
  status?: string;
  createdAt?: string;
}

export interface StudioVideoItem {
  id?: string | number;
  filename: string;
  sizeMb: number;
  url: string;
  createdAt?: string;
  modifiedAt?: string;
  synced?: boolean;
  mediaId?: string;
  jobId?: string | number;
}

export type StageKey =
  | 'spec'
  | 'visual'
  | 'audio'
  | 'qa'
  | 'render'
  | 'autopost';

export type StageStatus = 'pending' | 'active' | 'done' | 'error';

export interface DerivedStage {
  key: StageKey;
  label: string;
  agent: string;
  status: StageStatus;
}

export interface DerivedPipelineState {
  progress: number;
  stages: DerivedStage[];
  activeAgent: string;
  qaRound: number | null;
  frameCurrent: number;
  frameTotal: number;
  isActive: boolean;
  isPaused: boolean;
  isFailed: boolean;
  isCancelled: boolean;
  isFinished: boolean;
}

export const CHANNEL_OPTIONS: {
  key: TargetChannelKey;
  label: string;
  shortLabel: string;
  identifiers: string[];
  connectOrder: string[];
}[] = [
  {
    key: 'instagram',
    label: 'Instagram',
    shortLabel: 'IG',
    identifiers: ['instagram', 'instagram-standalone'],
    connectOrder: ['instagram', 'instagram-standalone'],
  },
  {
    key: 'x',
    label: 'X (Twitter)',
    shortLabel: 'X',
    identifiers: ['x'],
    connectOrder: ['x'],
  },
  {
    key: 'facebook',
    label: 'Facebook',
    shortLabel: 'FB',
    identifiers: ['facebook'],
    connectOrder: ['facebook'],
  },
];

export const MODE_OPTIONS: {
  value: StudioMode;
  title: string;
  skill: string;
  description: string;
}[] = [
  {
    value: '3d',
    title: '3D Explainer',
    skill: '/3d-explainer',
    description: 'Blender Cycles 3D mechanical & spatial breakdowns',
  },
  {
    value: '2d',
    title: '2D Motion Graphics',
    skill: '/2d-explainer',
    description: 'Manim & SVG animated diagrams and kinetic typography',
  },
];

export const VISUAL_STYLES_3D: VisualStyleOption[] = [
  {
    id: 'cinematic_3d',
    label: 'Cinematic 3D',
    description: 'Photoreal PBR lighting, volumetric depth & smooth camera',
    mode: '3d',
  },
  {
    id: 'dot_matrix_3d',
    label: 'Dot Matrix 3D',
    description: 'Volumetric 3D LED dot-matrix point cloud & glowing depth',
    mode: '3d',
  },
  {
    id: 'blueprint_3d',
    label: 'CAD Blueprint (Cyan)',
    description: 'Glowing cyan technical wireframe & CAD schematics',
    mode: '3d',
  },
  {
    id: 'blueprint_colored_3d',
    label: 'CAD Blueprint (Colored)',
    description: 'Multi-color engineering CAD cutaway & shaded parts',
    mode: '3d',
  },
  {
    id: 'cyberpunk_3d',
    label: 'Cyberpunk / Neon',
    description: 'Dark chrome, neon rim lights & futuristic HUD',
    mode: '3d',
  },
  {
    id: 'stylized_3d',
    label: '3D Clay / Stylized',
    description: 'Clean matte pastel studio look & soft shadows',
    mode: '3d',
  },
  {
    id: 'hologram_3d',
    label: '3D Hologram / Glass',
    description: 'Translucent Fresnel glass & sci-fi projection',
    mode: '3d',
  },
  {
    id: 'isometric_3d',
    label: 'Isometric Diorama',
    description: 'Crisp isometric 3D cutaway & miniature stage',
    mode: '3d',
  },
];

export const VISUAL_STYLES_2D: VisualStyleOption[] = [
  {
    id: 'after_effects',
    label: 'After Effects Motion',
    description: 'Kinetic typography, bezier curves & motion blur',
    mode: '2d',
  },
  {
    id: 'pixel_art',
    label: 'Pixel Art',
    description: 'Crisp retro pixel grid & 16-bit animated sprites',
    mode: '2d',
  },
  {
    id: 'dot_matrix',
    label: 'Dot Matrix / LED',
    description: 'Glowing halftone & LED matrix display',
    mode: '2d',
  },
  {
    id: 'minimal_vector',
    label: 'Minimalist Vector',
    description: 'Clean flat editorial shapes & smooth easing',
    mode: '2d',
  },
  {
    id: 'blueprint_2d',
    label: '2D Technical Blueprint',
    description: 'Animated schematic lines & precision callouts',
    mode: '2d',
  },
  {
    id: 'kinetic_typo',
    label: 'Kinetic Typography',
    description: 'High-impact bold animated type & rhythmic cuts',
    mode: '2d',
  },
  {
    id: 'hud_telemetry',
    label: 'HUD / Telemetry UI',
    description: 'Futuristic data panels, waveforms & radar sweeps',
    mode: '2d',
  },
  {
    id: 'retro_crt',
    label: 'Retro Synth / CRT',
    description: 'Scanlines, chromatic aberration & glowing synth grid',
    mode: '2d',
  },
];

export const SFX_INTENSITY_OPTIONS: { value: SfxIntensity; label: string }[] = [
  { value: 'subtle', label: 'Subtle' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'intense', label: 'Intense' },
];

export const DEFAULT_AUDIO_MIX_CONFIG: AudioMixConfig = {
  audioEnabled: true,
  voiceoverEnabled: true,
  sfxEnabled: true,
  bgmEnabled: true,
  sfxIntensity: 'balanced',
};

export const SCENE_COUNT_OPTIONS: SceneCountOption[] = [
  'auto',
  4,
  6,
  8,
  10,
  12,
  16,
];

export const VIDEO_CATEGORY_OPTIONS: {
  value: VideoCategory;
  label: string;
  description: string;
}[] = [
  {
    value: 'explainer_dismantle',
    label: 'Explainer & Dismantle',
    description: 'Mechanical cutaways, exploded assemblies & part callouts',
  },
  {
    value: 'story_animation',
    label: 'Story Animation',
    description: 'Narrative pacing, character/scene arcs & cinematic flow',
  },
  {
    value: 'process_breakdown',
    label: 'Process Breakdown',
    description: 'Step-by-step systems, pipelines & data flow diagrams',
  },
  {
    value: 'cinematic_showcase',
    label: 'Cinematic Showcase',
    description: 'High-impact hero reveals, dramatic lighting & motion',
  },
];

export const CAMERA_ENERGY_OPTIONS: { value: CameraEnergy; label: string }[] = [
  { value: 'calm', label: 'Calm / Glide' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'dynamic', label: 'Dynamic Orbit' },
  { value: 'intense', label: 'Intense / Fast' },
];

export const COLOR_MOOD_OPTIONS: { value: ColorMood; label: string }[] = [
  { value: 'studio_neutral', label: 'Studio Neutral' },
  { value: 'cyber_neon', label: 'Cyber Neon' },
  { value: 'blueprint_cyan', label: 'Blueprint Cyan' },
  { value: 'warm_cinematic', label: 'Warm Cinematic' },
  { value: 'high_contrast', label: 'High Contrast' },
];

export const HUD_STYLE_OPTIONS: { value: HudStyle; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'telemetry', label: 'Telemetry HUD' },
  { value: 'cad_callouts', label: 'CAD Callouts' },
  { value: 'kinetic_labels', label: 'Kinetic Labels' },
];

export const VFX_DENSITY_OPTIONS: { value: VfxDensity; label: string }[] = [
  { value: 'clean', label: 'Clean' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'rich', label: 'Rich Particles' },
];

export const TRANSITION_STYLE_OPTIONS: {
  value: TransitionStyle;
  label: string;
}[] = [
  { value: 'smooth_morph', label: 'Smooth Morph' },
  { value: 'beat_cut', label: '128 BPM Beat Cut' },
  { value: 'whip_pan', label: 'Whip Pan' },
  { value: 'dissolve', label: 'Cinematic Dissolve' },
  { value: 'glitch_slice', label: 'Glitch Slice' },
];

export const PRODUCTION_PRESETS: ProductionPreset[] = [
  {
    id: 'engineering_dismantle',
    label: 'Engineering Dismantle (128 BPM)',
    badge: '3D • 128 BPM',
    description: 'Exploded mechanical views, CAD callouts & beat-synced cuts',
    mode: '3d',
    visualStyle: 'cinematic_3d',
    duration: '60s',
    sceneCount: 12,
    videoCategory: 'explainer_dismantle',
    explodedDismantle: true,
    macroCutaways: true,
    cameraEnergy: 'intense',
    colorMood: 'studio_neutral',
    hudStyle: 'cad_callouts',
    vfxDensity: 'rich',
    transitionStyle: 'whip_pan',
    sfxIntensity: 'intense',
  },
  {
    id: 'tactical_hud',
    label: 'Tactical HUD & Telemetry',
    badge: '2D • HUD',
    description: 'Data waveforms, radar sweeps, cyber neon & glitch transitions',
    mode: '2d',
    visualStyle: 'hud_telemetry',
    duration: '30s',
    sceneCount: 8,
    videoCategory: 'process_breakdown',
    explodedDismantle: false,
    macroCutaways: true,
    cameraEnergy: 'dynamic',
    colorMood: 'cyber_neon',
    hudStyle: 'telemetry',
    vfxDensity: 'rich',
    transitionStyle: 'glitch_slice',
    sfxIntensity: 'intense',
  },
  {
    id: 'colored_cad',
    label: 'Colored CAD Cutaway',
    badge: '3D • CAD',
    description: 'Multi-color shaded CAD parts, precision callouts & smooth morphs',
    mode: '3d',
    visualStyle: 'blueprint_colored_3d',
    duration: '30s',
    sceneCount: 6,
    videoCategory: 'explainer_dismantle',
    explodedDismantle: true,
    macroCutaways: true,
    cameraEnergy: 'balanced',
    colorMood: 'blueprint_cyan',
    hudStyle: 'cad_callouts',
    vfxDensity: 'clean',
    transitionStyle: 'smooth_morph',
    sfxIntensity: 'balanced',
  },
  {
    id: 'story_documentary',
    label: 'Story & Documentary',
    badge: '3D • 60s',
    description: 'Warm cinematic lighting, calm camera glides & narrative pacing',
    mode: '3d',
    visualStyle: 'cinematic_3d',
    duration: '60s',
    sceneCount: 10,
    videoCategory: 'story_animation',
    explodedDismantle: false,
    macroCutaways: false,
    cameraEnergy: 'calm',
    colorMood: 'warm_cinematic',
    hudStyle: 'minimal',
    vfxDensity: 'balanced',
    transitionStyle: 'dissolve',
    sfxIntensity: 'subtle',
  },
  {
    id: 'kinetic_2d',
    label: '2D Kinetic Motion',
    badge: '2D • Kinetic',
    description: 'Bold animated typography, whip pans & high-contrast energy',
    mode: '2d',
    visualStyle: 'kinetic_typo',
    duration: '30s',
    sceneCount: 8,
    videoCategory: 'cinematic_showcase',
    explodedDismantle: false,
    macroCutaways: true,
    cameraEnergy: 'intense',
    colorMood: 'high_contrast',
    hudStyle: 'kinetic_labels',
    vfxDensity: 'rich',
    transitionStyle: 'whip_pan',
    sfxIntensity: 'intense',
  },
];

export function formatSecondsPerScene(
  duration: StudioDuration,
  sceneCount: SceneCountOption
): string {
  if (sceneCount === 'auto') return 'Auto pacing';
  const totalSec = duration === '15s' ? 15 : duration === '60s' ? 60 : 30;
  const perScene = totalSec / sceneCount;
  const rounded =
    Math.abs(perScene - Math.round(perScene)) < 0.05
      ? String(Math.round(perScene))
      : perScene.toFixed(1);
  return `~${rounded}s/scene`;
}

export const STUDIO_CREATE_PREFS_STORAGE_KEY = 'loopcut_studio_create_prefs_v1';

export interface StudioCreatePreferences {
  mode: StudioMode;
  visualStyle: VisualStyleId;
  duration: StudioDuration;
  presetId: PresetId | null;
  sceneCount: SceneCountOption;
  videoCategory: VideoCategory;
  explodedDismantle: boolean;
  macroCutaways: boolean;
  cameraEnergy: CameraEnergy;
  colorMood: ColorMood;
  hudStyle: HudStyle;
  vfxDensity: VfxDensity;
  transitionStyle: TransitionStyle;
  audioEnabled: boolean;
  voiceoverEnabled: boolean;
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  sfxIntensity: SfxIntensity;
  platforms: TargetChannelKey[];
  autoPost: boolean;
  activeSettingsTab: StudioSettingsTab;
}

export const DEFAULT_STUDIO_CREATE_PREFERENCES: StudioCreatePreferences = {
  mode: '3d',
  visualStyle: 'cinematic_3d',
  duration: '60s',
  presetId: 'engineering_dismantle',
  sceneCount: 12,
  videoCategory: 'explainer_dismantle',
  explodedDismantle: true,
  macroCutaways: true,
  cameraEnergy: 'intense',
  colorMood: 'studio_neutral',
  hudStyle: 'cad_callouts',
  vfxDensity: 'rich',
  transitionStyle: 'whip_pan',
  audioEnabled: DEFAULT_AUDIO_MIX_CONFIG.audioEnabled,
  voiceoverEnabled: DEFAULT_AUDIO_MIX_CONFIG.voiceoverEnabled,
  sfxEnabled: DEFAULT_AUDIO_MIX_CONFIG.sfxEnabled,
  bgmEnabled: DEFAULT_AUDIO_MIX_CONFIG.bgmEnabled,
  sfxIntensity: 'intense',
  platforms: ['instagram', 'x', 'facebook'],
  autoPost: true,
  activeSettingsTab: 'scenes',
};

export function getVisualStylesForMode(mode: StudioMode): VisualStyleOption[] {
  return mode === '2d' ? VISUAL_STYLES_2D : VISUAL_STYLES_3D;
}

export function getDefaultVisualStyle(mode: StudioMode): VisualStyleId {
  return mode === '2d' ? 'after_effects' : 'cinematic_3d';
}

export const PIPELINE_STAGES: {
  key: StageKey;
  label: string;
  agent: string;
}[] = [
  { key: 'spec', label: 'Spec & Score', agent: 'Spec Architect' },
  { key: 'visual', label: 'Visual Build', agent: '3D/2D Visual Agent' },
  { key: 'audio', label: 'Kokoro Audio', agent: 'Kokoro TTS Engine' },
  { key: 'qa', label: '7-Pillar QA', agent: '7-Pillar QA Critic' },
  { key: 'render', label: 'NVENC Render', agent: 'NVENC GPU Encoder' },
  { key: 'autopost', label: 'LoopCut Auto-Post', agent: 'LoopCut Publisher' },
];

export const QUICK_HASHTAGS = [
  '#3danimation',
  '#engineering',
  '#howitworks',
  '#explained',
  '#motiongraphics',
  '#science',
  '#ai',
  '#tech',
];

export const STATUS_BADGE_MAP: Record<string, string> = {
  queued: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
  pending: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
  generating: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  rendering: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  processing: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  uploading: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  posting: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  scheduled: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  posted: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  completed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  done: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  paused: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  failed: 'bg-red-500/15 text-red-300 border-red-500/30',
  error: 'bg-red-500/15 text-red-300 border-red-500/30',
  cancelled: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30',
  canceled: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30',
};

export const ACTIVE_JOB_STATUSES = new Set([
  'queued',
  'pending',
  'generating',
  'rendering',
  'processing',
  'uploading',
  'posting',
]);

export function resolveApiMediaUrl(
  rawPath: string | undefined | null,
  backendUrl: string
): string | null {
  if (!rawPath) return null;
  if (
    rawPath.startsWith('http://') ||
    rawPath.startsWith('https://') ||
    rawPath.startsWith('/uploads/') ||
    rawPath.startsWith('/api/')
  ) {
    return rawPath;
  }
  if (rawPath.startsWith('/')) {
    const base = (backendUrl || '').replace(/\/$/, '');
    return base ? `${base}${rawPath}` : rawPath;
  }
  return rawPath;
}

export function resolveJobVideoUrl(
  job: StudioJob,
  backendUrl: string
): string | null {
  const direct = resolveApiMediaUrl(job.videoUrl || job.video_url, backendUrl);
  if (direct) return direct;

  const file = job.videoFile || job.video_file;
  if (file) {
    const base = (backendUrl || '/api').replace(/\/$/, '');
    return `${base}/studio/videos/${encodeURIComponent(file)}`;
  }

  return null;
}

export function resolveVideoFileUrl(
  filename: string,
  rawUrl: string | undefined,
  backendUrl: string
): string {
  const direct = resolveApiMediaUrl(rawUrl, backendUrl);
  if (direct) return direct;
  const base = (backendUrl || '/api').replace(/\/$/, '');
  return `${base}/studio/videos/${encodeURIComponent(filename)}`;
}

export function formatModeLabel(job: Pick<StudioJob, 'skill' | 'mode'>): string {
  const raw = (job.skill || job.mode || '3d').toLowerCase();
  return raw.includes('2d') ? '2D (/2d-explainer)' : '3D (/3d-explainer)';
}

export function formatShortMode(job: Pick<StudioJob, 'skill' | 'mode'>): StudioMode {
  const raw = (job.skill || job.mode || '3d').toLowerCase();
  return raw.includes('2d') ? '2d' : '3d';
}

export function getJobLogLines(job: StudioJob): string[] {
  const lines: string[] = [];
  if (Array.isArray(job.history) && job.history.length > 0) {
    for (const entry of job.history) {
      const ts = entry.timestamp
        ? new Date(entry.timestamp).toLocaleTimeString([], {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        : '--:--:--';
      const pct =
        typeof entry.progress === 'number' ? ` [${entry.progress}%]` : '';
      const st = entry.status ? ` (${entry.status})` : '';
      if (entry.message) {
        lines.push(`[${ts}]${st}${pct} ${entry.message}`);
      }
    }
  }

  const extra = job.logs || job.log || job.postiz_response || job.message;
  if (extra) {
    const split = String(extra)
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const s of split) {
      if (!lines.some((existing) => existing.endsWith(s))) {
        lines.push(s);
      }
    }
  }

  if (job.error && !lines.some((existing) => existing.includes(job.error!))) {
    lines.push(`[ERROR] ${job.error}`);
  }
  if (
    job.postError &&
    !lines.some((existing) => existing.includes(job.postError!))
  ) {
    lines.push(`[POST ERROR] ${job.postError}`);
  }

  return lines;
}

export function getJobSummaryLog(job: StudioJob): string {
  return (
    job.error ||
    job.postError ||
    job.log ||
    job.logs ||
    job.postiz_response ||
    job.message ||
    ''
  );
}

function detectStageIndexFromText(text: string): number | null {
  const lower = text.toLowerCase();
  if (
    lower.includes('postiz') ||
    lower.includes('auto-post') ||
    lower.includes('uploading') ||
    lower.includes('published') ||
    lower.includes('scheduled to')
  ) {
    return 5;
  }
  if (
    lower.includes('nvenc') ||
    lower.includes('ffmpeg') ||
    lower.includes('final render') ||
    lower.includes('encoding') ||
    /frame\s+\d+/.test(lower)
  ) {
    return 4;
  }
  if (
    lower.includes('7-pillar') ||
    lower.includes('pillar qa') ||
    lower.includes('qa round') ||
    lower.includes('audit')
  ) {
    return 3;
  }
  if (
    lower.includes('kokoro') ||
    lower.includes('audio') ||
    lower.includes('narration') ||
    lower.includes('tts')
  ) {
    return 2;
  }
  if (
    lower.includes('blender') ||
    lower.includes('manim') ||
    lower.includes('visual') ||
    lower.includes('scene') ||
    lower.includes('geometry')
  ) {
    return 1;
  }
  if (lower.includes('spec') || lower.includes('score')) {
    return 0;
  }
  return null;
}

export function deriveJobPipelineState(job: StudioJob | null): DerivedPipelineState {
  if (!job) {
    return {
      progress: 0,
      stages: PIPELINE_STAGES.map((s) => ({ ...s, status: 'pending' })),
      activeAgent: 'Idle',
      qaRound: null,
      frameCurrent: 0,
      frameTotal: 1800,
      isActive: false,
      isPaused: false,
      isFailed: false,
      isCancelled: false,
      isFinished: false,
    };
  }

  const status = (job.status || 'queued').toLowerCase();
  const isCancelled = status === 'cancelled' || status === 'canceled';
  const isFailed = status === 'failed' || status === 'error';
  const isPaused = status === 'paused';
  const isActive = ACTIVE_JOB_STATUSES.has(status);
  const isPosted = status === 'posted' || status === 'scheduled';
  const isCompleted = status === 'completed' || status === 'done';
  const isFinished = isPosted || isCompleted;

  const rawProgress =
    typeof job.progress === 'number' && !Number.isNaN(job.progress)
      ? Math.max(0, Math.min(100, Math.round(job.progress)))
      : isPosted || isCompleted
      ? 100
      : status === 'uploading' || status === 'posting'
      ? 92
      : status === 'rendering'
      ? 60
      : status === 'generating'
      ? 25
      : 0;

  const combinedText = [
    job.stage,
    job.currentStage,
    job.step,
    job.log,
    job.logs,
    ...(job.history || []).map((h) => h.message || ''),
  ]
    .filter(Boolean)
    .join('\n');

  // QA round extraction
  let qaRound: number | null =
    typeof job.qaRound === 'number'
      ? job.qaRound
      : typeof job.qa_round === 'number'
      ? job.qa_round
      : null;
  if (qaRound === null) {
    const qaMatches = Array.from(
      combinedText.matchAll(/(?:qa\s*round|round|pass)\s*[:#]?\s*(\d+)/gi)
    );
    if (qaMatches.length > 0) {
      qaRound = Number(qaMatches[qaMatches.length - 1][1]);
    }
  }

  // Frame counter extraction
  let frameTotal =
    typeof job.totalFrames === 'number' && job.totalFrames > 0
      ? job.totalFrames
      : 1800;
  let frameCurrent =
    typeof job.frame === 'number'
      ? job.frame
      : typeof job.currentFrame === 'number'
      ? job.currentFrame
      : 0;

  if (!frameCurrent) {
    const frameMatches = Array.from(
      combinedText.matchAll(/frame\s*[:#]?\s*(\d+)\s*(?:\/|of)\s*(\d+)/gi)
    );
    if (frameMatches.length > 0) {
      const last = frameMatches[frameMatches.length - 1];
      frameCurrent = Number(last[1]);
      frameTotal = Number(last[2]) || 1800;
    }
  }

  let activeIdx = 0;
  const latestText =
    job.resumeStage ||
    job.stage ||
    job.currentStage ||
    job.step ||
    job.log ||
    job.history?.[job.history.length - 1]?.message ||
    '';
  const detectedFromLatest = detectStageIndexFromText(latestText);

  if (isPosted) {
    activeIdx = 6;
  } else if (isCompleted) {
    activeIdx = 5;
  } else if (status === 'uploading' || status === 'posting') {
    activeIdx = 5;
  } else if (status === 'queued' || status === 'pending') {
    activeIdx = -1;
  } else if (detectedFromLatest !== null) {
    activeIdx = detectedFromLatest;
  } else if (rawProgress >= 88) {
    activeIdx = 5;
  } else if (rawProgress >= 70) {
    activeIdx = 4;
  } else if (rawProgress >= 52) {
    activeIdx = 3;
  } else if (rawProgress >= 36) {
    activeIdx = 2;
  } else if (rawProgress >= 15) {
    activeIdx = 1;
  } else {
    activeIdx = 0;
  }

  if (
    !frameCurrent &&
    (isPosted || isCompleted || status === 'uploading' || status === 'posting')
  ) {
    frameCurrent = frameTotal;
  } else if (!frameCurrent && activeIdx === 4 && rawProgress >= 70) {
    const ratio = Math.max(0, Math.min(1, (rawProgress - 70) / 20));
    frameCurrent = Math.round(ratio * frameTotal);
  }

  const stages: DerivedStage[] = PIPELINE_STAGES.map((stage, idx) => {
    // Check explicit stage overrides if backend sent a map or list
    if (job.stages && !Array.isArray(job.stages)) {
      const override = job.stages[stage.key] || job.stages[stage.label];
      if (override) {
        const s = override.toLowerCase();
        if (s === 'done' || s === 'completed') return { ...stage, status: 'done' };
        if (s === 'error' || s === 'failed') return { ...stage, status: 'error' };
        if (s === 'active' || s === 'running') return { ...stage, status: 'active' };
      }
    }

    if (isPosted) {
      return { ...stage, status: 'done' };
    }
    if (isCompleted) {
      if (idx < 5) return { ...stage, status: 'done' };
      if (job.postError) return { ...stage, status: 'error' };
      if (job.posts && job.posts.length > 0) return { ...stage, status: 'done' };
      return {
        ...stage,
        status: job.autoPost || job.auto_post ? 'active' : 'pending',
      };
    }
    if (isFailed || isCancelled) {
      const failIdx = Math.max(0, Math.min(5, activeIdx));
      if (idx < failIdx) return { ...stage, status: 'done' };
      if (idx === failIdx) return { ...stage, status: 'error' };
      return { ...stage, status: 'pending' };
    }
    if (isPaused) {
      const pauseIdx = Math.max(0, Math.min(5, activeIdx));
      if (idx < pauseIdx) return { ...stage, status: 'done' };
      return { ...stage, status: 'pending' };
    }
    if (activeIdx < 0) {
      return { ...stage, status: 'pending' };
    }
    if (idx < activeIdx) return { ...stage, status: 'done' };
    if (idx === activeIdx) return { ...stage, status: 'active' };
    return { ...stage, status: 'pending' };
  });

  const activeStage = stages.find((s) => s.status === 'active');
  const activeAgent =
    job.activeAgent ||
    job.agent ||
    (isPosted
      ? 'Published'
      : isCompleted
      ? 'Render Complete'
      : isPaused
      ? 'Paused (Credits/Quota)'
      : isFailed
      ? 'Halted (Error)'
      : isCancelled
      ? 'Cancelled'
      : status === 'queued' || status === 'pending'
      ? 'Waiting for Worker'
      : activeStage?.agent || 'Worker Active');

  return {
    progress: rawProgress,
    stages,
    activeAgent,
    qaRound,
    frameCurrent: Math.min(frameTotal, Math.max(0, frameCurrent)),
    frameTotal,
    isActive,
    isPaused,
    isFailed,
    isCancelled,
    isFinished,
  };
}

export function normalizeTopicsResponse(raw: unknown): StudioTopicItem[] {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray((raw as any)?.topics)
    ? (raw as any).topics
    : Array.isArray((raw as any)?.items)
    ? (raw as any).items
    : [];

  return list
    .map((item: any, index: number): StudioTopicItem | null => {
      if (typeof item === 'string') {
        return {
          id: `topic-${index}`,
          topic: item,
          mode: '3d',
        };
      }
      if (!item || typeof item !== 'object') return null;
      const text = String(item.topic || item.title || item.prompt || '').trim();
      if (!text) return null;
      const rawMode = String(item.mode || item.skill || '3d').toLowerCase();
      return {
        id: item.id ?? `topic-${index}`,
        topic: text,
        mode: rawMode.includes('2d') ? '2d' : '3d',
        category: item.category,
        status: item.status,
        createdAt: item.createdAt || item.created_at,
      };
    })
    .filter((t: StudioTopicItem | null): t is StudioTopicItem => t !== null);
}

export function normalizeVideosResponse(
  raw: unknown,
  backendUrl: string
): StudioVideoItem[] {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray((raw as any)?.videos)
    ? (raw as any).videos
    : Array.isArray((raw as any)?.files)
    ? (raw as any).files
    : [];

  return list
    .map((item: any, idx: number): StudioVideoItem | null => {
      if (typeof item === 'string') {
        return {
          id: `vid-${idx}`,
          filename: item,
          sizeMb: 0,
          url: resolveVideoFileUrl(item, undefined, backendUrl),
        };
      }
      if (!item || typeof item !== 'object') return null;
      const filename = String(
        item.filename || item.name || item.file || ''
      ).trim();
      if (!filename) return null;

      let sizeMb = 0;
      if (typeof item.sizeMb === 'number') {
        sizeMb = item.sizeMb;
      } else if (typeof item.size_mb === 'number') {
        sizeMb = item.size_mb;
      } else if (typeof item.sizeBytes === 'number') {
        sizeMb = item.sizeBytes / (1024 * 1024);
      } else if (typeof item.size === 'number') {
        sizeMb = item.size > 10000 ? item.size / (1024 * 1024) : item.size;
      }

      return {
        id: item.id ?? filename,
        filename,
        sizeMb: Math.round(sizeMb * 100) / 100,
        url: resolveVideoFileUrl(
          filename,
          item.url || item.videoUrl || item.video_url,
          backendUrl
        ),
        createdAt: item.createdAt || item.created_at || item.modifiedAt,
        synced: Boolean(item.synced || item.mediaId),
        mediaId: item.mediaId,
        jobId: item.jobId || item.job_id,
      };
    })
    .filter((v: StudioVideoItem | null): v is StudioVideoItem => v !== null);
}

export const X_CHAR_LIMIT = 280;
export const DEFAULT_DAILY_TIME = '18:00';

export function parseTimestampMs(
  raw: string | number | null | undefined
): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number') {
    return raw < 1e12 ? raw * 1000 : raw;
  }
  const ms = Date.parse(raw);
  return Number.isNaN(ms) ? null : ms;
}

export function buildDefaultCaption(
  topicText: string,
  modeValue: StudioMode
): string {
  const clean = topicText.trim();
  if (!clean) return '';
  const tag = modeValue === '2d' ? '#motiongraphics' : '#3danimation';
  return `${clean} — explained step by step.\n\n#engineering #howitworks ${tag}`;
}

export function formatDateTimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function computePresetScheduleLocal(
  preset: 'today' | 'tomorrow',
  hour = 18,
  minute = 0
): string {
  const target = new Date();
  if (preset === 'tomorrow') {
    target.setDate(target.getDate() + 1);
  }
  target.setHours(hour, minute, 0, 0);
  return formatDateTimeLocal(target);
}

export function nextOccurrenceForDailyTime(timeValue: string): string | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeValue.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  const target = new Date();
  target.setHours(hours, minutes, 0, 0);
  if (target.getTime() <= Date.now()) {
    target.setDate(target.getDate() + 1);
  }
  return target.toISOString();
}

export function formatDateTimeDisplay(
  raw: string | number | null | undefined
): string {
  const ms = parseTimestampMs(raw);
  if (ms === null) return '—';
  return new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function deriveWorkerInfo(
  workerStatus: WorkerStatusResponse | undefined,
  workerError: unknown,
  nowMs: number
) {
  const rawHeartbeat =
    workerStatus?.lastSeenAt ??
    workerStatus?.lastHeartbeat ??
    workerStatus?.last_heartbeat ??
    workerStatus?.heartbeatAt ??
    workerStatus?.updatedAt ??
    null;
  const heartbeatMs = parseTimestampMs(rawHeartbeat);
  const explicitSeconds =
    workerStatus?.secondsAgo ??
    workerStatus?.ageSeconds ??
    workerStatus?.lastSeenSeconds;

  const computedSecondsAgo =
    typeof explicitSeconds === 'number' && !Number.isNaN(explicitSeconds)
      ? Math.max(0, Math.round(explicitSeconds))
      : heartbeatMs !== null
      ? Math.max(0, Math.round((nowMs - heartbeatMs) / 1000))
      : null;

  const statusStr = String(workerStatus?.status || '').toLowerCase();
  const hasFreshHeartbeat =
    computedSecondsAgo === null ? true : computedSecondsAgo <= 45;

  const online =
    !workerError &&
    Boolean(
      workerStatus?.online ??
        workerStatus?.isOnline ??
        (statusStr === 'online' ||
          statusStr === 'idle' ||
          statusStr === 'busy')
    ) &&
    hasFreshHeartbeat;

  return {
    online,
    workerId: workerStatus?.workerId || workerStatus?.worker_id || null,
    model: workerStatus?.model || null,
    gpu: workerStatus?.gpu || null,
    activeAgent: workerStatus?.activeAgent || null,
    lastSeenAt: rawHeartbeat,
    secondsAgo: computedSecondsAgo,
  };
}

export function groupConnectedChannels(
  integrations: IntegrationItem[]
): Record<TargetChannelKey, IntegrationItem[]> {
  return CHANNEL_OPTIONS.reduce((acc, opt) => {
    acc[opt.key] = (integrations || []).filter(
      (item) => opt.identifiers.includes(item.identifier) && !item.disabled
    );
    return acc;
  }, {} as Record<TargetChannelKey, IntegrationItem[]>);
}

export type AgentEffortLevel = 'low' | 'medium' | 'high';

export type AgentStateLabel =
  | 'Idle'
  | 'Researching Trends'
  | 'Generating Script'
  | 'Rendering 3D/2D'
  | 'Publishing';

export interface CliModelOption {
  id: string;
  label?: string;
  name?: string;
  provider?: string;
  description?: string;
  recommended?: boolean;
}

export interface CliStatusResponse {
  online?: boolean;
  isOnline?: boolean;
  connected?: boolean;
  status?: string;
  agentState?: string;
  state?: string;
  task?: string;
  currentTopic?: string;
  topic?: string;
  progress?: number;
  model?: string | null;
  effort?: AgentEffortLevel | string | null;
  cliVersion?: string | null;
  workerId?: string | null;
  gpu?: string | null;
  lastSeenAt?: string | number | null;
  secondsAgo?: number | null;
  logs?: string[] | string;
  setupCommand?: string;
}

export interface DerivedCliStatus {
  online: boolean;
  working: boolean;
  agentState: string;
  task: string | null;
  progress: number;
  model: string;
  effort: AgentEffortLevel;
  workerId: string | null;
  gpu: string | null;
  logs: string[];
  setupCommand: string;
}

export type AutomationScheduleType = 'daily' | 'interval' | 'times';

export interface AutomationRunItem {
  id: string | number;
  automationId?: string | number;
  automationName?: string;
  topic?: string;
  niche?: string;
  mode?: StudioMode;
  status: string;
  startedAt?: string;
  completedAt?: string;
  createdAt?: string;
  error?: string;
  jobId?: string | number;
}

export interface AutomationConfig {
  id?: string | number;
  name?: string;
  enabled: boolean;
  niches: string[];
  customNiches: string[];
  mode: StudioMode;
  visualStyle: VisualStyleId;
  duration: StudioDuration;
  presetId: PresetId | null;
  sceneCount: SceneCountOption;
  videoCategory: VideoCategory;
  explodedDismantle: boolean;
  macroCutaways: boolean;
  cameraEnergy: CameraEnergy;
  colorMood: ColorMood;
  hudStyle: HudStyle;
  vfxDensity: VfxDensity;
  transitionStyle: TransitionStyle;
  audioEnabled: boolean;
  voiceoverEnabled: boolean;
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  sfxIntensity: SfxIntensity;
  scheduleType: AutomationScheduleType;
  dailyTime: string;
  intervalHours: number;
  selectedTimes: string[];
  channels: TargetChannelKey[];
  autoPost: boolean;
  lastRunAt?: string | null;
  nextRunAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  runs?: AutomationRunItem[];
}

export const DEFAULT_AUTOMATION_NICHES: string[] = [
  'Automotive & Engines',
  'Aerospace & Jet Tech',
  'AI & Robotics',
  'Physics & Mechanics',
  'Architecture & Mega-Structures',
  'Space & Astrophysics',
  'Finance & Economics',
];

export const DEFAULT_AUTOMATION_CONFIG: AutomationConfig = {
  name: '',
  enabled: false,
  niches: ['Automotive & Engines', 'AI & Robotics'],
  customNiches: [],
  mode: '3d',
  visualStyle: 'cinematic_3d',
  duration: '30s',
  presetId: 'engineering_dismantle',
  sceneCount: 8,
  videoCategory: 'explainer_dismantle',
  explodedDismantle: true,
  macroCutaways: true,
  cameraEnergy: 'dynamic',
  colorMood: 'studio_neutral',
  hudStyle: 'cad_callouts',
  vfxDensity: 'balanced',
  transitionStyle: 'beat_cut',
  audioEnabled: true,
  voiceoverEnabled: true,
  sfxEnabled: true,
  bgmEnabled: true,
  sfxIntensity: 'balanced',
  scheduleType: 'daily',
  dailyTime: '18:00',
  intervalHours: 6,
  selectedTimes: ['09:00', '18:00'],
  channels: ['instagram', 'x', 'facebook'],
  autoPost: true,
  lastRunAt: null,
  nextRunAt: null,
  runs: [],
};

export function normalizeAutomationConfig(
  raw?: Partial<AutomationConfig> | null,
  base: AutomationConfig = DEFAULT_AUTOMATION_CONFIG
): AutomationConfig {
  const src = raw || {};
  const resolvedMode: StudioMode = src.mode || base.mode || '3d';
  const validStyles = getVisualStylesForMode(resolvedMode);
  const candidateStyle = src.visualStyle || base.visualStyle;
  const resolvedStyle = validStyles.some((s) => s.id === candidateStyle)
    ? candidateStyle
    : getDefaultVisualStyle(resolvedMode);

  return {
    ...base,
    ...src,
    name: typeof src.name === 'string' ? src.name : base.name ?? '',
    mode: resolvedMode,
    visualStyle: resolvedStyle,
    presetId: src.presetId !== undefined ? src.presetId : base.presetId,
    duration: src.duration || base.duration,
    niches: Array.isArray(src.niches) ? src.niches : base.niches,
    customNiches: Array.isArray(src.customNiches)
      ? src.customNiches
      : base.customNiches,
    selectedTimes: Array.isArray(src.selectedTimes)
      ? src.selectedTimes
      : base.selectedTimes,
    channels: Array.isArray(src.channels) ? src.channels : base.channels,
    runs: Array.isArray(src.runs) ? src.runs : base.runs,
  };
}

export const DEFAULT_CLI_MODELS: CliModelOption[] = [
  { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5', provider: 'Anthropic', recommended: true },
  { id: 'claude-opus-4', label: 'Claude Opus 4', provider: 'Anthropic' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', provider: 'Google' },
  { id: 'gpt-5', label: 'GPT-5', provider: 'OpenAI' },
];

export const DEFAULT_CLI_SETUP_COMMAND =
  'npx @postiz/studio-cli connect --url ' +
  (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');

export function normalizeCliLogs(raw: string[] | string | undefined): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((l) => String(l).trim()).filter(Boolean);
  }
  return String(raw)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

export function deriveCliStatusInfo(
  cliStatus: CliStatusResponse | undefined,
  workerStatus: WorkerStatusResponse | undefined,
  activeJob: StudioJob | null,
  nowMs: number
): DerivedCliStatus {
  const workerInfo = deriveWorkerInfo(workerStatus, undefined, nowMs);
  const pipeline = deriveJobPipelineState(activeJob);

  const rawOnline =
    cliStatus?.online ??
    cliStatus?.isOnline ??
    cliStatus?.connected ??
    (cliStatus?.status
      ? ['online', 'idle', 'working', 'busy', 'connected'].includes(
          cliStatus.status.toLowerCase()
        )
      : undefined);

  const online = rawOnline !== undefined ? Boolean(rawOnline) : workerInfo.online;

  const rawState = (
    cliStatus?.agentState ||
    cliStatus?.state ||
    (pipeline.isActive ? pipeline.activeAgent : '') ||
    workerInfo.activeAgent ||
    ''
  ).trim();

  let agentState: string = 'Idle';
  if (pipeline.isPaused && !pipeline.isActive) {
    agentState = 'Paused (Credits/Quota)';
  } else if (!online && !pipeline.isActive) {
    agentState = 'Offline';
  } else if (rawState) {
    const lower = rawState.toLowerCase();
    if (lower.includes('trend') || lower.includes('research')) {
      agentState = 'Researching Trends';
    } else if (lower.includes('script') || lower.includes('spec')) {
      agentState = 'Generating Script';
    } else if (
      lower.includes('render') ||
      lower.includes('blender') ||
      lower.includes('manim') ||
      lower.includes('visual') ||
      lower.includes('qa') ||
      lower.includes('audio') ||
      lower.includes('nvenc')
    ) {
      agentState = 'Rendering 3D/2D';
    } else if (
      lower.includes('publish') ||
      lower.includes('post') ||
      lower.includes('upload')
    ) {
      agentState = 'Publishing';
    } else if (lower === 'idle' || lower === 'waiting for worker') {
      agentState = 'Idle';
    } else {
      agentState = rawState;
    }
  }

  const working =
    online &&
    (pipeline.isActive ||
      (agentState !== 'Idle' &&
        agentState !== 'Offline' &&
        !pipeline.isPaused));

  const progress =
    typeof cliStatus?.progress === 'number' && !Number.isNaN(cliStatus.progress)
      ? Math.max(0, Math.min(100, Math.round(cliStatus.progress)))
      : pipeline.isActive || pipeline.isPaused
      ? pipeline.progress
      : 0;

  const rawEffort = String(cliStatus?.effort || 'medium').toLowerCase();
  const effort: AgentEffortLevel =
    rawEffort === 'low' || rawEffort === 'high' ? rawEffort : 'medium';

  const cliLogs = normalizeCliLogs(cliStatus?.logs);
  const jobLogs = activeJob ? getJobLogLines(activeJob) : [];

  return {
    online,
    working,
    agentState,
    task:
      cliStatus?.task ||
      cliStatus?.currentTopic ||
      cliStatus?.topic ||
      (pipeline.isActive || pipeline.isPaused
        ? activeJob?.topic || activeJob?.prompt || `Job #${activeJob?.id}`
        : null),
    progress,
    model: cliStatus?.model || workerInfo.model || 'claude-sonnet-4-5',
    effort,
    workerId: cliStatus?.workerId || workerInfo.workerId || null,
    gpu: cliStatus?.gpu || workerInfo.gpu || null,
    logs: cliLogs.length > 0 ? cliLogs : jobLogs,
    setupCommand: cliStatus?.setupCommand || DEFAULT_CLI_SETUP_COMMAND,
  };
}

export interface PipelineStepDef {
  key: string;
  label: string;
  minPct: number;
}

export const PIPELINE_STEPS: PipelineStepDef[] = [
  { key: 'init', label: 'Init', minPct: 0 },
  { key: 'research', label: 'Research', minPct: 15 },
  { key: 'audio', label: 'Audio & SFX', minPct: 30 },
  { key: 'scene', label: 'Three.js Scene', minPct: 45 },
  { key: 'qa', label: 'QA Probe', minPct: 60 },
  { key: 'rendering', label: 'GPU Render', minPct: 70 },
  { key: 'uploading', label: 'Upload', minPct: 96 },
];

export function formatDurationShort(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0s';
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

export function formatRemainingEta(
  startedAt?: number | string,
  progress?: number
): string {
  if (startedAt === undefined || startedAt === null || startedAt === '') {
    return '';
  }
  const startMs =
    typeof startedAt === 'number' ? startedAt : Date.parse(startedAt);
  if (!Number.isFinite(startMs) || startMs <= 0) {
    return '';
  }
  const elapsedMs = Math.max(0, Date.now() - startMs);
  const pct = typeof progress === 'number' && Number.isFinite(progress) ? progress : 0;
  if (pct <= 0 || pct >= 100) {
    return `Elapsed ${formatDurationShort(elapsedMs)}`;
  }
  const remainingMs = elapsedMs * ((100 - pct) / pct);
  return `Elapsed ${formatDurationShort(elapsedMs)} · ~${formatDurationShort(remainingMs)} left`;
}

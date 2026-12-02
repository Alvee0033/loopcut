import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from 'fs';
import { dirname, extname, join, resolve, sep } from 'path';
import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { Request } from 'express';
import { PrismaService } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { MediaService } from '@gitroom/nestjs-libraries/database/prisma/media/media.service';
import { PostsService } from '@gitroom/nestjs-libraries/database/prisma/posts/posts.service';
import { IntegrationService } from '@gitroom/nestjs-libraries/database/prisma/integrations/integration.service';
import { IntegrationManager } from '@gitroom/nestjs-libraries/integrations/integration.manager';
import { OrganizationService } from '@gitroom/nestjs-libraries/database/prisma/organizations/organization.service';
import { AuthService } from '@gitroom/helpers/auth/auth.service';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import { UploadFactory } from '@gitroom/nestjs-libraries/upload/upload.factory';

dayjs.extend(utc);

export type StudioMode = '3d' | '2d';
export type StudioVisualStyle =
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
export type StudioSfxIntensity = 'subtle' | 'balanced' | 'intense';
export type StudioSceneCount = number | 'auto';
export type StudioVideoCategory =
  | 'explainer_dismantle'
  | 'story_animation'
  | 'process_breakdown'
  | 'cinematic_showcase';
export type StudioCameraEnergy =
  | 'calm'
  | 'steady'
  | 'balanced'
  | 'dynamic'
  | 'intense'
  | 'hyper_beat_sync';
export type StudioColorMood =
  | 'studio_neutral'
  | 'cyber_neon'
  | 'blueprint_cyan'
  | 'warm_cinematic'
  | 'high_contrast'
  | 'high_contrast_film'
  | 'neon_cyberpunk'
  | 'warm_golden'
  | 'blueprint_deep';
export type StudioHudStyle =
  | 'none'
  | 'minimal'
  | 'telemetry'
  | 'cad_callouts'
  | 'kinetic_labels'
  | 'full_telemetry'
  | 'minimal_titles'
  | 'clean_no_hud';
export type StudioVfxDensity = 'clean' | 'balanced' | 'rich' | 'heavy';
export type StudioTransitionStyle =
  | 'smooth_morph'
  | 'beat_cut'
  | 'whip_pan'
  | 'dissolve'
  | 'glitch_slice'
  | 'beat_hard_cuts'
  | 'smooth_flythrough'
  | 'whip_pan_blur';

export interface StudioChoreographyFields {
  presetId?: string;
  duration?: string;
  sceneCount?: StudioSceneCount;
  videoCategory?: StudioVideoCategory;
  explodedDismantle?: boolean;
  macroCutaways?: boolean;
  cameraEnergy?: StudioCameraEnergy;
  colorMood?: StudioColorMood;
  hudStyle?: StudioHudStyle;
  vfxDensity?: StudioVfxDensity;
  transitionStyle?: StudioTransitionStyle;
}

export type StudioPlatform = 'instagram' | 'x' | 'facebook';
export type StudioJobStatus =
  | 'queued'
  | 'generating'
  | 'rendering'
  | 'uploading'
  | 'completed'
  | 'posted'
  | 'failed'
  | 'cancelled'
  | 'paused';

export interface StudioJobLog {
  timestamp: string;
  message: string;
  status?: StudioJobStatus;
  progress?: number;
}

export interface StudioPostedResult {
  postId: string;
  integrationId: string;
  platform: string;
  name?: string;
}

export interface StudioJob {
  id: string;
  topic: string;
  mode: StudioMode;
  visualStyle: StudioVisualStyle;
  audioEnabled: boolean;
  voiceoverEnabled: boolean;
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  sfxIntensity: StudioSfxIntensity;
  presetId?: string;
  duration?: string;
  sceneCount?: StudioSceneCount;
  videoCategory?: StudioVideoCategory;
  explodedDismantle?: boolean;
  macroCutaways?: boolean;
  cameraEnergy?: StudioCameraEnergy;
  colorMood?: StudioColorMood;
  hudStyle?: StudioHudStyle;
  vfxDensity?: StudioVfxDensity;
  transitionStyle?: StudioTransitionStyle;
  skill?: string;
  type?: string;
  isAutomation?: boolean;
  automationId?: string;
  niche?: string;
  caption: string;
  autoPost: boolean;
  platforms: StudioPlatform[];
  channels: StudioPlatform[];
  scheduleAt: string | null;
  organizationId?: string | null;
  integrationIds?: string[];
  status: StudioJobStatus;
  step?: string;
  progress: number;
  activeAgent?: string;
  qaRound?: number;
  renderFrame?: number;
  renderTotalFrames?: number;
  log: string;
  logs?: string[];
  history: StudioJobLog[];
  videoFile?: string;
  videoPath?: string;
  videoUrl?: string;
  mediaId?: string;
  posts?: StudioPostedResult[];
  postError?: string;
  error?: string | null;
  pausedReason?: string;
  resumeProjectDir?: string;
  resumeStage?: string;
  cancelled?: boolean;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  finishedAt?: string;
  completedAt?: string;
}

export type AgentStage =
  | 'idle'
  | 'researching'
  | 'scripting'
  | 'rendering'
  | 'publishing'
  | (string & {});

export interface WorkerState {
  online: boolean;
  workerId: string | null;
  model: string | null;
  activeModel: string | null;
  gpu: string | null;
  status: string;
  currentJobId: string | null;
  activeAgent: string | null;
  agentStage: AgentStage;
  agentDetail: string;
  progress: number;
  lastSeenAt: number | null;
}

export interface WorkerHeartbeatInput {
  workerId?: string | null;
  model?: string | null;
  activeModel?: string | null;
  gpu?: string | null;
  status?: string;
  currentJobId?: string | null;
  activeAgent?: string | null;
  agentStage?: AgentStage | null;
  agentDetail?: string | null;
  progress?: number | null;
  log?: string | null;
  logLines?: string[];
}

export interface StudioVideoItem {
  filename: string;
  sizeMb: number;
  mtimeMs: number;
  createdAt: string;
  url: string;
}

export interface ScheduleDailyVideoInput {
  filename: string;
  caption?: string;
  dailyTime?: string;
  platforms?: string[];
  channels?: string[];
  integrationIds?: string[];
  organizationId?: string;
}

export interface StudioTopic {
  id: string;
  topic: string;
  mode: StudioMode;
  createdAt: string;
}

export interface CreateStudioTopicInput {
  topic: string;
  mode?: StudioMode;
}

export interface CreateStudioJobInput {
  topic: string;
  mode?: StudioMode;
  visualStyle?: StudioVisualStyle | (string & {});
  audioEnabled?: boolean;
  voiceoverEnabled?: boolean;
  sfxEnabled?: boolean;
  bgmEnabled?: boolean;
  sfxIntensity?: StudioSfxIntensity | (string & {});
  presetId?: string;
  sceneCount?: StudioSceneCount | string;
  videoCategory?: StudioVideoCategory | (string & {});
  explodedDismantle?: boolean;
  macroCutaways?: boolean;
  cameraEnergy?: StudioCameraEnergy | (string & {});
  colorMood?: StudioColorMood | (string & {});
  hudStyle?: StudioHudStyle | (string & {});
  vfxDensity?: StudioVfxDensity | (string & {});
  transitionStyle?: StudioTransitionStyle | (string & {});
  skill?: string;
  type?: string;
  isAutomation?: boolean;
  automationId?: string;
  niche?: string;
  caption?: string;
  autoPost?: boolean;
  auto_post?: boolean;
  platforms?: string[];
  channels?: string[];
  scheduleAt?: string | null;
  schedule_at?: string | null;
  organizationId?: string;
  integrationIds?: string[];
}

export interface WorkerProgressInput {
  status?: StudioJobStatus;
  progress?: number;
  step?: string;
  activeAgent?: string;
  agentStage?: AgentStage;
  agentDetail?: string;
  activeModel?: string;
  qaRound?: number;
  renderFrame?: number;
  renderTotalFrames?: number;
  log?: string;
  message?: string;
  logLines?: string[];
  error?: string | null;
  pausedReason?: string;
  resumeProjectDir?: string;
  resumeStage?: string;
}

export type AutomationScheduleType = 'daily' | 'interval' | 'times';
export type AutomationRunStatus =
  | 'idle'
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'paused';

export interface AutomationConfig {
  enabled: boolean;
  niches: string[];
  selectedNiches?: string[];
  customNiches?: string[];
  activeNiche: string;
  mode: StudioMode;
  visualStyle: StudioVisualStyle;
  audioEnabled: boolean;
  voiceoverEnabled: boolean;
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  sfxIntensity: StudioSfxIntensity;
  presetId?: string;
  duration?: string;
  sceneCount?: StudioSceneCount;
  videoCategory?: StudioVideoCategory;
  explodedDismantle?: boolean;
  macroCutaways?: boolean;
  cameraEnergy?: StudioCameraEnergy;
  colorMood?: StudioColorMood;
  hudStyle?: StudioHudStyle;
  vfxDensity?: StudioVfxDensity;
  transitionStyle?: StudioTransitionStyle;
  scheduleType: AutomationScheduleType;
  dailyTime: string;
  intervalHours: number;
  selectedTimes: string[];
  platforms: StudioPlatform[];
  channels?: StudioPlatform[];
  lastRunAt: number | null;
  nextRunAt: number | null;
  lastRunStatus: AutomationRunStatus;
  lastRunTopic: string | null;
  migratedPrimaryToSaved?: boolean;
  savedAutomations?: SavedAutomationItem[];
}

export interface SavedAutomationItem {
  id: string;
  name: string;
  enabled: boolean;
  niches: string[];
  selectedNiches: string[];
  customNiches: string[];
  activeNiche: string;
  mode: StudioMode;
  visualStyle: StudioVisualStyle;
  duration: string;
  presetId?: string;
  sceneCount: StudioSceneCount;
  videoCategory: StudioVideoCategory;
  explodedDismantle: boolean;
  macroCutaways: boolean;
  cameraEnergy: StudioCameraEnergy;
  colorMood: StudioColorMood;
  hudStyle: StudioHudStyle;
  vfxDensity: StudioVfxDensity;
  transitionStyle: StudioTransitionStyle;
  audioEnabled: boolean;
  voiceoverEnabled: boolean;
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  sfxIntensity: StudioSfxIntensity;
  scheduleType: AutomationScheduleType;
  dailyTime: string;
  intervalHours: number;
  selectedTimes: string[];
  platforms: StudioPlatform[];
  channels: StudioPlatform[];
  lastRunAt: number | null;
  nextRunAt: number | null;
  lastRunStatus: AutomationRunStatus;
  lastRunTopic: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpdateAutomationInput {
  enabled?: boolean;
  niches?: string[];
  selectedNiches?: string[];
  customNiches?: string[];
  activeNiche?: string;
  mode?: StudioMode;
  visualStyle?: StudioVisualStyle | (string & {});
  audioEnabled?: boolean;
  voiceoverEnabled?: boolean;
  sfxEnabled?: boolean;
  bgmEnabled?: boolean;
  sfxIntensity?: StudioSfxIntensity | (string & {});
  presetId?: string;
  duration?: string | number;
  sceneCount?: StudioSceneCount | string;
  videoCategory?: StudioVideoCategory | (string & {});
  explodedDismantle?: boolean;
  macroCutaways?: boolean;
  cameraEnergy?: StudioCameraEnergy | (string & {});
  colorMood?: StudioColorMood | (string & {});
  hudStyle?: StudioHudStyle | (string & {});
  vfxDensity?: StudioVfxDensity | (string & {});
  transitionStyle?: StudioTransitionStyle | (string & {});
  scheduleType?: AutomationScheduleType;
  dailyTime?: string;
  intervalHours?: number;
  selectedTimes?: string[];
  platforms?: string[];
  channels?: string[];
}

export interface UpsertSavedAutomationInput extends UpdateAutomationInput {
  name?: string;
}

export type CliEffort = 'low' | 'medium' | 'high';

export interface CliSettings {
  activeModel: string;
  effort: CliEffort;
  autoStartWorker: boolean;
  cliConnected: boolean;
  pairingToken: string;
}

export interface UpdateCliSettingsInput {
  activeModel?: string;
  effort?: CliEffort;
  autoStartWorker?: boolean;
  cliConnected?: boolean;
  pairingToken?: string;
}

export interface AntigravityModelOption {
  id: string;
  name: string;
  provider: string;
  effort: CliEffort;
  recommended?: boolean;
}

export interface CliStatusResponse {
  online: boolean;
  cliConnected: boolean;
  activeModel: string;
  effort: CliEffort;
  agentStage: AgentStage;
  agentDetail: string;
  progress: number;
  lastSeenAt: number | null;
  recentLogs: string[];
  pairingCode: string;
  workerCommand: string;
  currentJobId: string | null;
  workerId: string | null;
  gpu: string | null;
}

export interface StudioPreferences {
  mode: StudioMode;
  visualStyle: StudioVisualStyle;
  audioEnabled: boolean;
  voiceoverEnabled: boolean;
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  sfxIntensity: StudioSfxIntensity;
  autoPost: boolean;
  platforms: StudioPlatform[];
  integrationIds: string[];
  presetId?: string;
  sceneCount: StudioSceneCount;
  videoCategory: StudioVideoCategory;
  explodedDismantle: boolean;
  macroCutaways: boolean;
  cameraEnergy: StudioCameraEnergy;
  colorMood: StudioColorMood;
  hudStyle: StudioHudStyle;
  vfxDensity: StudioVfxDensity;
  transitionStyle: StudioTransitionStyle;
  panelStates: Record<string, boolean>;
  activeTab?: string;
  draftTopic?: string;
  uiState?: Record<string, unknown>;
  updatedAt: string;
}

export interface UpdateStudioPreferencesInput {
  mode?: StudioMode;
  visualStyle?: StudioVisualStyle | (string & {});
  audioEnabled?: boolean;
  voiceoverEnabled?: boolean;
  sfxEnabled?: boolean;
  bgmEnabled?: boolean;
  sfxIntensity?: StudioSfxIntensity | (string & {});
  autoPost?: boolean;
  platforms?: string[];
  integrationIds?: string[];
  presetId?: string;
  sceneCount?: StudioSceneCount | string;
  videoCategory?: StudioVideoCategory | (string & {});
  explodedDismantle?: boolean;
  macroCutaways?: boolean;
  cameraEnergy?: StudioCameraEnergy | (string & {});
  colorMood?: StudioColorMood | (string & {});
  hudStyle?: StudioHudStyle | (string & {});
  vfxDensity?: StudioVfxDensity | (string & {});
  transitionStyle?: StudioTransitionStyle | (string & {});
  panelStates?: Record<string, boolean>;
  activeTab?: string;
  draftTopic?: string;
  uiState?: Record<string, unknown>;
}

export interface PostJobInput {
  caption?: string;
  platforms?: string[];
  channels?: string[];
  scheduleAt?: string | null;
  organizationId?: string;
  integrationIds?: string[];
}

const VALID_PLATFORMS: ReadonlySet<StudioPlatform> = new Set([
  'instagram',
  'x',
  'facebook',
]);

const VALID_3D_STYLES: ReadonlySet<StudioVisualStyle> = new Set([
  'cinematic_3d',
  'dot_matrix_3d',
  'blueprint_3d',
  'blueprint_colored_3d',
  'cyberpunk_3d',
  'stylized_3d',
  'hologram_3d',
  'isometric_3d',
]);

const VALID_2D_STYLES: ReadonlySet<StudioVisualStyle> = new Set([
  'after_effects',
  'pixel_art',
  'dot_matrix',
  'minimal_vector',
  'blueprint_2d',
  'kinetic_typo',
  'hud_telemetry',
  'retro_crt',
]);

const VALID_VISUAL_STYLES: ReadonlySet<StudioVisualStyle> = new Set([
  ...VALID_3D_STYLES,
  ...VALID_2D_STYLES,
]);

const VALID_SFX_INTENSITIES: ReadonlySet<StudioSfxIntensity> = new Set([
  'subtle',
  'balanced',
  'intense',
]);

const VALID_VIDEO_CATEGORIES: ReadonlySet<StudioVideoCategory> = new Set([
  'explainer_dismantle',
  'story_animation',
  'process_breakdown',
  'cinematic_showcase',
]);

const VALID_CAMERA_ENERGIES: ReadonlySet<StudioCameraEnergy> = new Set([
  'calm',
  'steady',
  'balanced',
  'dynamic',
  'intense',
  'hyper_beat_sync',
]);

const VALID_COLOR_MOODS: ReadonlySet<StudioColorMood> = new Set([
  'studio_neutral',
  'cyber_neon',
  'blueprint_cyan',
  'warm_cinematic',
  'high_contrast',
  'high_contrast_film',
  'neon_cyberpunk',
  'warm_golden',
  'blueprint_deep',
]);

const VALID_HUD_STYLES: ReadonlySet<StudioHudStyle> = new Set([
  'none',
  'minimal',
  'telemetry',
  'cad_callouts',
  'kinetic_labels',
  'full_telemetry',
  'minimal_titles',
  'clean_no_hud',
]);

const VALID_VFX_DENSITIES: ReadonlySet<StudioVfxDensity> = new Set([
  'clean',
  'balanced',
  'rich',
  'heavy',
]);

const VALID_TRANSITION_STYLES: ReadonlySet<StudioTransitionStyle> = new Set([
  'smooth_morph',
  'beat_cut',
  'whip_pan',
  'dissolve',
  'glitch_slice',
  'beat_hard_cuts',
  'smooth_flythrough',
  'whip_pan_blur',
]);

const VALID_STATUSES: ReadonlySet<StudioJobStatus> = new Set([
  'queued',
  'generating',
  'rendering',
  'uploading',
  'completed',
  'posted',
  'failed',
  'cancelled',
  'paused',
]);

const WORKER_ONLINE_WINDOW_MS = 20000;
const MAX_JOB_LOGS = 100;
const MAX_RECENT_WORKER_LOGS = 30;
const AUTOMATION_TICK_MS = 60000;

const DEFAULT_AUTOMATION_NICHES: string[] = [
  'Aerospace & Defense Tech',
  'AI & Robotics',
  'Cybersecurity & Hacking',
  'Supercars & Engineering',
  'Space & Astrophysics',
];

const DEFAULT_CLI_MODEL = 'Gemini 4 Hydrogen (Medium)';

const AVAILABLE_ANTIGRAVITY_MODELS: AntigravityModelOption[] = [
  {
    id: 'Gemini 4 Hydrogen (Medium)',
    name: 'Gemini 4 Hydrogen (Medium)',
    provider: 'Google',
    effort: 'medium',
    recommended: true,
  },
  {
    id: 'Gemini 4 Hydrogen (High)',
    name: 'Gemini 4 Hydrogen (High)',
    provider: 'Google',
    effort: 'high',
  },
  {
    id: 'Gemini 4 Hydrogen (Low)',
    name: 'Gemini 4 Hydrogen (Low)',
    provider: 'Google',
    effort: 'low',
  },
  {
    id: 'Gemini 2.5 Pro',
    name: 'Gemini 2.5 Pro',
    provider: 'Google',
    effort: 'high',
  },
  {
    id: 'Gemini 2.5 Flash',
    name: 'Gemini 2.5 Flash',
    provider: 'Google',
    effort: 'low',
  },
  {
    id: 'Claude Sonnet 4.6',
    name: 'Claude Sonnet 4.6',
    provider: 'Anthropic',
    effort: 'medium',
  },
  {
    id: 'Claude Opus 4.6',
    name: 'Claude Opus 4.6',
    provider: 'Anthropic',
    effort: 'high',
  },
];

const DEFAULT_STUDIO_TOPICS: Array<{ topic: string; mode: StudioMode }> = [
  { topic: 'How a Jet Engine Works', mode: '3d' },
  { topic: 'How a Submarine Dives', mode: '3d' },
  { topic: 'How an F1 Gearbox Shifts', mode: '3d' },
  { topic: 'How WebSockets Work', mode: '2d' },
  { topic: 'How DNS Resolves', mode: '2d' },
  { topic: 'How Docker Containers Isolate', mode: '2d' },
];

const PLATFORM_TO_PROVIDERS: Record<StudioPlatform, string[]> = {
  instagram: ['instagram', 'instagram-standalone'],
  x: ['x'],
  facebook: ['facebook'],
};

@Injectable()
export class StudioService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(StudioService.name);
  private writeQueue: Promise<void> = Promise.resolve();
  private readonly scheduledDailySlots: string[] = [];
  private automationTimer: ReturnType<typeof setInterval> | null = null;
  private recentWorkerLogs: string[] = [];
  private workerState: WorkerState = {
    online: false,
    workerId: null,
    model: null,
    activeModel: null,
    gpu: null,
    status: 'offline',
    currentJobId: null,
    activeAgent: null,
    agentStage: 'idle',
    agentDetail: '',
    progress: 0,
    lastSeenAt: null,
  };

  constructor(
    private readonly _prisma: PrismaService,
    private readonly _mediaService: MediaService,
    private readonly _postsService: PostsService,
    private readonly _integrationService: IntegrationService,
    private readonly _integrationManager: IntegrationManager,
    private readonly _organizationService: OrganizationService
  ) {}

  onModuleInit(): void {
    this.automationTimer = setInterval(() => {
      void this.tickAutomationScheduler().catch((err: Error) => {
        this.logger.error(
          `Automation scheduler tick failed: ${err?.message || err}`
        );
      });
    }, AUTOMATION_TICK_MS);
  }

  onModuleDestroy(): void {
    if (this.automationTimer) {
      clearInterval(this.automationTimer);
      this.automationTimer = null;
    }
  }

  getBaseDir(): string {
    return process.env.UPLOAD_DIRECTORY || '/tmp';
  }

  getJobsFilePath(): string {
    return this.getBaseDir().replace(/\/+$/, '') + '/studio_jobs.json';
  }

  getTopicsFilePath(): string {
    return this.getBaseDir().replace(/\/+$/, '') + '/studio_topics.json';
  }

  getAutomationFilePath(): string {
    return this.getBaseDir().replace(/\/+$/, '') + '/studio_automation.json';
  }

  getCliSettingsFilePath(): string {
    return this.getBaseDir().replace(/\/+$/, '') + '/studio_cli_settings.json';
  }

  getPreferencesFilePath(): string {
    return this.getBaseDir().replace(/\/+$/, '') + '/studio_preferences.json';
  }

  getStudioUploadDir(): string {
    const dir = join(this.getBaseDir(), 'studio');
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    return dir;
  }

  getVideoSearchDirs(): string[] {
    return [this.getStudioUploadDir(), '/videos'];
  }

  assertWorkerToken(token?: string): void {
    const expected = process.env.WORKER_TOKEN;
    if (expected && token !== expected) {
      throw new UnauthorizedException('Invalid or missing x-worker-token');
    }
  }

  private pushRecentWorkerLogs(lines: string[]): void {
    const cleaned = lines
      .map((line) => String(line ?? '').trimEnd())
      .filter((line) => line.length > 0);
    if (!cleaned.length) {
      return;
    }
    this.recentWorkerLogs = [...this.recentWorkerLogs, ...cleaned].slice(
      -MAX_RECENT_WORKER_LOGS
    );
  }

  recordWorkerHeartbeat(input?: WorkerHeartbeatInput): WorkerState {
    const nowMs = Date.now();
    this.workerState.lastSeenAt = nowMs;
    this.workerState.online = true;

    if (input?.workerId !== undefined) {
      this.workerState.workerId = input.workerId ?? null;
    }
    if (input?.model !== undefined) {
      this.workerState.model = input.model ?? null;
    }
    if (input?.activeModel !== undefined) {
      this.workerState.activeModel = input.activeModel ?? null;
      if (input.activeModel) {
        this.workerState.model = input.activeModel;
      }
    }
    if (input?.gpu !== undefined) {
      this.workerState.gpu = input.gpu ?? null;
    }
    if (input?.currentJobId !== undefined) {
      this.workerState.currentJobId = input.currentJobId ?? null;
    }
    if (input?.activeAgent !== undefined) {
      this.workerState.activeAgent = input.activeAgent ?? null;
    }
    if (input?.agentStage !== undefined) {
      this.workerState.agentStage = input.agentStage || 'idle';
    }
    if (input?.agentDetail !== undefined) {
      this.workerState.agentDetail = input.agentDetail ?? '';
    }
    if (typeof input?.progress === 'number' && !Number.isNaN(input.progress)) {
      this.workerState.progress = Math.max(
        0,
        Math.min(100, Math.round(input.progress))
      );
    }
    if (typeof input?.status === 'string' && input.status.trim()) {
      this.workerState.status = input.status.trim();
    } else if (this.workerState.status === 'offline') {
      this.workerState.status = 'idle';
    }

    const incomingLogs: string[] = [];
    if (Array.isArray(input?.logLines)) {
      incomingLogs.push(...input.logLines);
    }
    if (typeof input?.log === 'string' && input.log.trim()) {
      incomingLogs.push(input.log.trim());
    }
    if (incomingLogs.length) {
      this.pushRecentWorkerLogs(incomingLogs);
    }

    return this.getWorkerStatus();
  }

  getWorkerStatus(): WorkerState {
    const lastSeenAt = this.workerState.lastSeenAt;
    const online = lastSeenAt
      ? Date.now() - lastSeenAt < WORKER_ONLINE_WINDOW_MS
      : false;
    return {
      ...this.workerState,
      online,
    };
  }

  private withLock<T>(task: () => Promise<T> | T): Promise<T> {
    const run = this.writeQueue.then(() => task());
    this.writeQueue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  private readJsonArraySync<T>(filePath: string): T[] {
    if (!existsSync(filePath)) {
      return [];
    }
    try {
      const raw = readFileSync(filePath, 'utf-8').trim();
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch (err) {
      this.logger.warn(
        `Failed to parse ${filePath}, returning empty list: ${(err as Error).message}`
      );
      return [];
    }
  }

  private readJsonObjectSync<T extends object>(
    filePath: string,
    fallback: T
  ): T {
    if (!existsSync(filePath)) {
      return { ...fallback };
    }
    try {
      const raw = readFileSync(filePath, 'utf-8').trim();
      if (!raw) {
        return { ...fallback };
      }
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return { ...fallback, ...(parsed as Partial<T>) };
      }
      return { ...fallback };
    } catch (err) {
      this.logger.warn(
        `Failed to parse ${filePath}, returning defaults: ${(err as Error).message}`
      );
      return { ...fallback };
    }
  }

  private writeJsonAtomicSync(filePath: string, data: unknown): void {
    const dir = dirname(filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    renameSync(tmpPath, filePath);
  }

  private readJobsSync(): StudioJob[] {
    return this.readJsonArraySync<StudioJob>(this.getJobsFilePath());
  }

  private writeJobsSync(jobs: StudioJob[]): void {
    this.writeJsonAtomicSync(this.getJobsFilePath(), jobs);
  }

  private pushJobLogs(job: StudioJob, lines: string[]): void {
    const existing = Array.isArray(job.logs) ? job.logs : [];
    const cleaned = lines
      .map((line) => String(line ?? '').trimEnd())
      .filter((line) => line.length > 0);
    const merged = cleaned.length ? [...existing, ...cleaned] : existing;
    job.logs =
      merged.length > MAX_JOB_LOGS ? merged.slice(-MAX_JOB_LOGS) : merged;
  }

  private appendJobEvent(
    job: StudioJob,
    message: string,
    timestamp: string
  ): void {
    job.log = message;
    this.pushJobLogs(job, [message]);
    job.history = job.history || [];
    job.history.push({
      timestamp,
      message,
      status: job.status,
      progress: job.progress,
    });
  }

  private parseBoolean(value: unknown, fallback = false): boolean {
    if (typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (normalized === 'true' || normalized === '1') {
        return true;
      }
      if (normalized === 'false' || normalized === '0') {
        return false;
      }
    }
    return fallback;
  }

  private normalizeVisualStyle(
    value: unknown,
    mode: StudioMode
  ): StudioVisualStyle {
    const raw = typeof value === 'string' ? value.trim() : '';
    const validSet = mode === '2d' ? VALID_2D_STYLES : VALID_3D_STYLES;
    if (validSet.has(raw as StudioVisualStyle)) {
      return raw as StudioVisualStyle;
    }
    return mode === '2d' ? 'after_effects' : 'cinematic_3d';
  }

  private normalizeEnum<T extends string>(
    value: unknown,
    validSet: ReadonlySet<T>,
    fallback: T
  ): T {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (validSet.has(raw as T)) {
      return raw as T;
    }
    return fallback;
  }

  private normalizeSfxIntensity(value: unknown): StudioSfxIntensity {
    return this.normalizeEnum(value, VALID_SFX_INTENSITIES, 'balanced');
  }

  private normalizeSceneCount(value: unknown): StudioSceneCount {
    if (
      value === 'auto' ||
      (typeof value === 'string' && value.trim().toLowerCase() === 'auto')
    ) {
      return 'auto';
    }
    if (value !== undefined && value !== null && value !== '') {
      const parsed = Number(value);
      if (Number.isFinite(parsed) && parsed >= 1) {
        return Math.round(parsed);
      }
    }
    return 8;
  }

  private normalizeChoreographyFields(
    input?: Record<string, unknown> | StudioChoreographyFields
  ): Required<Omit<StudioChoreographyFields, 'presetId'>> & {
    presetId?: string;
  } {
    const src = (input || {}) as Record<string, unknown>;
    const presetId =
      typeof src.presetId === 'string' && src.presetId.trim()
        ? src.presetId.trim()
        : undefined;

    const rawDuration =
      typeof src.duration === 'string' && src.duration.trim()
        ? src.duration.trim()
        : typeof src.duration === 'number' && Number.isFinite(src.duration)
          ? `${Math.max(1, Math.round(src.duration))}s`
          : '60s';

    return {
      ...(presetId ? { presetId } : {}),
      duration: rawDuration,
      sceneCount: this.normalizeSceneCount(src.sceneCount),
      videoCategory: this.normalizeEnum(
        src.videoCategory,
        VALID_VIDEO_CATEGORIES,
        'explainer_dismantle'
      ),
      explodedDismantle: this.parseBoolean(src.explodedDismantle, true),
      macroCutaways: this.parseBoolean(src.macroCutaways, true),
      cameraEnergy: this.normalizeEnum(
        src.cameraEnergy,
        VALID_CAMERA_ENERGIES,
        'dynamic'
      ),
      colorMood: this.normalizeEnum(
        src.colorMood,
        VALID_COLOR_MOODS,
        'studio_neutral'
      ),
      hudStyle: this.normalizeEnum(
        src.hudStyle,
        VALID_HUD_STYLES,
        'full_telemetry'
      ),
      vfxDensity: this.normalizeEnum(
        src.vfxDensity,
        VALID_VFX_DENSITIES,
        'balanced'
      ),
      transitionStyle: this.normalizeEnum(
        src.transitionStyle,
        VALID_TRANSITION_STYLES,
        'beat_hard_cuts'
      ),
    };
  }

  private applyJobRenderAndAudioDefaults(job: StudioJob): void {
    const mode: StudioMode = job.mode === '2d' ? '2d' : '3d';
    job.visualStyle = this.normalizeVisualStyle(job.visualStyle, mode);
    job.audioEnabled = this.parseBoolean(job.audioEnabled, true);
    job.voiceoverEnabled = this.parseBoolean(job.voiceoverEnabled, true);
    job.sfxEnabled = this.parseBoolean(job.sfxEnabled, true);
    job.bgmEnabled = this.parseBoolean(job.bgmEnabled, true);
    job.sfxIntensity = this.normalizeSfxIntensity(job.sfxIntensity);
    const choreography = this.normalizeChoreographyFields(job);
    if (choreography.presetId) {
      job.presetId = choreography.presetId;
    } else {
      delete job.presetId;
    }
    job.duration = choreography.duration;
    job.sceneCount = choreography.sceneCount;
    job.videoCategory = choreography.videoCategory;
    job.explodedDismantle = choreography.explodedDismantle;
    job.macroCutaways = choreography.macroCutaways;
    job.cameraEnergy = choreography.cameraEnergy;
    job.colorMood = choreography.colorMood;
    job.hudStyle = choreography.hudStyle;
    job.vfxDensity = choreography.vfxDensity;
    job.transitionStyle = choreography.transitionStyle;
  }

  private normalizePlatforms(input?: string[] | string): StudioPlatform[] {
    if (!input) {
      return [];
    }
    let list: string[] = [];
    if (Array.isArray(input)) {
      list = input;
    } else if (typeof input === 'string') {
      const trimmed = input.trim();
      if (trimmed.startsWith('[')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            list = parsed.map(String);
          }
        } catch {
          list = trimmed.split(',');
        }
      } else {
        list = trimmed.split(',');
      }
    }
    const normalized = list
      .map((p) => String(p).trim().toLowerCase())
      .map((p) => (p === 'twitter' ? 'x' : p))
      .filter((p): p is StudioPlatform =>
        VALID_PLATFORMS.has(p as StudioPlatform)
      );
    return Array.from(new Set(normalized));
  }

  private normalizeStringList(input?: string[] | string): string[] | undefined {
    if (!input) {
      return undefined;
    }
    if (Array.isArray(input)) {
      const cleaned = input.map((v) => String(v).trim()).filter(Boolean);
      return cleaned.length ? cleaned : undefined;
    }
    if (typeof input === 'string') {
      const trimmed = input.trim();
      if (!trimmed) {
        return undefined;
      }
      if (trimmed.startsWith('[')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            const cleaned = parsed.map((v) => String(v).trim()).filter(Boolean);
            return cleaned.length ? cleaned : undefined;
          }
        } catch {
          // fall through to comma split
        }
      }
      const cleaned = trimmed
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
      return cleaned.length ? cleaned : undefined;
    }
    return undefined;
  }

  async resolveOrganizationId(
    req?: Request,
    explicitOrgId?: string
  ): Promise<string | null> {
    if (explicitOrgId) {
      const found = await this._organizationService.getOrgById(explicitOrgId);
      if (found) {
        return found.id;
      }
    }

    const reqOrg = (req as any)?.org;
    if (reqOrg?.id) {
      return reqOrg.id;
    }

    const authToken =
      (req?.headers?.auth as string) || (req?.cookies?.auth as string);
    if (authToken) {
      try {
        const payload = AuthService.verifyJWT(authToken) as {
          id?: string;
        } | null;
        if (payload?.id) {
          const orgs = (
            await this._organizationService.getOrgsByUserId(payload.id)
          ).filter((f) => !f.users?.[0]?.disabled);
          const showOrg =
            (req?.cookies?.showorg as string) ||
            (req?.headers?.showorg as string);
          const chosen =
            (showOrg && orgs.find((o) => o.id === showOrg)) ||
            orgs.find((o) => o.subscription) ||
            orgs[0];
          if (chosen?.id) {
            return chosen.id;
          }
        }
      } catch {
        // Ignore invalid JWT and fall through
      }
    }

    const apiKey = (req?.headers?.authorization ||
      req?.headers?.Authorization) as string | undefined;
    if (apiKey) {
      try {
        const org = await this._organizationService.getOrgByApiKey(apiKey);
        if (org?.id) {
          return org.id;
        }
      } catch {
        // Ignore and fall through
      }
    }

    try {
      const activeIntegration = await this._prisma.integration.findFirst({
        where: { deletedAt: null, disabled: false },
        orderBy: { createdAt: 'desc' },
        select: { organizationId: true },
      });
      if (activeIntegration?.organizationId) {
        return activeIntegration.organizationId;
      }
      const fallback = await this._prisma.organization.findFirst({
        where: { deletedAt: null },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
      return fallback?.id || null;
    } catch {
      return null;
    }
  }

  async createJob(
    input: CreateStudioJobInput,
    req?: Request
  ): Promise<StudioJob> {
    const topic = String(input?.topic || '').trim();
    if (!topic) {
      throw new BadRequestException('topic is required');
    }

    const mode: StudioMode = input?.mode === '2d' ? '2d' : '3d';
    const visualStyle = this.normalizeVisualStyle(input?.visualStyle, mode);
    const audioEnabled = this.parseBoolean(input?.audioEnabled, true);
    const voiceoverEnabled = this.parseBoolean(input?.voiceoverEnabled, true);
    const sfxEnabled = this.parseBoolean(input?.sfxEnabled, true);
    const bgmEnabled = this.parseBoolean(input?.bgmEnabled, true);
    const sfxIntensity = this.normalizeSfxIntensity(input?.sfxIntensity);
    const choreography = this.normalizeChoreographyFields(
      input as unknown as Record<string, unknown>,
    );
    const skill =
      typeof input?.skill === 'string' && input.skill.trim()
        ? input.skill.trim()
        : mode === '2d'
          ? '/2d-explainer'
          : '/3d-explainer';
    const caption =
      typeof input?.caption === 'string' ? input.caption.trim() : '';
    const autoPost = this.parseBoolean(
      input?.autoPost ?? input?.auto_post,
      false
    );
    const platforms = this.normalizePlatforms(
      input?.platforms ?? input?.channels
    );
    const integrationIds = this.normalizeStringList(input?.integrationIds);

    const rawScheduleAt = input?.scheduleAt ?? input?.schedule_at;
    let scheduleAt: string | null = null;
    if (rawScheduleAt) {
      const parsedDate = dayjs(rawScheduleAt);
      if (!parsedDate.isValid()) {
        throw new BadRequestException('scheduleAt must be a valid ISO date');
      }
      scheduleAt = parsedDate.utc().toISOString();
    }

    const organizationId = await this.resolveOrganizationId(
      req,
      input?.organizationId
    );
    const now = new Date().toISOString();
    const initialLog = `Job created (${mode.toUpperCase()}): ${topic}`;

    const job: StudioJob = {
      id: uuidv4(),
      topic,
      mode,
      visualStyle,
      audioEnabled,
      voiceoverEnabled,
      sfxEnabled,
      bgmEnabled,
      sfxIntensity,
      ...choreography,
      skill,
      ...(typeof input?.type === 'string' && input.type.trim()
        ? { type: input.type.trim() }
        : {}),
      ...(input?.isAutomation !== undefined
        ? { isAutomation: Boolean(input.isAutomation) }
        : {}),
      ...(typeof input?.niche === 'string' && input.niche.trim()
        ? { niche: input.niche.trim() }
        : {}),
      caption,
      autoPost,
      platforms,
      channels: platforms,
      scheduleAt,
      organizationId,
      ...(integrationIds ? { integrationIds } : {}),
      status: 'queued',
      progress: 0,
      cancelled: false,
      log: initialLog,
      logs: [initialLog],
      history: [
        {
          timestamp: now,
          message: initialLog,
          status: 'queued',
          progress: 0,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    return this.withLock(() => {
      const jobs = this.readJobsSync();
      jobs.push(job);
      this.writeJobsSync(jobs);
      return job;
    });
  }

  async listJobs(status?: string): Promise<StudioJob[]> {
    return this.withLock(() => {
      const jobs = this.readJobsSync();
      const filtered = status
        ? jobs.filter((j) => j.status === status)
        : jobs;
      return [...filtered].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });
  }

  async getJob(id: string): Promise<StudioJob> {
    return this.withLock(() => {
      const jobs = this.readJobsSync();
      const job = jobs.find((j) => j.id === id);
      if (!job) {
        throw new NotFoundException(`Studio job ${id} not found`);
      }
      return job;
    });
  }

  async claimNextJob(): Promise<{
    job: StudioJob | null;
    cliSettings?: { activeModel: string; effort: CliEffort };
  }> {
    this.workerState.lastSeenAt = Date.now();
    this.workerState.online = true;

    return this.withLock(() => {
      const jobs = this.readJobsSync();
      const cliSettings = this.readCliSettingsSync();
      const queued = jobs
        .filter((j) => j.status === 'queued' && !j.cancelled)
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );

      if (!queued.length) {
        if (this.workerState.status === 'offline') {
          this.workerState.status = 'idle';
        }
        return {
          job: null,
          cliSettings: {
            activeModel: cliSettings.activeModel,
            effort: cliSettings.effort,
          },
        };
      }

      const target = queued[0];
      this.applyJobRenderAndAudioDefaults(target);
      const now = new Date().toISOString();
      const message = 'Worker claimed job; status set to generating';
      target.status = 'generating';
      target.startedAt = target.startedAt || now;
      target.updatedAt = now;
      this.appendJobEvent(target, message, now);
      this.pushRecentWorkerLogs([`[${target.id.slice(0, 8)}] ${message}`]);

      this.workerState.currentJobId = target.id;
      this.workerState.agentStage = 'researching';
      this.workerState.agentDetail = `Starting ${target.topic}`;
      this.workerState.progress = 0;
      if (
        this.workerState.status === 'offline' ||
        this.workerState.status === 'idle'
      ) {
        this.workerState.status = 'busy';
      }

      if (target.isAutomation) {
        this.syncAutomationRunStatusSync(
          'running',
          target.topic,
          target.automationId
        );
      }

      this.writeJobsSync(jobs);
      return {
        job: target,
        cliSettings: {
          activeModel: cliSettings.activeModel,
          effort: cliSettings.effort,
        },
      };
    });
  }

  async updateProgress(
    id: string,
    payload: WorkerProgressInput
  ): Promise<{ ok: true; cancelled: boolean }> {
    this.workerState.lastSeenAt = Date.now();
    this.workerState.online = true;
    if (payload.activeAgent !== undefined) {
      this.workerState.activeAgent = payload.activeAgent || null;
    }
    if (payload.agentStage !== undefined) {
      this.workerState.agentStage = payload.agentStage || 'idle';
    }
    if (payload.agentDetail !== undefined) {
      this.workerState.agentDetail = payload.agentDetail ?? '';
    }
    if (payload.activeModel !== undefined) {
      this.workerState.activeModel = payload.activeModel || null;
      if (payload.activeModel) {
        this.workerState.model = payload.activeModel;
      }
    }
    if (
      typeof payload.progress === 'number' &&
      !Number.isNaN(payload.progress)
    ) {
      this.workerState.progress = Math.max(
        0,
        Math.min(100, Math.round(payload.progress))
      );
    }

    return this.withLock(() => {
      const jobs = this.readJobsSync();
      const job = jobs.find((j) => j.id === id);
      if (!job) {
        throw new NotFoundException(`Studio job ${id} not found`);
      }

      const now = new Date().toISOString();
      if (payload.status) {
        if (!VALID_STATUSES.has(payload.status)) {
          throw new BadRequestException(`Invalid status: ${payload.status}`);
        }
        if (!job.cancelled) {
          job.status = payload.status;
        }
      }

      if (
        typeof payload.progress === 'number' &&
        !Number.isNaN(payload.progress)
      ) {
        job.progress = Math.max(0, Math.min(100, Math.round(payload.progress)));
      }

      if (payload.step !== undefined) {
        job.step = payload.step;
      }
      if (payload.activeAgent !== undefined) {
        job.activeAgent = payload.activeAgent;
      }
      if (
        typeof payload.qaRound === 'number' &&
        !Number.isNaN(payload.qaRound)
      ) {
        job.qaRound = payload.qaRound;
      }
      if (
        typeof payload.renderFrame === 'number' &&
        !Number.isNaN(payload.renderFrame)
      ) {
        job.renderFrame = payload.renderFrame;
      }
      if (
        typeof payload.renderTotalFrames === 'number' &&
        !Number.isNaN(payload.renderTotalFrames)
      ) {
        job.renderTotalFrames = payload.renderTotalFrames;
      }
      if (payload.error !== undefined) {
        job.error = payload.error;
      }
      if (payload.pausedReason !== undefined) {
        job.pausedReason = payload.pausedReason;
      }
      if (payload.resumeProjectDir !== undefined) {
        job.resumeProjectDir = payload.resumeProjectDir;
      }
      if (payload.resumeStage !== undefined) {
        job.resumeStage = payload.resumeStage;
      }

      const incomingLines: string[] = [];
      if (Array.isArray(payload.logLines)) {
        for (const line of payload.logLines) {
          const text = String(line ?? '').trimEnd();
          if (text) {
            incomingLines.push(text);
          }
        }
      }
      const logMessage = payload.log || payload.message;
      if (logMessage) {
        const text = String(logMessage).trimEnd();
        if (text && incomingLines[incomingLines.length - 1] !== text) {
          incomingLines.push(text);
        }
      }
      if (incomingLines.length) {
        this.pushJobLogs(job, incomingLines);
        this.pushRecentWorkerLogs(incomingLines);
      }

      const summaryMsg =
        logMessage ||
        (incomingLines.length
          ? incomingLines[incomingLines.length - 1]
          : undefined) ||
        (typeof payload.error === 'string' && payload.error
          ? payload.error
          : undefined) ||
        (typeof payload.pausedReason === 'string' && payload.pausedReason
          ? payload.pausedReason
          : undefined) ||
        (payload.status ? `Status updated to ${job.status}` : undefined);

      if (summaryMsg) {
        job.log = summaryMsg;
        job.history = job.history || [];
        job.history.push({
          timestamp: now,
          message: summaryMsg,
          status: job.status,
          progress: job.progress,
        });
      }

      if (
        job.status === 'completed' ||
        job.status === 'failed' ||
        job.status === 'cancelled' ||
        job.status === 'paused'
      ) {
        if (job.status !== 'paused') {
          job.finishedAt = job.finishedAt || now;
        }
        if (this.workerState.currentJobId === id) {
          this.workerState.currentJobId = null;
          this.workerState.activeAgent = null;
          this.workerState.agentStage = 'idle';
          this.workerState.agentDetail = '';
          this.workerState.status = 'idle';
        }
      }

      if (job.isAutomation) {
        if (job.status === 'completed' || job.status === 'posted') {
          this.syncAutomationRunStatusSync(
            'completed',
            job.topic,
            job.automationId
          );
        } else if (job.status === 'failed' || job.status === 'cancelled') {
          this.syncAutomationRunStatusSync(
            'failed',
            job.topic,
            job.automationId
          );
        } else if (job.status === 'paused') {
          this.syncAutomationRunStatusSync(
            'paused',
            job.topic,
            job.automationId
          );
        } else if (
          job.status === 'generating' ||
          job.status === 'rendering' ||
          job.status === 'uploading'
        ) {
          this.syncAutomationRunStatusSync(
            'running',
            job.topic,
            job.automationId
          );
        }
      }

      job.updatedAt = now;
      this.writeJobsSync(jobs);
      return { ok: true as const, cancelled: Boolean(job.cancelled) };
    });
  }

  async cancelJob(id: string): Promise<StudioJob> {
    return this.withLock(() => {
      const jobs = this.readJobsSync();
      const job = jobs.find((j) => j.id === id);
      if (!job) {
        throw new NotFoundException(`Studio job ${id} not found`);
      }

      const now = new Date().toISOString();
      job.cancelled = true;
      job.status = 'cancelled';
      job.finishedAt = job.finishedAt || now;
      job.updatedAt = now;
      this.appendJobEvent(job, 'Job cancelled by user', now);

      if (this.workerState.currentJobId === id) {
        this.workerState.currentJobId = null;
        this.workerState.activeAgent = null;
      }

      this.writeJobsSync(jobs);
      return job;
    });
  }

  async retryJob(id: string): Promise<StudioJob> {
    return this.withLock(() => {
      const jobs = this.readJobsSync();
      const job = jobs.find((j) => j.id === id);
      if (!job) {
        throw new NotFoundException(`Studio job ${id} not found`);
      }

      const now = new Date().toISOString();
      job.status = 'queued';
      job.progress = 0;
      job.cancelled = false;
      job.error = null;
      job.pausedReason = undefined;
      job.resumeProjectDir = undefined;
      job.resumeStage = undefined;
      job.postError = undefined;
      job.step = undefined;
      job.activeAgent = undefined;
      job.qaRound = undefined;
      job.renderFrame = undefined;
      job.renderTotalFrames = undefined;
      job.startedAt = undefined;
      job.finishedAt = undefined;
      job.completedAt = undefined;
      job.updatedAt = now;
      this.appendJobEvent(job, 'Job queued for retry', now);

      this.writeJobsSync(jobs);
      return job;
    });
  }

  async resumeJob(id: string): Promise<StudioJob> {
    return this.withLock(() => {
      const jobs = this.readJobsSync();
      const job = jobs.find((j) => j.id === id);
      if (!job) {
        throw new NotFoundException(`Studio job ${id} not found`);
      }

      if (job.status !== 'paused' && job.status !== 'failed') {
        throw new BadRequestException(
          `Cannot resume job in status "${job.status}". Only paused or failed jobs can be resumed.`
        );
      }

      const now = new Date().toISOString();
      job.status = 'queued';
      job.cancelled = false;
      job.error = null;
      job.pausedReason = undefined;
      job.finishedAt = undefined;
      job.completedAt = undefined;
      job.updatedAt = now;
      this.appendJobEvent(
        job,
        'Resumed by user — queued for worker from checkpoint',
        now
      );

      if (job.isAutomation) {
        this.syncAutomationRunStatusSync('queued', job.topic, job.automationId);
      }

      this.writeJobsSync(jobs);
      return job;
    });
  }

  private buildPublicVideoUrl(filename: string): string {
    if (process.env.FRONTEND_URL) {
      return `${process.env.FRONTEND_URL.replace(/\/+$/, '')}/uploads/studio/${filename}`;
    }
    const port = process.env.PORT || 3000;
    return `http://localhost:${port}/studio/videos/${filename}`;
  }

  async handleWorkerUpload(
    id: string,
    file: Express.Multer.File,
    body?: Record<string, any>,
    req?: Request
  ): Promise<StudioJob> {
    if (!file) {
      throw new BadRequestException('No MP4 file provided');
    }

    const jobSnapshot = await this.getJob(id);

    let videoUrl = this.buildPublicVideoUrl(file.filename);
    if (process.env.STORAGE_PROVIDER === 'cloudflare') {
      try {
        const storage = UploadFactory.createStorage();
        const uploaded = await storage.uploadStream(
          createReadStream(file.path),
          'video/mp4',
          'mp4'
        );
        videoUrl = uploaded.path;
      } catch (err) {
        this.logger.warn(
          `Cloudflare upload fallback to local URL for job ${id}: ${(err as Error).message}`
        );
      }
    }

    const overrideCaption =
      typeof body?.caption === 'string' && body.caption.trim()
        ? body.caption.trim()
        : undefined;
    const overrideAutoPost =
      body?.autoPost !== undefined || body?.auto_post !== undefined
        ? this.parseBoolean(
            body?.autoPost ?? body?.auto_post,
            jobSnapshot.autoPost
          )
        : jobSnapshot.autoPost;
    const overridePlatforms =
      body?.platforms !== undefined || body?.channels !== undefined
        ? this.normalizePlatforms(body?.platforms ?? body?.channels)
        : jobSnapshot.platforms;
    const rawScheduleAt = body?.scheduleAt ?? body?.schedule_at;
    const overrideScheduleAt =
      rawScheduleAt !== undefined
        ? rawScheduleAt
          ? dayjs(rawScheduleAt).utc().toISOString()
          : null
        : jobSnapshot.scheduleAt;
    const overrideIntegrationIds = body?.integrationIds
      ? this.normalizeStringList(body.integrationIds)
      : jobSnapshot.integrationIds;

    const updatedJob = await this.withLock(() => {
      const jobs = this.readJobsSync();
      const job = jobs.find((j) => j.id === id);
      if (!job) {
        throw new NotFoundException(`Studio job ${id} not found`);
      }

      const now = new Date().toISOString();
      const message = `Uploaded rendered video (${file.filename})`;
      job.videoFile = file.filename;
      job.videoPath = file.path;
      job.videoUrl = videoUrl;
      job.status = 'completed';
      job.progress = 100;
      job.completedAt = now;
      job.finishedAt = now;
      job.updatedAt = now;
      job.error = undefined;
      job.postError = undefined;
      if (overrideCaption !== undefined) {
        job.caption = overrideCaption;
      }
      job.autoPost = overrideAutoPost;
      job.platforms = overridePlatforms;
      job.channels = overridePlatforms;
      job.scheduleAt = overrideScheduleAt;
      if (overrideIntegrationIds) {
        job.integrationIds = overrideIntegrationIds;
      }

      this.appendJobEvent(job, message, now);
      this.pushRecentWorkerLogs([`[${job.id.slice(0, 8)}] ${message}`]);
      if (this.workerState.currentJobId === id) {
        this.workerState.currentJobId = null;
        this.workerState.activeAgent = null;
        this.workerState.agentStage = 'idle';
        this.workerState.agentDetail = '';
        this.workerState.progress = 100;
        this.workerState.status = 'idle';
      }
      if (job.isAutomation) {
        this.syncAutomationRunStatusSync(
          'completed',
          job.topic,
          job.automationId
        );
      }

      this.writeJobsSync(jobs);
      return job;
    });

    try {
      await this.syncVideosToMediaLibrary(
        req,
        body?.organizationId || updatedJob.organizationId || undefined
      );
    } catch (err) {
      this.logger.warn(
        `Auto-sync to Media Library failed after worker upload for job ${id}: ${(err as Error).message}`
      );
    }

    if (updatedJob.autoPost) {
      return this.postJob(
        id,
        {
          organizationId:
            body?.organizationId || updatedJob.organizationId || undefined,
        },
        req
      );
    }

    return updatedJob;
  }

  private buildProviderSettings(
    providerIdentifier: string,
    topicTitle?: string
  ): Record<string, any> {
    if (
      providerIdentifier === 'instagram' ||
      providerIdentifier === 'instagram-standalone'
    ) {
      return {
        __type: providerIdentifier,
        post_type: 'post',
      };
    }
    if (providerIdentifier === 'x') {
      return {
        __type: 'x',
        who_can_reply_post: 'everyone',
        post_type: 'post',
      };
    }
    if (providerIdentifier === 'facebook') {
      return {
        __type: 'facebook',
        post_type: 'post',
        ...(topicTitle ? { title: topicTitle.slice(0, 100) } : {}),
      };
    }
    return { __type: providerIdentifier };
  }

  private async publishVideoToPostiz(params: {
    orgId: string;
    fileName: string;
    videoUrl: string;
    existingMediaId?: string;
    caption: string;
    topicTitle?: string;
    platforms: StudioPlatform[];
    integrationIds?: string[];
    scheduleAt: string | null;
  }): Promise<{
    mediaId: string;
    postType: 'schedule' | 'now';
    postDate: string;
    postedResults: StudioPostedResult[];
  }> {
    const {
      orgId,
      fileName,
      videoUrl,
      existingMediaId,
      caption,
      topicTitle,
      platforms,
      integrationIds,
      scheduleAt,
    } = params;

    const allowedProviderIds = new Set<string>();
    for (const platform of platforms) {
      const mapped = PLATFORM_TO_PROVIDERS[platform] || [];
      for (const p of mapped) {
        allowedProviderIds.add(p);
      }
    }

    const filterIntegrations = (list: any[]) =>
      list.filter((integration) => {
        if (integration.disabled) {
          return false;
        }
        if (integrationIds?.length) {
          return integrationIds.includes(integration.id);
        }
        if (!allowedProviderIds.size) {
          return (
            integration.providerIdentifier === 'instagram' ||
            integration.providerIdentifier === 'instagram-standalone' ||
            integration.providerIdentifier === 'x' ||
            integration.providerIdentifier === 'facebook'
          );
        }
        return allowedProviderIds.has(integration.providerIdentifier);
      });

    let effectiveOrgId = orgId;
    let allIntegrations =
      await this._integrationService.getIntegrationsList(effectiveOrgId);
    let targetIntegrations = filterIntegrations(allIntegrations);

    if (!targetIntegrations.length) {
      const activeIntegration = await this._prisma.integration.findFirst({
        where: {
          deletedAt: null,
          disabled: false,
          ...(allowedProviderIds.size
            ? { providerIdentifier: { in: Array.from(allowedProviderIds) } }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        select: { organizationId: true },
      });
      if (
        activeIntegration?.organizationId &&
        activeIntegration.organizationId !== effectiveOrgId
      ) {
        effectiveOrgId = activeIntegration.organizationId;
        allIntegrations =
          await this._integrationService.getIntegrationsList(effectiveOrgId);
        targetIntegrations = filterIntegrations(allIntegrations);
      }
    }

    const savedMedia = existingMediaId
      ? await this._mediaService.getMediaById(existingMediaId)
      : null;

    const media =
      savedMedia ||
      (await this._mediaService.saveFile(
        effectiveOrgId,
        fileName,
        videoUrl,
        fileName
      ));

    if (!targetIntegrations.length) {
      const requested = platforms.length
        ? platforms.join(', ')
        : 'instagram, x, facebook';
      const err = new BadRequestException(
        `No active connected channels found for platforms: ${requested}`
      );
      (err as any).mediaId = media.id;
      throw err;
    }

    const isScheduled = !!scheduleAt && dayjs(scheduleAt).isAfter(dayjs());
    const postType: 'schedule' | 'now' = isScheduled ? 'schedule' : 'now';
    const postDate = isScheduled
      ? dayjs(scheduleAt).utc().format('YYYY-MM-DDTHH:mm:ss[Z]')
      : dayjs().utc().format('YYYY-MM-DDTHH:mm:00[Z]');

    const fitCaptionForProvider = (
      text: string,
      providerIdentifier: string
    ): string => {
      const clean = (text || '').trim();
      if (providerIdentifier !== 'x' || clean.length <= 200) {
        return clean;
      }
      // Preserve trailing hashtags line if present, otherwise trim cleanly at word boundary
      const parts = clean.split(/\n\n+/);
      const tags =
        parts.length > 1 && parts[parts.length - 1].trim().startsWith('#')
          ? parts.pop()!.trim()
          : '';
      const body = parts.join(' ').trim();
      const suffix = tags ? `\n\n${tags}` : '';
      const maxBody = 200 - suffix.length;
      if (maxBody >= 60) {
        const sliced = body.slice(0, maxBody - 1).replace(/\s+\S*$/, '').trim();
        return `${sliced || body.slice(0, maxBody - 1)}…${suffix}`;
      }
      return `${clean.slice(0, 197).replace(/\s+\S*$/, '').trim()}…`;
    };

    const rawBody = {
      type: postType,
      shortLink: false,
      date: postDate,
      tags: [],
      posts: targetIntegrations.map((integration) => ({
        integration: { id: integration.id },
        value: [
          {
            content: fitCaptionForProvider(
              caption,
              integration.providerIdentifier
            ),
            image: [
              {
                id: media.id,
                path: media.path,
              },
            ],
          },
        ],
        settings: this.buildProviderSettings(
          integration.providerIdentifier,
          topicTitle
        ),
      })),
    };

    const mappedDto = await this._postsService.mapTypeToPost(
      rawBody as any,
      effectiveOrgId
    );
    const validation = await this._postsService.validatePosts(
      effectiveOrgId,
      mappedDto.posts
    );

    for (const item of validation) {
      if (item.emptyContent) {
        throw new BadRequestException(
          `${item.name} (${item.identifier}): post content/media is empty`
        );
      }
      if (!item.valid) {
        throw new BadRequestException(
          `${item.name} (${item.identifier}): ${item.settingsError || 'invalid settings'}`
        );
      }
      if (item.errors !== true) {
        throw new BadRequestException(
          `${item.name} (${item.identifier}): ${item.errors}`
        );
      }
      if (item.tooLong) {
        throw new BadRequestException(
          `${item.name} (${item.identifier}): caption exceeds ${item.maximumCharacters} characters`
        );
      }
    }

    const created = await this._postsService.createPost(
      effectiveOrgId,
      mappedDto,
      'API'
    );

    const postedResults: StudioPostedResult[] = created.map((entry) => {
      const matched = targetIntegrations.find(
        (i) => i.id === entry.integration
      );
      return {
        postId: entry.postId,
        integrationId: entry.integration,
        platform: matched?.providerIdentifier || 'unknown',
        name: matched?.customName || matched?.name,
      };
    });

    return {
      mediaId: media.id,
      postType,
      postDate,
      postedResults,
    };
  }

  async postJob(
    id: string,
    input?: PostJobInput,
    req?: Request
  ): Promise<StudioJob> {
    const job = await this.getJob(id);
    if (!job.videoUrl && !job.videoPath) {
      throw new BadRequestException(
        `Studio job ${id} has no uploaded video yet`
      );
    }

    const requestedPlatforms = input?.platforms ?? input?.channels;
    const platforms = requestedPlatforms?.length
      ? this.normalizePlatforms(requestedPlatforms)
      : job.platforms;
    const integrationIds =
      input?.integrationIds || job.integrationIds || undefined;
    const caption =
      typeof input?.caption === 'string' && input.caption.trim()
        ? input.caption.trim()
        : job.caption || job.topic;
    const scheduleAt =
      input?.scheduleAt !== undefined
        ? input.scheduleAt
          ? dayjs(input.scheduleAt).utc().toISOString()
          : null
        : job.scheduleAt;

    const orgId = await this.resolveOrganizationId(
      req,
      input?.organizationId || job.organizationId || undefined
    );

    if (!orgId) {
      return this.recordPostFailure(
        id,
        'No Postiz organization found to publish the post'
      );
    }

    try {
      const fileName =
        job.videoFile || job.videoPath?.split('/').pop() || `${job.id}.mp4`;
      const videoUrl = job.videoUrl || this.buildPublicVideoUrl(fileName);

      const { mediaId, postType, postDate, postedResults } =
        await this.publishVideoToPostiz({
          orgId,
          fileName,
          videoUrl,
          existingMediaId: job.mediaId,
          caption,
          topicTitle: job.topic,
          platforms,
          integrationIds,
          scheduleAt,
        });

      return this.withLock(() => {
        const jobs = this.readJobsSync();
        const target = jobs.find((j) => j.id === id);
        if (!target) {
          throw new NotFoundException(`Studio job ${id} not found`);
        }

        const now = new Date().toISOString();
        const message =
          postType === 'schedule'
            ? `Scheduled to ${postedResults.length} channel(s) for ${postDate}`
            : `Published immediately to ${postedResults.length} channel(s)`;
        target.organizationId = orgId;
        target.mediaId = mediaId;
        target.posts = postedResults;
        target.postError = undefined;
        target.status = 'posted';
        target.updatedAt = now;
        this.appendJobEvent(target, message, now);

        this.writeJobsSync(jobs);
        return target;
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to post to channels';
      this.logger.error(`Auto-post failed for job ${id}: ${message}`);
      return this.recordPostFailure(
        id,
        message,
        (err as any)?.mediaId,
        orgId
      );
    }
  }

  /**
   * Computes the next available daily slot at `dailyTime` (HH:mm) and schedules
   * the video into Postiz via MediaService.saveFile and PostsService.
   */
  async scheduleDailyVideo(
    input: ScheduleDailyVideoInput,
    req?: Request
  ): Promise<{
    ok: true;
    scheduledAt: string;
    filename: string;
    mediaId: string;
    posts: StudioPostedResult[];
  }> {
    const filename = String(input?.filename || '').trim();
    if (!filename) {
      throw new BadRequestException('filename is required');
    }
    this.resolveStudioVideoPath(filename);

    const dailyTime = String(input?.dailyTime || '18:00').trim() || '18:00';
    const timeMatch = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(dailyTime);
    if (!timeMatch) {
      throw new BadRequestException(
        'dailyTime must be in HH:mm 24-hour format (e.g. "18:00")'
      );
    }
    const hour = Number(timeMatch[1]);
    const minute = Number(timeMatch[2]);

    const orgId = await this.resolveOrganizationId(req, input?.organizationId);
    if (!orgId) {
      throw new BadRequestException(
        'No Postiz organization found to schedule the post'
      );
    }

    const platforms = this.normalizePlatforms(
      input?.platforms ?? input?.channels
    );
    const integrationIds = this.normalizeStringList(input?.integrationIds);

    return this.withLock(async () => {
      const jobs = this.readJobsSync();
      const matchedJob = jobs.find((j) => j.videoFile === filename);
      const caption =
        (typeof input?.caption === 'string' && input.caption.trim()) ||
        matchedJob?.caption ||
        matchedJob?.topic ||
        filename.replace(/\.mp4$/i, '').replace(/[_-]+/g, ' ');

      const now = dayjs().utc();
      let candidate = now
        .hour(hour)
        .minute(minute)
        .second(0)
        .millisecond(0);
      if (!candidate.isAfter(now)) {
        candidate = candidate.add(1, 'day');
      }

      const occupiedDates: dayjs.Dayjs[] = [];
      for (const job of jobs) {
        if (
          job.scheduleAt &&
          job.status !== 'cancelled' &&
          job.status !== 'failed' &&
          (job.status === 'posted' ||
            Boolean(job.posts?.length) ||
            job.autoPost)
        ) {
          const parsed = dayjs(job.scheduleAt).utc();
          if (parsed.isValid()) {
            occupiedDates.push(parsed);
          }
        }
      }

      for (const slot of this.scheduledDailySlots) {
        const parsed = dayjs(slot).utc();
        if (parsed.isValid()) {
          occupiedDates.push(parsed);
        }
      }

      try {
        const existingPosts = await this._prisma.post.findMany({
          where: {
            organizationId: orgId,
            deletedAt: null,
            state: 'QUEUE',
            publishDate: {
              gte: now.startOf('day').toDate(),
            },
          },
          select: {
            publishDate: true,
          },
        });
        for (const post of existingPosts) {
          if (post.publishDate) {
            occupiedDates.push(dayjs(post.publishDate).utc());
          }
        }
      } catch (err) {
        this.logger.warn(
          `Failed to query queued posts for org ${orgId}: ${(err as Error).message}`
        );
      }

      for (let i = 0; i < 365; i += 1) {
        const hasCollision = occupiedDates.some(
          (occupied) => Math.abs(occupied.diff(candidate, 'minute')) < 60
        );
        if (!hasCollision) {
          break;
        }
        candidate = candidate.add(1, 'day');
      }

      const scheduledAt = candidate.utc().toISOString();
      const videoUrl =
        matchedJob?.videoUrl || this.buildPublicVideoUrl(filename);

      const { mediaId, postedResults } = await this.publishVideoToPostiz({
        orgId,
        fileName: filename,
        videoUrl,
        existingMediaId: matchedJob?.mediaId,
        caption,
        topicTitle: matchedJob?.topic || caption,
        platforms,
        integrationIds,
        scheduleAt: scheduledAt,
      });

      this.scheduledDailySlots.push(scheduledAt);

      if (matchedJob) {
        const eventTime = new Date().toISOString();
        matchedJob.organizationId = orgId;
        matchedJob.mediaId = mediaId;
        matchedJob.posts = postedResults;
        matchedJob.postError = undefined;
        matchedJob.scheduleAt = scheduledAt;
        matchedJob.caption = caption;
        if (platforms.length) {
          matchedJob.platforms = platforms;
          matchedJob.channels = platforms;
        }
        if (integrationIds?.length) {
          matchedJob.integrationIds = integrationIds;
        }
        matchedJob.status = 'posted';
        matchedJob.updatedAt = eventTime;
        this.appendJobEvent(
          matchedJob,
          `Daily scheduled to ${postedResults.length} channel(s) for ${scheduledAt}`,
          eventTime
        );
        this.writeJobsSync(jobs);
      }

      return {
        ok: true as const,
        scheduledAt,
        filename,
        mediaId,
        posts: postedResults,
      };
    });
  }

  private async recordPostFailure(
    id: string,
    message: string,
    mediaId?: string,
    orgId?: string
  ): Promise<StudioJob> {
    return this.withLock(() => {
      const jobs = this.readJobsSync();
      const target = jobs.find((j) => j.id === id);
      if (!target) {
        throw new NotFoundException(`Studio job ${id} not found`);
      }

      const now = new Date().toISOString();
      if (mediaId) {
        target.mediaId = mediaId;
      }
      if (orgId) {
        target.organizationId = orgId;
      }
      target.postError = message;
      target.updatedAt = now;
      this.appendJobEvent(target, `Auto-post warning: ${message}`, now);

      this.writeJobsSync(jobs);
      return target;
    });
  }

  async listChannels(
    req?: Request,
    includeAll = false,
    explicitOrgId?: string
  ) {
    const orgId = await this.resolveOrganizationId(req, explicitOrgId);
    const allowedProviders =
      this._integrationManager.getAllowedSocialsIntegrations();
    const supportedStudioProviders = [
      'instagram',
      'instagram-standalone',
      'x',
      'facebook',
    ].filter((p) => allowedProviders.includes(p));

    if (!orgId) {
      return {
        organizationId: null,
        channels: [],
        availableProviders: supportedStudioProviders,
      };
    }

    const integrations =
      await this._integrationService.getIntegrationsList(orgId);

    const channels = integrations
      .filter(
        (integration) =>
          includeAll ||
          supportedStudioProviders.includes(integration.providerIdentifier)
      )
      .map((integration) => ({
        id: integration.id,
        name: integration.customName || integration.name,
        identifier: integration.providerIdentifier,
        picture: integration.picture,
        profile: integration.profile,
        disabled: integration.disabled,
        refreshNeeded: integration.refreshNeeded,
      }));

    return {
      organizationId: orgId,
      channels,
      availableProviders: supportedStudioProviders,
    };
  }

  async getOAuthConnectUrl(
    provider: string,
    req?: Request,
    redirectUrl?: string,
    explicitOrgId?: string
  ) {
    const normalized = provider === 'twitter' ? 'x' : provider;
    if (
      !this._integrationManager
        .getAllowedSocialsIntegrations()
        .includes(normalized)
    ) {
      throw new BadRequestException(`Integration "${provider}" is not allowed`);
    }

    const orgId = await this.resolveOrganizationId(req, explicitOrgId);
    if (!orgId) {
      throw new BadRequestException(
        'No Postiz organization found to attach OAuth connection'
      );
    }

    const integrationProvider =
      this._integrationManager.getSocialIntegration(normalized);

    if (integrationProvider.externalUrl) {
      throw new BadRequestException(
        `Integration "${normalized}" requires an external URL`
      );
    }

    const { codeVerifier, state, url } =
      await integrationProvider.generateAuthUrl();

    if (redirectUrl) {
      await ioRedis.set(`redirect:${state}`, redirectUrl, 'EX', 3600);
    }
    await ioRedis.set(`organization:${state}`, orgId, 'EX', 3600);
    await ioRedis.set(`login:${state}`, codeVerifier, 'EX', 3600);

    return {
      provider: normalized,
      organizationId: orgId,
      url,
    };
  }

  listVideos(): { videos: StudioVideoItem[] } {
    const byFilename = new Map<string, StudioVideoItem>();

    for (const dir of this.getVideoSearchDirs()) {
      if (!existsSync(dir)) {
        continue;
      }
      let entries: string[] = [];
      try {
        entries = readdirSync(dir);
      } catch (err) {
        this.logger.warn(
          `Failed to read video directory ${dir}: ${(err as Error).message}`
        );
        continue;
      }

      const base = resolve(dir);
      for (const entry of entries) {
        if (extname(entry).toLowerCase() !== '.mp4') {
          continue;
        }
        const filePath = resolve(base, entry);
        if (!filePath.startsWith(base + sep)) {
          continue;
        }
        try {
          const stats = statSync(filePath);
          if (!stats.isFile()) {
            continue;
          }
          const existing = byFilename.get(entry);
          if (existing && existing.mtimeMs >= stats.mtimeMs) {
            continue;
          }
          byFilename.set(entry, {
            filename: entry,
            sizeMb: Number((stats.size / (1024 * 1024)).toFixed(2)),
            mtimeMs: stats.mtimeMs,
            createdAt: stats.mtime.toISOString(),
            url: `/api/studio/videos/${entry}`,
          });
        } catch {
          continue;
        }
      }
    }

    const videos = Array.from(byFilename.values()).sort(
      (a, b) =>
        b.mtimeMs - a.mtimeMs ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return { videos };
  }

  async syncVideosToMediaLibrary(
    req?: Request,
    explicitOrgId?: string
  ): Promise<{ syncedCount: number; videos: StudioVideoItem[] }> {
    const orgId = await this.resolveOrganizationId(req, explicitOrgId);
    if (!orgId) {
      throw new BadRequestException(
        'No Postiz organization found to sync media'
      );
    }

    const { videos } = this.listVideos();
    const existingKeys = new Set<string>();
    try {
      const existingMedia = await this._prisma.media.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
        },
        select: {
          name: true,
          path: true,
        },
      });
      for (const item of existingMedia) {
        if (item.path) {
          existingKeys.add(item.path);
        }
        if (item.name) {
          existingKeys.add(item.name);
        }
      }
    } catch (err) {
      this.logger.warn(
        `Failed to query existing media for org ${orgId}: ${(err as Error).message}`
      );
    }

    const publicBaseUrl = (
      process.env.FRONTEND_URL || 'https://postiz.169.40.116.97.sslip.io'
    ).replace(/\/+$/, '');

    let syncedCount = 0;
    for (const video of videos) {
      const publicUrl = `${publicBaseUrl}/api/studio/videos/${video.filename}`;
      if (
        existingKeys.has(publicUrl) ||
        existingKeys.has(video.url) ||
        existingKeys.has(video.filename)
      ) {
        continue;
      }
      try {
        await this._mediaService.saveFile(
          orgId,
          video.filename,
          publicUrl,
          video.filename
        );
        syncedCount += 1;
        existingKeys.add(publicUrl);
        existingKeys.add(video.url);
        existingKeys.add(video.filename);
      } catch (err) {
        this.logger.warn(
          `Failed to sync video ${video.filename} to media library: ${(err as Error).message}`
        );
      }
    }

    return { syncedCount, videos };
  }

  resolveStudioVideoPath(filename: string): {
    filePath: string;
    size: number;
    mtime: Date;
  } {
    const safeName = filename.replace(/[\\/]/g, '');
    if (
      !safeName ||
      safeName !== filename ||
      extname(safeName).toLowerCase() !== '.mp4'
    ) {
      throw new NotFoundException('Video not found');
    }

    for (const dir of this.getVideoSearchDirs()) {
      const base = resolve(dir);
      const filePath = resolve(base, safeName);
      if (filePath.startsWith(base + sep) && existsSync(filePath)) {
        const stats = statSync(filePath);
        if (stats.isFile()) {
          return { filePath, size: stats.size, mtime: stats.mtime };
        }
      }
    }

    throw new NotFoundException('Video not found');
  }

  private readTopicsSync(): StudioTopic[] {
    const filePath = this.getTopicsFilePath();
    if (!existsSync(filePath)) {
      const now = new Date().toISOString();
      const seeded: StudioTopic[] = DEFAULT_STUDIO_TOPICS.map((item) => ({
        id: uuidv4(),
        topic: item.topic,
        mode: item.mode,
        createdAt: now,
      }));
      this.writeJsonAtomicSync(filePath, seeded);
      return seeded;
    }
    return this.readJsonArraySync<StudioTopic>(filePath);
  }

  private writeTopicsSync(topics: StudioTopic[]): void {
    this.writeJsonAtomicSync(this.getTopicsFilePath(), topics);
  }

  async listTopics(): Promise<StudioTopic[]> {
    return this.withLock(() => this.readTopicsSync());
  }

  async createTopic(input: CreateStudioTopicInput): Promise<StudioTopic> {
    const topic = String(input?.topic || '').trim();
    if (!topic) {
      throw new BadRequestException('topic is required');
    }
    const mode: StudioMode = input?.mode === '2d' ? '2d' : '3d';
    const created: StudioTopic = {
      id: uuidv4(),
      topic,
      mode,
      createdAt: new Date().toISOString(),
    };

    return this.withLock(() => {
      const topics = this.readTopicsSync();
      topics.push(created);
      this.writeTopicsSync(topics);
      return created;
    });
  }

  async deleteTopic(id: string): Promise<{ ok: true; id: string }> {
    return this.withLock(() => {
      const topics = this.readTopicsSync();
      const next = topics.filter((item) => item.id !== id);
      if (next.length === topics.length) {
        throw new NotFoundException(`Studio topic ${id} not found`);
      }
      this.writeTopicsSync(next);
      return { ok: true as const, id };
    });
  }

  // =========================================================================
  // Automation Engine (studio_automation.json)
  // =========================================================================

  private getDefaultAutomationConfig(): AutomationConfig {
    return {
      enabled: false,
      niches: [...DEFAULT_AUTOMATION_NICHES],
      selectedNiches: [DEFAULT_AUTOMATION_NICHES[0]],
      customNiches: [],
      activeNiche: DEFAULT_AUTOMATION_NICHES[0],
      mode: '3d',
      visualStyle: 'cinematic_3d',
      audioEnabled: true,
      voiceoverEnabled: true,
      sfxEnabled: true,
      bgmEnabled: true,
      sfxIntensity: 'balanced',
      duration: '60s',
      sceneCount: 8,
      videoCategory: 'explainer_dismantle',
      explodedDismantle: true,
      macroCutaways: true,
      cameraEnergy: 'dynamic',
      colorMood: 'studio_neutral',
      hudStyle: 'full_telemetry',
      vfxDensity: 'balanced',
      transitionStyle: 'beat_hard_cuts',
      scheduleType: 'daily',
      dailyTime: '18:00',
      intervalHours: 12,
      selectedTimes: ['09:00', '18:00'],
      platforms: ['instagram', 'x', 'facebook'],
      channels: ['instagram', 'x', 'facebook'],
      lastRunAt: null,
      nextRunAt: null,
      lastRunStatus: 'idle',
      lastRunTopic: null,
      savedAutomations: [],
    };
  }

  private normalizeTimeString(value: unknown, fallback: string): string {
    const raw = String(value ?? '').trim();
    const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(raw);
    if (!match) {
      return fallback;
    }
    return `${match[1].padStart(2, '0')}:${match[2]}`;
  }

  private normalizeAutomationStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return Array.from(
      new Set(value.map((item) => String(item ?? '').trim()).filter(Boolean))
    );
  }

  private sanitizeAutomationBaseFields(
    raw: Partial<AutomationConfig> | Partial<SavedAutomationItem>,
    defaults: Omit<AutomationConfig, 'savedAutomations'>
  ): Omit<AutomationConfig, 'savedAutomations'> {
    const rawNiches = this.normalizeAutomationStringArray(raw.niches);
    const niches = Array.from(
      new Set(rawNiches.length ? rawNiches : defaults.niches)
    );
    const candidateActiveNiche =
      typeof raw.activeNiche === 'string' && raw.activeNiche.trim()
        ? raw.activeNiche.trim()
        : niches[0];
    const activeNiche =
      rawNiches.length > 0 && !niches.includes(candidateActiveNiche)
        ? niches[0]
        : candidateActiveNiche;
    if (!niches.includes(activeNiche)) {
      niches.push(activeNiche);
    }

    const selectedNiches = Array.isArray(raw.selectedNiches)
      ? this.normalizeAutomationStringArray(raw.selectedNiches)
      : [...niches];
    const customNiches = Array.isArray(raw.customNiches)
      ? this.normalizeAutomationStringArray(raw.customNiches)
      : [];

    const mode: StudioMode = raw.mode === '2d' ? '2d' : '3d';
    const visualStyle = this.normalizeVisualStyle(raw.visualStyle, mode);
    const audioEnabled = this.parseBoolean(
      raw.audioEnabled,
      defaults.audioEnabled
    );
    const voiceoverEnabled = this.parseBoolean(
      raw.voiceoverEnabled,
      defaults.voiceoverEnabled
    );
    const sfxEnabled = this.parseBoolean(raw.sfxEnabled, defaults.sfxEnabled);
    const bgmEnabled = this.parseBoolean(raw.bgmEnabled, defaults.bgmEnabled);
    const sfxIntensity = this.normalizeSfxIntensity(raw.sfxIntensity);
    const choreography = this.normalizeChoreographyFields(raw);
    const scheduleType: AutomationScheduleType =
      raw.scheduleType === 'interval' || raw.scheduleType === 'times'
        ? raw.scheduleType
        : 'daily';
    const dailyTime = this.normalizeTimeString(
      raw.dailyTime,
      defaults.dailyTime
    );
    const intervalHours = Math.max(
      1,
      Math.min(168, Math.round(Number(raw.intervalHours) || 12))
    );
    const rawSelectedTimes = Array.isArray(raw.selectedTimes)
      ? raw.selectedTimes
          .map((t) => this.normalizeTimeString(t, ''))
          .filter(Boolean)
      : defaults.selectedTimes;
    const selectedTimes = Array.from(
      new Set(
        rawSelectedTimes.length ? rawSelectedTimes : defaults.selectedTimes
      )
    ).sort();
    const platforms = Array.isArray(raw.platforms)
      ? this.normalizePlatforms(raw.platforms)
      : Array.isArray(raw.channels)
        ? this.normalizePlatforms(raw.channels)
        : defaults.platforms;
    const channels = Array.isArray(raw.channels)
      ? this.normalizePlatforms(raw.channels)
      : [...platforms];

    return {
      enabled: Boolean(raw.enabled),
      niches,
      selectedNiches,
      customNiches,
      activeNiche,
      mode,
      visualStyle,
      audioEnabled,
      voiceoverEnabled,
      sfxEnabled,
      bgmEnabled,
      sfxIntensity,
      ...choreography,
      scheduleType,
      dailyTime,
      intervalHours,
      selectedTimes,
      platforms,
      channels,
      lastRunAt: typeof raw.lastRunAt === 'number' ? raw.lastRunAt : null,
      nextRunAt: typeof raw.nextRunAt === 'number' ? raw.nextRunAt : null,
      lastRunStatus: raw.lastRunStatus || 'idle',
      lastRunTopic:
        typeof raw.lastRunTopic === 'string' ? raw.lastRunTopic : null,
    };
  }

  private sanitizeSavedAutomationItem(
    raw: Partial<SavedAutomationItem>,
    fallbackId?: string
  ): SavedAutomationItem {
    const defaults = this.getDefaultAutomationConfig();
    const base = this.sanitizeAutomationBaseFields(raw, defaults);
    const choreography = this.normalizeChoreographyFields(base);
    const id =
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : fallbackId || uuidv4();
    const name =
      typeof raw.name === 'string' && raw.name.trim()
        ? raw.name.trim()
        : `${base.activeNiche} (${base.mode.toUpperCase()})`;

    return {
      id,
      name,
      ...base,
      selectedNiches: base.selectedNiches ?? [base.activeNiche],
      customNiches: base.customNiches ?? [],
      duration: choreography.duration,
      sceneCount: choreography.sceneCount,
      videoCategory: choreography.videoCategory,
      explodedDismantle: choreography.explodedDismantle,
      macroCutaways: choreography.macroCutaways,
      cameraEnergy: choreography.cameraEnergy,
      colorMood: choreography.colorMood,
      hudStyle: choreography.hudStyle,
      vfxDensity: choreography.vfxDensity,
      transitionStyle: choreography.transitionStyle,
      channels: base.channels ?? [...base.platforms],
      ...(typeof raw.createdAt === 'string' ? { createdAt: raw.createdAt } : {}),
      ...(typeof raw.updatedAt === 'string' ? { updatedAt: raw.updatedAt } : {}),
    };
  }

  private sanitizeAutomationConfig(
    raw: Partial<AutomationConfig>
  ): AutomationConfig {
    const defaults = this.getDefaultAutomationConfig();
    const base = this.sanitizeAutomationBaseFields(raw, defaults);
    const savedAutomations = Array.isArray(raw.savedAutomations)
      ? raw.savedAutomations
          .filter((item): item is SavedAutomationItem =>
            Boolean(item && typeof item === 'object')
          )
          .map((item) => this.sanitizeSavedAutomationItem(item))
      : [];

    return {
      ...base,
      migratedPrimaryToSaved: Boolean(raw.migratedPrimaryToSaved),
      savedAutomations,
    };
  }

  private mergeAutomationPatch(
    current: Omit<AutomationConfig, 'savedAutomations'>,
    input: UpdateAutomationInput
  ): Partial<AutomationConfig> {
    const nextMode = input.mode ?? current.mode;
    return {
      ...current,
      ...(input.enabled !== undefined ? { enabled: input.enabled } : {}),
      ...(input.niches !== undefined ? { niches: input.niches } : {}),
      ...(input.selectedNiches !== undefined
        ? { selectedNiches: input.selectedNiches }
        : input.niches !== undefined
          ? { selectedNiches: input.niches }
          : {}),
      ...(input.customNiches !== undefined
        ? { customNiches: input.customNiches }
        : {}),
      ...(input.activeNiche !== undefined
        ? { activeNiche: input.activeNiche }
        : input.niches !== undefined && input.niches.length > 0
          ? { activeNiche: input.niches[0] }
          : {}),
      ...(input.mode !== undefined ? { mode: input.mode } : {}),
      ...(input.visualStyle !== undefined
        ? {
            visualStyle: this.normalizeVisualStyle(
              input.visualStyle,
              nextMode
            ),
          }
        : {}),
      ...(input.audioEnabled !== undefined
        ? { audioEnabled: input.audioEnabled }
        : {}),
      ...(input.voiceoverEnabled !== undefined
        ? { voiceoverEnabled: input.voiceoverEnabled }
        : {}),
      ...(input.sfxEnabled !== undefined
        ? { sfxEnabled: input.sfxEnabled }
        : {}),
      ...(input.bgmEnabled !== undefined
        ? { bgmEnabled: input.bgmEnabled }
        : {}),
      ...(input.sfxIntensity !== undefined
        ? { sfxIntensity: this.normalizeSfxIntensity(input.sfxIntensity) }
        : {}),
      ...(input.presetId !== undefined
        ? {
            presetId:
              typeof input.presetId === 'string' && input.presetId.trim()
                ? input.presetId.trim()
                : undefined,
          }
        : {}),
      ...(input.duration !== undefined
        ? {
            duration:
              typeof input.duration === 'number' &&
              Number.isFinite(input.duration)
                ? `${Math.max(1, Math.round(input.duration))}s`
                : String(input.duration).trim() || current.duration || '60s',
          }
        : {}),
      ...(input.sceneCount !== undefined
        ? { sceneCount: this.normalizeSceneCount(input.sceneCount) }
        : {}),
      ...(input.videoCategory !== undefined
        ? {
            videoCategory: this.normalizeEnum(
              input.videoCategory,
              VALID_VIDEO_CATEGORIES,
              'explainer_dismantle'
            ),
          }
        : {}),
      ...(input.explodedDismantle !== undefined
        ? { explodedDismantle: input.explodedDismantle }
        : {}),
      ...(input.macroCutaways !== undefined
        ? { macroCutaways: input.macroCutaways }
        : {}),
      ...(input.cameraEnergy !== undefined
        ? {
            cameraEnergy: this.normalizeEnum(
              input.cameraEnergy,
              VALID_CAMERA_ENERGIES,
              'dynamic'
            ),
          }
        : {}),
      ...(input.colorMood !== undefined
        ? {
            colorMood: this.normalizeEnum(
              input.colorMood,
              VALID_COLOR_MOODS,
              'studio_neutral'
            ),
          }
        : {}),
      ...(input.hudStyle !== undefined
        ? {
            hudStyle: this.normalizeEnum(
              input.hudStyle,
              VALID_HUD_STYLES,
              'full_telemetry'
            ),
          }
        : {}),
      ...(input.vfxDensity !== undefined
        ? {
            vfxDensity: this.normalizeEnum(
              input.vfxDensity,
              VALID_VFX_DENSITIES,
              'balanced'
            ),
          }
        : {}),
      ...(input.transitionStyle !== undefined
        ? {
            transitionStyle: this.normalizeEnum(
              input.transitionStyle,
              VALID_TRANSITION_STYLES,
              'beat_hard_cuts'
            ),
          }
        : {}),
      ...(input.scheduleType !== undefined
        ? { scheduleType: input.scheduleType }
        : {}),
      ...(input.dailyTime !== undefined ? { dailyTime: input.dailyTime } : {}),
      ...(input.intervalHours !== undefined
        ? { intervalHours: input.intervalHours }
        : {}),
      ...(input.selectedTimes !== undefined
        ? { selectedTimes: input.selectedTimes }
        : {}),
      ...(input.platforms !== undefined
        ? { platforms: this.normalizePlatforms(input.platforms) }
        : {}),
      ...(input.channels !== undefined
        ? { channels: this.normalizePlatforms(input.channels) }
        : {}),
    };
  }

  private computeNextRunAt(
    config: Pick<
      AutomationConfig,
      'enabled' | 'scheduleType' | 'intervalHours' | 'selectedTimes' | 'dailyTime'
    >,
    fromMs = Date.now()
  ): number | null {
    if (!config.enabled) {
      return null;
    }

    if (config.scheduleType === 'interval') {
      const hours = Math.max(1, Number(config.intervalHours) || 12);
      return fromMs + hours * 60 * 60 * 1000;
    }

    if (config.scheduleType === 'times') {
      const times = config.selectedTimes.length
        ? config.selectedTimes
        : ['09:00', '18:00'];
      const candidates: number[] = [];
      const base = dayjs(fromMs);
      for (const timeStr of times) {
        const [hh, mm] = this.normalizeTimeString(timeStr, '09:00')
          .split(':')
          .map(Number);
        const todaySlot = base
          .hour(hh)
          .minute(mm)
          .second(0)
          .millisecond(0)
          .valueOf();
        candidates.push(
          todaySlot > fromMs
            ? todaySlot
            : base
                .add(1, 'day')
                .hour(hh)
                .minute(mm)
                .second(0)
                .millisecond(0)
                .valueOf()
        );
      }
      return candidates.length ? Math.min(...candidates) : null;
    }

    // Default: 'daily'
    const [hh, mm] = this.normalizeTimeString(config.dailyTime, '18:00')
      .split(':')
      .map(Number);
    const base = dayjs(fromMs);
    const todaySlot = base
      .hour(hh)
      .minute(mm)
      .second(0)
      .millisecond(0)
      .valueOf();
    return todaySlot > fromMs
      ? todaySlot
      : base
          .add(1, 'day')
          .hour(hh)
          .minute(mm)
          .second(0)
          .millisecond(0)
          .valueOf();
  }

  private readAutomationSync(): AutomationConfig {
    const filePath = this.getAutomationFilePath();
    const defaults = this.getDefaultAutomationConfig();
    if (!existsSync(filePath)) {
      this.writeJsonAtomicSync(filePath, defaults);
      return defaults;
    }
    const raw = this.readJsonObjectSync<AutomationConfig>(filePath, defaults);
    return this.sanitizeAutomationConfig(raw);
  }

  private writeAutomationSync(config: AutomationConfig): void {
    this.writeJsonAtomicSync(this.getAutomationFilePath(), config);
  }

  private syncAutomationRunStatusSync(
    status: AutomationRunStatus,
    topic?: string | null,
    automationId?: string
  ): void {
    const config = this.readAutomationSync();
    if (automationId && Array.isArray(config.savedAutomations)) {
      const target = config.savedAutomations.find((a) => a.id === automationId);
      if (target) {
        target.lastRunStatus = status;
        if (topic) {
          target.lastRunTopic = topic;
        }
        this.writeAutomationSync(config);
        return;
      }
    }
    config.lastRunStatus = status;
    if (topic) {
      config.lastRunTopic = topic;
    }
    this.writeAutomationSync(config);
  }

  private queueAutomationJobSync(
    config: AutomationConfig | SavedAutomationItem,
    topicOverride?: string,
    options?: { automationId?: string; persistPrimary?: boolean }
  ): StudioJob {
    const nowIso = new Date().toISOString();
    const topic =
      topicOverride?.trim() || `Auto Trend: ${config.activeNiche}`;
    const skill = config.mode === '2d' ? '/2d-explainer' : '/3d-explainer';
    const initialLog = `Automation queued (${config.mode.toUpperCase()} | ${config.activeNiche}): ${topic}`;

    const visualStyle = this.normalizeVisualStyle(
      config.visualStyle,
      config.mode
    );
    const audioEnabled = this.parseBoolean(config.audioEnabled, true);
    const voiceoverEnabled = this.parseBoolean(config.voiceoverEnabled, true);
    const sfxEnabled = this.parseBoolean(config.sfxEnabled, true);
    const bgmEnabled = this.parseBoolean(config.bgmEnabled, true);
    const sfxIntensity = this.normalizeSfxIntensity(config.sfxIntensity);
    const choreography = this.normalizeChoreographyFields(config);
    const effectiveChannels =
      config.channels && config.channels.length
        ? config.channels
        : config.platforms;
    const effectivePlatforms = effectiveChannels.length
      ? effectiveChannels
      : config.platforms;

    const job: StudioJob = {
      id: uuidv4(),
      topic,
      mode: config.mode,
      visualStyle,
      audioEnabled,
      voiceoverEnabled,
      sfxEnabled,
      bgmEnabled,
      sfxIntensity,
      ...choreography,
      skill,
      type: 'trend_auto',
      isAutomation: true,
      ...(options?.automationId ? { automationId: options.automationId } : {}),
      niche: config.activeNiche,
      caption: '',
      autoPost: effectivePlatforms.length > 0 || effectiveChannels.length > 0,
      platforms: effectivePlatforms,
      channels: effectiveChannels,
      scheduleAt: null,
      organizationId: null,
      status: 'queued',
      progress: 0,
      cancelled: false,
      log: initialLog,
      logs: [initialLog],
      history: [
        {
          timestamp: nowIso,
          message: initialLog,
          status: 'queued',
          progress: 0,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const jobs = this.readJobsSync();
    jobs.push(job);
    this.writeJobsSync(jobs);

    config.lastRunAt = Date.now();
    config.lastRunStatus = 'queued';
    config.lastRunTopic = job.topic;
    if (config.enabled) {
      config.nextRunAt = this.computeNextRunAt(config, config.lastRunAt);
    }
    if (options?.persistPrimary !== false) {
      this.writeAutomationSync(config as AutomationConfig);
    }
    this.pushRecentWorkerLogs([`[auto] Queued trend_auto job: ${job.topic}`]);

    return job;
  }

  async getAutomationConfig(): Promise<AutomationConfig> {
    return this.withLock(() => {
      const config = this.readAutomationSync();
      if (config.enabled && !config.nextRunAt) {
        config.nextRunAt = this.computeNextRunAt(config);
        this.writeAutomationSync(config);
      } else if (!config.enabled && config.nextRunAt !== null) {
        config.nextRunAt = null;
        this.writeAutomationSync(config);
      }
      return config;
    });
  }

  async updateAutomationConfig(
    input: UpdateAutomationInput
  ): Promise<AutomationConfig> {
    return this.withLock(() => {
      const current = this.readAutomationSync();
      const merged = this.sanitizeAutomationConfig({
        ...this.mergeAutomationPatch(current, input),
        migratedPrimaryToSaved: current.migratedPrimaryToSaved,
        savedAutomations: current.savedAutomations || [],
      });

      merged.nextRunAt = merged.enabled ? this.computeNextRunAt(merged) : null;
      this.writeAutomationSync(merged);
      return merged;
    });
  }

  async runAutomationNow(
    topicOverride?: string
  ): Promise<{ ok: true; job: StudioJob; automation: AutomationConfig }> {
    return this.withLock(() => {
      const config = this.readAutomationSync();
      const job = this.queueAutomationJobSync(config, topicOverride);
      return {
        ok: true as const,
        job,
        automation: config,
      };
    });
  }

  private ensurePrimaryMigratedSync(config: AutomationConfig): boolean {
    if (config.migratedPrimaryToSaved) {
      return false;
    }
    config.migratedPrimaryToSaved = true;
    const list = [...(config.savedAutomations || [])];
    const hasPrimaryMeaningful =
      config.enabled ||
      config.lastRunAt !== null ||
      (Array.isArray(config.channels) && config.channels.length > 0) ||
      (Array.isArray(config.customNiches) && config.customNiches.length > 0);
    if (hasPrimaryMeaningful) {
      const nowIso = new Date().toISOString();
      const primaryItem = this.sanitizeSavedAutomationItem(
        {
          ...config,
          id: uuidv4(),
          name: 'Primary Automation',
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        undefined
      );
      primaryItem.nextRunAt = primaryItem.enabled
        ? primaryItem.nextRunAt || this.computeNextRunAt(primaryItem)
        : null;
      config.savedAutomations = [primaryItem, ...list];
    }
    return true;
  }

  async listSavedAutomations(): Promise<{
    automations: SavedAutomationItem[];
  }> {
    return this.withLock(() => {
      const config = this.readAutomationSync();
      let dirty = this.ensurePrimaryMigratedSync(config);
      const automations = config.savedAutomations || [];
      for (const item of automations) {
        if (item.enabled && !item.nextRunAt) {
          item.nextRunAt = this.computeNextRunAt(item);
          dirty = true;
        } else if (!item.enabled && item.nextRunAt !== null) {
          item.nextRunAt = null;
          dirty = true;
        }
      }
      if (dirty) {
        this.writeAutomationSync(config);
      }
      return { automations };
    });
  }

  async createSavedAutomation(
    input: UpsertSavedAutomationInput
  ): Promise<{
    ok: true;
    automation: SavedAutomationItem;
    automations: SavedAutomationItem[];
  }> {
    return this.withLock(() => {
      const config = this.readAutomationSync();
      this.ensurePrimaryMigratedSync(config);
      const nowIso = new Date().toISOString();
      const defaults = this.getDefaultAutomationConfig();
      const merged = this.mergeAutomationPatch(defaults, input || {});
      const created = this.sanitizeSavedAutomationItem(
        {
          ...merged,
          id: uuidv4(),
          name: input?.name,
          lastRunAt: null,
          nextRunAt: null,
          lastRunStatus: 'idle',
          lastRunTopic: null,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        undefined
      );
      created.nextRunAt = created.enabled
        ? this.computeNextRunAt(created)
        : null;

      const list = [...(config.savedAutomations || []), created];
      config.savedAutomations = list;
      this.writeAutomationSync(config);

      return {
        ok: true as const,
        automation: created,
        automations: list,
      };
    });
  }

  async updateSavedAutomation(
    id: string,
    input: UpsertSavedAutomationInput
  ): Promise<{
    ok: true;
    automation: SavedAutomationItem;
    automations: SavedAutomationItem[];
  }> {
    return this.withLock(() => {
      const config = this.readAutomationSync();
      const list = [...(config.savedAutomations || [])];
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) {
        throw new NotFoundException(`Saved automation ${id} not found`);
      }

      const current = list[idx];
      const merged = this.mergeAutomationPatch(current, input || {});
      const updated = this.sanitizeSavedAutomationItem(
        {
          ...merged,
          id: current.id,
          name: input?.name !== undefined ? input.name : current.name,
          lastRunAt: current.lastRunAt,
          nextRunAt: current.nextRunAt,
          lastRunStatus: current.lastRunStatus,
          lastRunTopic: current.lastRunTopic,
          createdAt: current.createdAt,
          updatedAt: new Date().toISOString(),
        },
        current.id
      );
      updated.nextRunAt = updated.enabled
        ? this.computeNextRunAt(updated)
        : null;

      list[idx] = updated;
      config.savedAutomations = list;
      this.writeAutomationSync(config);

      return {
        ok: true as const,
        automation: updated,
        automations: list,
      };
    });
  }

  async deleteSavedAutomation(id: string): Promise<{
    ok: true;
    id: string;
    automations: SavedAutomationItem[];
  }> {
    return this.withLock(() => {
      const config = this.readAutomationSync();
      const list = config.savedAutomations || [];
      const next = list.filter((item) => item.id !== id);
      if (next.length === list.length) {
        throw new NotFoundException(`Saved automation ${id} not found`);
      }
      config.savedAutomations = next;
      this.writeAutomationSync(config);
      return {
        ok: true as const,
        id,
        automations: next,
      };
    });
  }

  async runSavedAutomation(
    id: string,
    topicOverride?: string
  ): Promise<{
    ok: true;
    job: StudioJob;
    automation: SavedAutomationItem;
  }> {
    return this.withLock(() => {
      const config = this.readAutomationSync();
      const list = config.savedAutomations || [];
      const item = list.find((entry) => entry.id === id);
      if (!item) {
        throw new NotFoundException(`Saved automation ${id} not found`);
      }

      const job = this.queueAutomationJobSync(item, topicOverride, {
        automationId: item.id,
        persistPrimary: false,
      });
      this.writeAutomationSync(config);

      return {
        ok: true as const,
        job,
        automation: item,
      };
    });
  }

  async tickAutomationScheduler(): Promise<void> {
    await this.withLock(() => {
      const config = this.readAutomationSync();
      const nowMs = Date.now();
      const jobs = this.readJobsSync();
      const hasActiveAutomationJob = jobs.some(
        (j) =>
          (j.isAutomation || j.type === 'trend_auto') &&
          !j.cancelled &&
          (j.status === 'queued' ||
            j.status === 'generating' ||
            j.status === 'rendering' ||
            j.status === 'uploading')
      );
      if (hasActiveAutomationJob) {
        return;
      }

      const saved = config.savedAutomations || [];
      if (saved.length > 0) {
        let dirty = false;
        for (const item of saved) {
          if (!item.enabled) {
            continue;
          }
          if (!item.nextRunAt) {
            item.nextRunAt = this.computeNextRunAt(item, nowMs);
            dirty = true;
          }
          if (item.nextRunAt && nowMs >= item.nextRunAt) {
            const job = this.queueAutomationJobSync(item, undefined, {
              automationId: item.id,
              persistPrimary: false,
            });
            this.writeAutomationSync(config);
            this.logger.log(
              `Automation scheduler queued trend_auto job ${job.id} (${item.name} | ${item.activeNiche})`
            );
            return;
          }
        }
        if (dirty) {
          this.writeAutomationSync(config);
        }
        return;
      }

      if (!config.enabled || !config.nextRunAt || nowMs < config.nextRunAt) {
        return;
      }

      const job = this.queueAutomationJobSync(config);
      this.logger.log(
        `Automation scheduler queued trend_auto job ${job.id} (${config.activeNiche})`
      );
    });
  }

  // =========================================================================
  // No-Code Antigravity CLI & Model Settings (studio_cli_settings.json)
  // =========================================================================

  private generatePairingToken(): string {
    return `ag_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
  }

  private getDefaultCliSettings(): CliSettings {
    return {
      activeModel: DEFAULT_CLI_MODEL,
      effort: 'medium',
      autoStartWorker: true,
      cliConnected: false,
      pairingToken: this.generatePairingToken(),
    };
  }

  private sanitizeCliSettings(raw: Partial<CliSettings>): CliSettings {
    const defaults = this.getDefaultCliSettings();
    const effort: CliEffort =
      raw.effort === 'low' || raw.effort === 'high' ? raw.effort : 'medium';
    const activeModel =
      typeof raw.activeModel === 'string' && raw.activeModel.trim()
        ? raw.activeModel.trim()
        : defaults.activeModel;
    const pairingToken =
      typeof raw.pairingToken === 'string' && raw.pairingToken.trim()
        ? raw.pairingToken.trim()
        : defaults.pairingToken;

    return {
      activeModel,
      effort,
      autoStartWorker:
        raw.autoStartWorker !== undefined
          ? Boolean(raw.autoStartWorker)
          : defaults.autoStartWorker,
      cliConnected: Boolean(raw.cliConnected),
      pairingToken,
    };
  }

  private readCliSettingsSync(): CliSettings {
    const filePath = this.getCliSettingsFilePath();
    if (!existsSync(filePath)) {
      const defaults = this.getDefaultCliSettings();
      this.writeJsonAtomicSync(filePath, defaults);
      return defaults;
    }
    const defaults = this.getDefaultCliSettings();
    const raw = this.readJsonObjectSync<CliSettings>(filePath, defaults);
    return this.sanitizeCliSettings(raw);
  }

  private writeCliSettingsSync(settings: CliSettings): void {
    this.writeJsonAtomicSync(this.getCliSettingsFilePath(), settings);
  }

  private buildWorkerCommand(pairingToken: string): string {
    return `WORKER_TOKEN=${pairingToken} npm run studio:worker`;
  }

  async getCliSettings(): Promise<CliSettings> {
    return this.withLock(() => this.readCliSettingsSync());
  }

  async updateCliSettings(
    input: UpdateCliSettingsInput
  ): Promise<CliSettings> {
    return this.withLock(() => {
      const current = this.readCliSettingsSync();
      const updated = this.sanitizeCliSettings({
        ...current,
        ...(input.activeModel !== undefined
          ? { activeModel: input.activeModel }
          : {}),
        ...(input.effort !== undefined ? { effort: input.effort } : {}),
        ...(input.autoStartWorker !== undefined
          ? { autoStartWorker: input.autoStartWorker }
          : {}),
        ...(input.cliConnected !== undefined
          ? { cliConnected: input.cliConnected }
          : {}),
        ...(input.pairingToken !== undefined
          ? { pairingToken: input.pairingToken }
          : {}),
      });
      this.writeCliSettingsSync(updated);
      this.pushRecentWorkerLogs([
        `[cli] Settings updated: model=${updated.activeModel}, effort=${updated.effort}`,
      ]);
      return updated;
    });
  }

  async getCliStatus(): Promise<CliStatusResponse> {
    const settings = await this.withLock(() => this.readCliSettingsSync());
    const worker = this.getWorkerStatus();

    return {
      online: worker.online,
      cliConnected: worker.online || settings.cliConnected,
      activeModel:
        (worker.online && (worker.activeModel || worker.model)) ||
        settings.activeModel,
      effort: settings.effort,
      agentStage: worker.online ? worker.agentStage : 'idle',
      agentDetail: worker.online
        ? worker.agentDetail
        : 'Worker offline — start local worker to process jobs',
      progress: worker.online ? worker.progress : 0,
      lastSeenAt: worker.lastSeenAt,
      recentLogs: [...this.recentWorkerLogs],
      pairingCode: settings.pairingToken,
      workerCommand: this.buildWorkerCommand(settings.pairingToken),
      currentJobId: worker.currentJobId,
      workerId: worker.workerId,
      gpu: worker.gpu,
    };
  }

  getCliModels(): {
    models: AntigravityModelOption[];
    defaultModel: string;
  } {
    return {
      models: AVAILABLE_ANTIGRAVITY_MODELS,
      defaultModel: DEFAULT_CLI_MODEL,
    };
  }

  async connectCli(): Promise<{
    ok: true;
    pairingToken: string;
    pairingCode: string;
    workerCommand: string;
    cliConnected: boolean;
    online: boolean;
    activeModel: string;
    effort: CliEffort;
  }> {
    return this.withLock(() => {
      const settings = this.readCliSettingsSync();
      settings.pairingToken = this.generatePairingToken();
      const worker = this.getWorkerStatus();
      settings.cliConnected = worker.online ? true : true;
      this.writeCliSettingsSync(settings);
      this.pushRecentWorkerLogs([
        `[cli] Pairing token refreshed (${settings.pairingToken.slice(0, 8)}...)`,
      ]);

      return {
        ok: true as const,
        pairingToken: settings.pairingToken,
        pairingCode: settings.pairingToken,
        workerCommand: this.buildWorkerCommand(settings.pairingToken),
        cliConnected: settings.cliConnected,
        online: worker.online,
        activeModel: settings.activeModel,
        effort: settings.effort,
      };
    });
  }

  // =========================================================================
  // Persistent Studio Preferences (studio_preferences.json)
  // =========================================================================

  private getDefaultStudioPreferences(): StudioPreferences {
    return {
      mode: '3d',
      visualStyle: 'cinematic_3d',
      audioEnabled: true,
      voiceoverEnabled: true,
      sfxEnabled: true,
      bgmEnabled: true,
      sfxIntensity: 'balanced',
      autoPost: false,
      platforms: [],
      integrationIds: [],
      presetId: 'engineering_dismantle',
      sceneCount: 8,
      videoCategory: 'explainer_dismantle',
      explodedDismantle: true,
      macroCutaways: true,
      cameraEnergy: 'dynamic',
      colorMood: 'studio_neutral',
      hudStyle: 'full_telemetry',
      vfxDensity: 'balanced',
      transitionStyle: 'beat_hard_cuts',
      panelStates: {},
      updatedAt: new Date().toISOString(),
    };
  }

  private sanitizeStudioPreferences(
    raw: Partial<StudioPreferences> | UpdateStudioPreferencesInput
  ): StudioPreferences {
    const defaults = this.getDefaultStudioPreferences();
    const mode: StudioMode = raw.mode === '2d' ? '2d' : '3d';
    const visualStyle = this.normalizeVisualStyle(raw.visualStyle, mode);
    const choreography = this.normalizeChoreographyFields(
      raw as Record<string, unknown>
    );

    const panelStates: Record<string, boolean> = {};
    if (
      raw.panelStates &&
      typeof raw.panelStates === 'object' &&
      !Array.isArray(raw.panelStates)
    ) {
      for (const [key, val] of Object.entries(raw.panelStates)) {
        if (key.trim()) {
          panelStates[key] = this.parseBoolean(val, false);
        }
      }
    }

    const uiState =
      raw.uiState &&
      typeof raw.uiState === 'object' &&
      !Array.isArray(raw.uiState)
        ? raw.uiState
        : undefined;

    const integrationIds = this.normalizeStringList(raw.integrationIds) ?? [];

    return {
      mode,
      visualStyle,
      audioEnabled: this.parseBoolean(raw.audioEnabled, defaults.audioEnabled),
      voiceoverEnabled: this.parseBoolean(
        raw.voiceoverEnabled,
        defaults.voiceoverEnabled
      ),
      sfxEnabled: this.parseBoolean(raw.sfxEnabled, defaults.sfxEnabled),
      bgmEnabled: this.parseBoolean(raw.bgmEnabled, defaults.bgmEnabled),
      sfxIntensity: this.normalizeSfxIntensity(raw.sfxIntensity),
      autoPost: this.parseBoolean(raw.autoPost, defaults.autoPost),
      platforms: Array.isArray(raw.platforms)
        ? this.normalizePlatforms(raw.platforms)
        : defaults.platforms,
      integrationIds,
      ...choreography,
      panelStates,
      ...(typeof raw.activeTab === 'string' && raw.activeTab.trim()
        ? { activeTab: raw.activeTab.trim() }
        : {}),
      ...(typeof raw.draftTopic === 'string'
        ? { draftTopic: raw.draftTopic }
        : {}),
      ...(uiState ? { uiState } : {}),
      updatedAt:
        typeof (raw as Partial<StudioPreferences>).updatedAt === 'string' &&
        (raw as Partial<StudioPreferences>).updatedAt
          ? ((raw as Partial<StudioPreferences>).updatedAt as string)
          : new Date().toISOString(),
    };
  }

  private readStudioPreferencesSync(): StudioPreferences {
    const filePath = this.getPreferencesFilePath();
    const defaults = this.getDefaultStudioPreferences();
    if (!existsSync(filePath)) {
      this.writeJsonAtomicSync(filePath, defaults);
      return defaults;
    }
    const raw = this.readJsonObjectSync<StudioPreferences>(filePath, defaults);
    return this.sanitizeStudioPreferences(raw);
  }

  private writeStudioPreferencesSync(prefs: StudioPreferences): void {
    this.writeJsonAtomicSync(this.getPreferencesFilePath(), prefs);
  }

  async getStudioPreferences(): Promise<StudioPreferences> {
    return this.withLock(() => this.readStudioPreferencesSync());
  }

  async updateStudioPreferences(
    input: UpdateStudioPreferencesInput
  ): Promise<StudioPreferences> {
    return this.withLock(() => {
      const current = this.readStudioPreferencesSync();
      const mergedPanelStates =
        input.panelStates &&
        typeof input.panelStates === 'object' &&
        !Array.isArray(input.panelStates)
          ? { ...current.panelStates, ...input.panelStates }
          : current.panelStates;
      const mergedUiState =
        input.uiState &&
        typeof input.uiState === 'object' &&
        !Array.isArray(input.uiState)
          ? { ...(current.uiState || {}), ...input.uiState }
          : current.uiState;

      const updated = this.sanitizeStudioPreferences({
        ...current,
        ...input,
        panelStates: mergedPanelStates,
        ...(mergedUiState ? { uiState: mergedUiState } : {}),
        updatedAt: new Date().toISOString(),
      } as Partial<StudioPreferences>);
      this.writeStudioPreferencesSync(updated);
      return updated;
    });
  }
}

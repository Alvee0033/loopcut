import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  HttpStatus,
  Injectable,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { createReadStream, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { Request, Response } from 'express';
import {
  CreateStudioJobInput,
  CreateStudioTopicInput,
  PostJobInput,
  ScheduleDailyVideoInput,
  StudioService,
  UpdateAutomationInput,
  UpdateCliSettingsInput,
  UpdateStudioPreferencesInput,
  UpsertSavedAutomationInput,
  WorkerHeartbeatInput,
  WorkerProgressInput,
} from './studio.service';

@Injectable()
export class WorkerTokenGuard implements CanActivate {
  constructor(private readonly _studioService: StudioService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const token = req.headers['x-worker-token'];
    const headerValue = Array.isArray(token) ? token[0] : token;
    this._studioService.assertWorkerToken(headerValue);
    return true;
  }
}

@ApiTags('Studio')
@Controller('/studio')
export class StudioController {
  constructor(private readonly _studioService: StudioService) {}

  @Post('/jobs')
  createJob(@Body() body: CreateStudioJobInput, @Req() req: Request) {
    return this._studioService.createJob(body, req);
  }

  @Get('/jobs')
  listJobs(@Query('status') status?: string) {
    return this._studioService.listJobs(status);
  }

  @Get('/jobs/:id')
  getJob(@Param('id') id: string) {
    return this._studioService.getJob(id);
  }

  @Post('/jobs/:id/post')
  postJob(
    @Param('id') id: string,
    @Body() body: PostJobInput,
    @Req() req: Request
  ) {
    return this._studioService.postJob(id, body, req);
  }

  @Post('/jobs/:id/cancel')
  cancelJob(@Param('id') id: string) {
    return this._studioService.cancelJob(id);
  }

  @Post('/jobs/:id/retry')
  retryJob(@Param('id') id: string) {
    return this._studioService.retryJob(id);
  }

  @Post('/jobs/:id/resume')
  resumeJob(@Param('id') id: string) {
    return this._studioService.resumeJob(id);
  }

  @Post('/worker/heartbeat')
  @UseGuards(WorkerTokenGuard)
  workerHeartbeat(@Body() body: WorkerHeartbeatInput) {
    return this._studioService.recordWorkerHeartbeat(body);
  }

  @Get('/worker/status')
  getWorkerStatus() {
    return this._studioService.getWorkerStatus();
  }

  @Get('/worker/next')
  @UseGuards(WorkerTokenGuard)
  getNextWorkerJob() {
    return this._studioService.claimNextJob();
  }

  @Post('/worker/progress/:id')
  @UseGuards(WorkerTokenGuard)
  updateWorkerProgress(
    @Param('id') id: string,
    @Body() body: WorkerProgressInput
  ) {
    return this._studioService.updateProgress(id, body);
  }

  @Post('/worker/upload/:id')
  @UseGuards(WorkerTokenGuard)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'file', maxCount: 1 },
        { name: 'video', maxCount: 1 },
      ],
      {
        storage: diskStorage({
          destination: (_req, _file, cb) => {
            const base = process.env.UPLOAD_DIRECTORY || '/tmp';
            const dir = join(base, 'studio');
            mkdirSync(dir, { recursive: true });
            cb(null, dir);
          },
          filename: (req, file, cb) => {
            const safeJobId = String(req.params?.id || 'job').replace(
              /[^a-zA-Z0-9_-]/g,
              ''
            );
            const ext = extname(file.originalname || '').toLowerCase();
            if (ext && ext !== '.mp4') {
              cb(
                new BadRequestException('Only .mp4 video uploads are supported'),
                ''
              );
              return;
            }
            cb(null, `${safeJobId}-${Date.now()}.mp4`);
          },
        }),
        fileFilter: (_req, file, cb) => {
          const ext = extname(file.originalname || '').toLowerCase();
          const mime = (file.mimetype || '').toLowerCase();
          const validExt = !ext || ext === '.mp4';
          const validMime =
            !mime ||
            mime === 'video/mp4' ||
            mime === 'application/octet-stream';
          if (!validExt || !validMime) {
            cb(
              new BadRequestException('Only MP4 files are allowed'),
              false
            );
            return;
          }
          cb(null, true);
        },
        limits: {
          fileSize: 1024 * 1024 * 1024, // 1 GB
        },
      }
    )
  )
  uploadWorkerVideo(
    @Param('id') id: string,
    @UploadedFiles()
    files: { file?: Express.Multer.File[]; video?: Express.Multer.File[] },
    @Body() body: Record<string, any>,
    @Req() req: Request
  ) {
    const file = files?.file?.[0] || files?.video?.[0];
    return this._studioService.handleWorkerUpload(id, file, body, req);
  }

  @Get('/channels')
  listChannels(
    @Req() req: Request,
    @Query('all') all?: string,
    @Query('organizationId') organizationId?: string
  ) {
    return this._studioService.listChannels(
      req,
      all === 'true',
      organizationId
    );
  }

  @Get('/oauth/:provider')
  getOAuthUrl(
    @Param('provider') provider: string,
    @Req() req: Request,
    @Query('redirectUrl') redirectUrl?: string,
    @Query('organizationId') organizationId?: string
  ) {
    return this._studioService.getOAuthConnectUrl(
      provider,
      req,
      redirectUrl,
      organizationId
    );
  }

  @Get('/videos')
  listVideos() {
    return this._studioService.listVideos();
  }

  @Post('/schedule/daily')
  scheduleDailyVideo(
    @Body() body: ScheduleDailyVideoInput,
    @Req() req: Request
  ) {
    return this._studioService.scheduleDailyVideo(body, req);
  }

  @Post('/media/sync')
  syncMedia(
    @Body() body: { organizationId?: string } | undefined,
    @Req() req: Request
  ) {
    return this._studioService.syncVideosToMediaLibrary(
      req,
      body?.organizationId
    );
  }

  @Get('/topics')
  listTopics() {
    return this._studioService.listTopics();
  }

  @Post('/topics')
  createTopic(@Body() body: CreateStudioTopicInput) {
    return this._studioService.createTopic(body);
  }

  @Delete('/topics/:id')
  deleteTopic(@Param('id') id: string) {
    return this._studioService.deleteTopic(id);
  }

  @Get('/automation')
  getAutomation() {
    return this._studioService.getAutomationConfig();
  }

  @Put('/automation')
  updateAutomation(@Body() body: UpdateAutomationInput) {
    return this._studioService.updateAutomationConfig(body || {});
  }

  @Post('/automation')
  saveAutomation(@Body() body: UpdateAutomationInput) {
    return this._studioService.updateAutomationConfig(body || {});
  }

  @Post('/automation/run-now')
  runAutomationNow(@Body() body?: { topic?: string }) {
    return this._studioService.runAutomationNow(body?.topic);
  }

  @Post('/automation/run')
  runAutomation(@Body() body?: { topic?: string }) {
    return this._studioService.runAutomationNow(body?.topic);
  }

  @Get('/automations')
  listSavedAutomations() {
    return this._studioService.listSavedAutomations();
  }

  @Post('/automations')
  createSavedAutomation(@Body() body: UpsertSavedAutomationInput) {
    return this._studioService.createSavedAutomation(body || {});
  }

  @Put('/automations/:id')
  updateSavedAutomation(
    @Param('id') id: string,
    @Body() body: UpsertSavedAutomationInput
  ) {
    return this._studioService.updateSavedAutomation(id, body || {});
  }

  @Delete('/automations/:id')
  deleteSavedAutomation(@Param('id') id: string) {
    return this._studioService.deleteSavedAutomation(id);
  }

  @Post('/automations/:id/run')
  runSavedAutomation(
    @Param('id') id: string,
    @Body() body?: { topic?: string }
  ) {
    return this._studioService.runSavedAutomation(id, body?.topic);
  }

  @Get('/cli/status')
  getCliStatus() {
    return this._studioService.getCliStatus();
  }

  @Get('/cli/settings')
  getCliSettings() {
    return this._studioService.getCliSettings();
  }

  @Put('/cli/settings')
  updateCliSettings(@Body() body: UpdateCliSettingsInput) {
    return this._studioService.updateCliSettings(body || {});
  }

  @Get('/cli/models')
  getCliModels() {
    return this._studioService.getCliModels();
  }

  @Post('/cli/connect')
  connectCli() {
    return this._studioService.connectCli();
  }

  @Get('/preferences')
  getPreferences() {
    return this._studioService.getStudioPreferences();
  }

  @Put('/preferences')
  updatePreferences(@Body() body: UpdateStudioPreferencesInput) {
    return this._studioService.updateStudioPreferences(body || {});
  }

  @Get('/video/:filename')
  streamVideoSingular(
    @Param('filename') filename: string,
    @Req() req: Request,
    @Res() res: Response
  ) {
    return this.serveVideoFile(filename, req, res);
  }

  @Get('/videos/:filename')
  streamVideoPlural(
    @Param('filename') filename: string,
    @Req() req: Request,
    @Res() res: Response
  ) {
    return this.serveVideoFile(filename, req, res);
  }

  private serveVideoFile(filename: string, req: Request, res: Response) {
    const { filePath, size, mtime } =
      this._studioService.resolveStudioVideoPath(filename);

    const rangeHeader = req.headers.range;
    const match = rangeHeader
      ? /^bytes=(\d+)-(\d*)$/.exec(rangeHeader)
      : null;

    if (match) {
      const start = Number(match[1]);
      const end = match[2]
        ? Math.min(Number(match[2]), size - 1)
        : size - 1;

      if (start >= size || start > end) {
        res.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE).set({
          'Content-Range': `bytes */${size}`,
        });
        res.end();
        return;
      }

      res.status(HttpStatus.PARTIAL_CONTENT).set({
        'Content-Type': 'video/mp4',
        'Content-Length': String(end - start + 1),
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Accept-Ranges': 'bytes',
        'Last-Modified': mtime.toUTCString(),
        'Cache-Control': 'public, max-age=31536000, immutable',
      });
      createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.status(HttpStatus.OK).set({
      'Content-Type': 'video/mp4',
      'Content-Length': String(size),
      'Accept-Ranges': 'bytes',
      'Last-Modified': mtime.toUTCString(),
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
    createReadStream(filePath).pipe(res);
  }
}

import { Module } from '@nestjs/common';
import { StudioController, WorkerTokenGuard } from './studio.controller';
import { StudioService } from './studio.service';

@Module({
  imports: [],
  controllers: [StudioController],
  providers: [StudioService, WorkerTokenGuard],
  exports: [StudioService],
})
export class StudioModule {}

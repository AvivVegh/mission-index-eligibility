import { Module } from '@nestjs/common';
import { ScoreService } from './score.service';

@Module({
  imports: [],
  providers: [ScoreService],
  exports: [ScoreService],
})
export class ScoreModule {}

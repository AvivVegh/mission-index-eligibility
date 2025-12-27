import { Module } from '@nestjs/common';

import { MortgageService } from './mortgage.service';
import { ScoreModule } from '../scoring/score.module';
import { QueueModule } from '../queue/queue.module';

@Module({
  imports: [ScoreModule, QueueModule],
  providers: [MortgageService],
})
export class MortgageModule {}

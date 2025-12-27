import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { FannieMaeRequestDto } from './dto/fannie-mae-request.dto';
import { FannieMaeResponseDto } from './dto/fannie-mae-response.dto';

@Injectable()
export class ScoreService {
  private readonly logger = new Logger(ScoreService.name);
  private readonly scoreApiUrl: string;
  constructor() {
    this.scoreApiUrl = process.env.SCORE_API_URL;
  }

  async getScore(payload: FannieMaeRequestDto): Promise<FannieMaeResponseDto> {
    this.logger.log(
      `Calling Fannie Mae API for referenceIdentifier: ${payload.referenceIdentifier}`,
    );
    const response = await axios.post<FannieMaeResponseDto>(
      this.scoreApiUrl,
      payload,
    );

    if (response.status !== HttpStatus.OK) {
      throw new Error('Failed to get score');
    }

    return response.data;
  }
}

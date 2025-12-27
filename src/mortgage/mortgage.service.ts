import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  OnModuleInit,
} from '@nestjs/common';
import { MortgageUpdateEventDto } from './dto/mortgage-update-request.dto';
import { ScoreService } from 'src/scoring/score.service';
import { Mortgage } from './models/mortgage';
import { FannieMaeRequestDto } from 'src/scoring/dto/fannie-mae-request.dto';
import { FannieMaeStatus } from 'src/scoring/dto/fannie-mae-response.dto';
import { MissionScore } from './models/mission-score';
import { QueueService } from 'src/queue/queue.service';
import { MortgageType } from './enums/mortgage-type.enum';
import { MorgageEvent } from './enums/mortgage-event.enum';

@Injectable()
export class MortgageService implements OnModuleInit {
  private readonly logger = new Logger(MortgageService.name);

  private readonly mortgages: Map<string, Mortgage> = new Map();

  private readonly mortgageUpdatedQueueName = 'mortgage-updates';

  constructor(
    private readonly scoreService: ScoreService,
    private readonly queueService: QueueService,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      this.queueService
        .processQueue<MortgageUpdateEventDto>(
          this.mortgageUpdatedQueueName,
          async (message) => {
            switch (message.message.eventName) {
              case MorgageEvent.MORTGAGE_UPDATED:
                await this.onMortgageUpdated({
                  mortgage: message.message.mortgage,
                  mortgageId: message.message.mortgageId,
                  mortgageVersion: message.message.mortgageVersion,
                  eventName: message.message.eventName,
                });
                break;
              case MorgageEvent.MORTGAGE_CREATED:
                await this.onMortgageCreated(message.message.mortgage);
                break;
            }
          },
        )
        .catch((error) => {
          this.logger.error(
            `Failed to start queue processor for ${this.mortgageUpdatedQueueName}: ${error.message}`,
            error.stack,
          );
        });

      this.logger.log(
        `Started queue processors for ${this.mortgageUpdatedQueueName}`,
      );
    } catch (error) {
      this.logger.error(
        `Error initializing queue processors: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async getMortgage(mortgageId: string): Promise<Mortgage> {
    this.logger.log(`Retrieving mortgage from persistence: ${mortgageId}`);

    const mortgage = this.mortgages.get(mortgageId);
    if (!mortgage) {
      throw new NotFoundException(`Mortgage not found: ${mortgageId}`);
    }

    return { ...mortgage };
  }

  async updateScore(
    mortgageId: string,
    missionScore: MissionScore,
  ): Promise<void> {
    this.logger.log(`Updating score for mortgage: ${mortgageId}`);

    const currentMortgage = await this.getMortgage(mortgageId);

    const updatedMortgage = {
      ...currentMortgage,
      missionScore,
    };

    this.mortgages.set(mortgageId, updatedMortgage);
  }

  async updateOrCreateMortgage({
    mortgageId,
    expectedMortgageVersion,
    updates,
  }: {
    mortgageId: string;
    expectedMortgageVersion: number;
    updates: Partial<Mortgage>;
  }): Promise<Mortgage> {
    this.logger.log(
      `Updating or Creating mortgage: ${mortgageId} to version ${expectedMortgageVersion}`,
    );

    let currentMortgage = this.mortgages.get(mortgageId);

    if (!currentMortgage) {
      this.logger.log(
        `Mortgage not found: ${mortgageId}, creating new mortgage`,
      );

      // Validate that new mortgages start at version 1
      if (expectedMortgageVersion !== 1) {
        throw new BadRequestException(
          `New mortgage must start at version 1, but received version ${expectedMortgageVersion}`,
        );
      }

      currentMortgage = {
        mortgageId,
        mortgageVersion: expectedMortgageVersion,
      };
    } else {
      // check if the version is the expected version
      if (currentMortgage.mortgageVersion !== expectedMortgageVersion - 1) {
        throw new BadRequestException(
          `Version mismatch: Expected version ${expectedMortgageVersion}, but current version is ${currentMortgage.mortgageVersion}`,
        );
      }
    }

    const updatedMortgage: Mortgage = {
      ...currentMortgage,
      ...updates,
      mortgageId,
      mortgageVersion: expectedMortgageVersion,
    };

    this.mortgages.set(mortgageId, updatedMortgage);

    return { ...updatedMortgage };
  }

  async onMortgageCreated(mortgage: Partial<Mortgage>): Promise<void> {
    this.logger.log(`Mortgage created event received: ${mortgage.mortgageId}`);

    if (!mortgage.mortgageId) {
      throw new BadRequestException('Mortgage ID is required for creation');
    }

    await this.updateOrCreateMortgage({
      mortgageId: mortgage.mortgageId,
      expectedMortgageVersion: 1,
      updates: mortgage,
    });

    await this.processMortgageScore(mortgage.mortgageId, mortgage);
  }

  async onMortgageUpdated({
    mortgageId,
    mortgageVersion,
    mortgage,
  }: MortgageUpdateEventDto): Promise<void> {
    this.logger.log(
      `Mortgage updated event received: ${mortgageId} - version ${mortgageVersion}`,
    );

    if (!mortgageId || !mortgageVersion) {
      throw new BadRequestException('Invalid mortgage update event');
    }

    await this.updateOrCreateMortgage({
      mortgageId,
      expectedMortgageVersion: mortgageVersion,
      updates: mortgage,
    });

    await this.processMortgageScore(mortgageId, mortgage);
  }

  private async processMortgageScore(
    mortgageId: string,
    mortgage: Partial<Mortgage>,
  ): Promise<void> {
    try {
      if (
        !mortgage.addressLineText ||
        !mortgage.addressPostalCode ||
        !mortgage.addressCityName ||
        !mortgage.addressStateCode ||
        !mortgage.loanProgramIdentifier ||
        !mortgage.mortgageType ||
        !mortgage.monthlyIncomeAmount
      ) {
        this.logger.warn(
          `Mortgage ${mortgageId} is missing required fields for mission score calculation`,
        );
        return;
      }

      if (
        !Object.values(MortgageType).includes(
          mortgage.mortgageType as MortgageType,
        )
      ) {
        this.logger.error(
          `Invalid mortgage type for mortgage ${mortgageId}: ${mortgage.mortgageType}`,
        );
        return;
      }

      const fannieMaeRequest: FannieMaeRequestDto = {
        referenceIdentifier: mortgageId,
        propertyAddress: {
          addressLineText: mortgage.addressLineText,
          postalCode: mortgage.addressPostalCode,
          cityName: mortgage.addressCityName,
          stateCode: mortgage.addressStateCode,
        },
        loanProgramIdentifier: mortgage.loanProgramIdentifier,
        mortgageType: mortgage.mortgageType as MortgageType,
        totalMonthlyIncomeAmount: mortgage.monthlyIncomeAmount,
      };

      const fannieMaeResponse =
        await this.scoreService.getScore(fannieMaeRequest);

      if (
        fannieMaeResponse.status === FannieMaeStatus.SUCCESS &&
        fannieMaeResponse.missionScore
      ) {
        await this.updateScore(mortgageId, {
          score: fannieMaeResponse.missionScore,
          status: fannieMaeResponse.status,
          referenceIdentifier: fannieMaeResponse.referenceIdentifier,
          retrievedAt: new Date().toISOString(),
        });

        this.logger.log(
          `Mission score retrieved and stored for mortgage ${mortgageId}: ${fannieMaeResponse.missionScore}`,
        );
      } else {
        this.logger.error(
          `Failed to get mission score for mortgage ${mortgageId}: ${fannieMaeResponse.error || 'Unknown error'}`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Error processing mortgage score for ${mortgageId}: ${error.message}`,
        error.stack,
      );
    }
  }
}

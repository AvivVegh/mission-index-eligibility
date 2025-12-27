import { IsEnum, IsObject, IsOptional } from 'class-validator';

import { IsNumber, IsString } from 'class-validator';
import { MorgageEvent } from '../enums/mortgage-event.enum';
import { Mortgage } from '../models/mortgage';

export class MortgageUpdateEventDto {
  @IsString()
  @IsOptional()
  mortgageId?: string;

  @IsNumber()
  @IsOptional()
  mortgageVersion?: number;

  @IsEnum(MorgageEvent)
  eventName: MorgageEvent;

  @IsObject()
  mortgage: Partial<Mortgage>;
}

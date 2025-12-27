import { IsEnum, IsObject, IsString } from 'class-validator';
import { MortgageType } from '../../mortgage/enums/mortgage-type.enum';

export class PropertyAddressDto {
  @IsString()
  addressLineText: string;

  @IsString()
  postalCode: string;

  @IsString()
  cityName: string;

  @IsString()
  stateCode: string;
}

export class FannieMaeRequestDto {
  @IsString()
  referenceIdentifier: string;

  @IsObject()
  propertyAddress: PropertyAddressDto;

  @IsString()
  loanProgramIdentifier: string;

  @IsEnum(MortgageType)
  mortgageType: MortgageType;

  @IsString()
  totalMonthlyIncomeAmount: string;
}

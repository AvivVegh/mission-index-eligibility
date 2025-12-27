import { IsEnum, IsObject, IsString } from 'class-validator';
import { MortgageType } from 'src/mortgage/enums/mortgage-type.enum';

export class PropertyAddress {
  @IsString()
  addressLineText: string;
  @IsString()
  postalCode: string;
  @IsString()
  cityName: string;
  @IsString()
  stateCode: string;
}

export class GetScoreRequestDto {
  @IsString()
  referenceIdentifier: string;
  @IsObject()
  propertyAddress: PropertyAddress;
  @IsString()
  loanProgramIdentifier: string;
  @IsString()
  totalMonthlyIncomeAmount: string;
  @IsString()
  totalYearlyIncomeAmount: string;
  @IsEnum(MortgageType)
  mortgageType: MortgageType;
}

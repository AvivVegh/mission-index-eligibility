import { MissionScore } from './mission-score';

export interface Mortgage {
  mortgageId: string;
  mortgageVersion: number;
  addressLineText?: string | null;
  addressPostalCode?: string | null;
  addressCityName?: string | null;
  addressStateCode?: string | null;
  loanProgramIdentifier?: string | null;
  mortgageType?: string | null;
  monthlyIncomeAmount?: string | null;
  yearlyIncomeAmount?: string | null;
  missionScore?: MissionScore;
}

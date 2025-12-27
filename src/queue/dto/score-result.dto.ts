export enum Status {
  SUCCESS = '200',
  ERROR = '400',
  INTERNAL_ERROR = '500',
}

export enum MissionScore {
  LOW = '0',
  MEDIUM = '1',
  HIGH = '2',
  VERY_HIGH = '3',
}

export class ScoreResultDto {
  referenceIdentifier: string;
  status: Status;
  missionScore?: MissionScore;
  error?: string;
}

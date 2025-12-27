export enum FannieMaeStatus {
  SUCCESS = '200',
  BAD_REQUEST = '400',
  INTERNAL_ERROR = '500',
}

export enum MissionScore {
  ZERO = '0',
  ONE = '1',
  TWO = '2',
  THREE = '3',
}

export class FannieMaeResponseDto {
  referenceIdentifier: string;
  status: FannieMaeStatus;
  missionScore?: MissionScore;
  error?: string;
}

import { CreditOption, type CreditOptionInit } from '../../entities/credit-option.js';
import { parseEntities, parseEntity, toEntities, toEntity } from '../../entities/entity.js';
import { StatusEntity } from '../../entities/status-entity.js';
import { Status, type StatusInit } from '../../entities/status.js';
import { asArray, asBoolean, asOptionalString } from '../../utils/cast.js';
import { compact, type JsonObject } from '../../utils/object.js';
import { DispersionInformation, type DispersionInformationInit } from '../gateway/dispersion-information.js';

const REQUIREMENTS = [
  'displayInterest',
  'requireOtp',
  'requireCvv2',
  'requirePockets',
  'requireAvs',
  'accountVerification',
  'requirePin',
  'requireRedirection',
] as const;

export type Requirement = (typeof REQUIREMENTS)[number];

export interface Pocket {
  code: string;
  description: string;
}

export interface InstrumentInformationInit {
  status?: Status | StatusInit;
  provider?: string;
  serviceCode?: string;
  cardType?: string;
  cardTypes?: string[];
  threeDS?: string;
  credits?: (CreditOption | CreditOptionInit)[];
  pockets?: Pocket[];
  bankList?: Pocket[];
  zipCodeFormat?: string;
  requirements?: Partial<Record<Requirement, boolean>>;
  /**
   * Credits of each agreement, Gateway only.
   */
  dispersions?: (DispersionInformation | DispersionInformationInit)[];
}

/**
 * Card type, requirements and credits available for an instrument.
 */
export class InstrumentInformation extends StatusEntity {
  readonly provider: string | undefined;
  readonly serviceCode: string | undefined;
  readonly cardType: string | undefined;
  readonly cardTypes: string[];
  readonly threeDS: string | undefined;
  readonly credits: CreditOption[];
  readonly pockets: Pocket[];
  readonly bankList: Pocket[];
  readonly zipCodeFormat: string | undefined;
  readonly requirements: Partial<Record<Requirement, boolean>>;
  readonly dispersions: DispersionInformation[];

  constructor(init: InstrumentInformationInit = {}) {
    super(toEntity(init.status, Status));
    this.provider = init.provider;
    this.serviceCode = init.serviceCode;
    this.cardType = init.cardType;
    this.cardTypes = init.cardTypes ?? [];
    this.threeDS = init.threeDS;
    this.credits = toEntities(init.credits, CreditOption);
    this.pockets = init.pockets ?? [];
    this.bankList = init.bankList ?? [];
    this.zipCodeFormat = init.zipCodeFormat;
    this.requirements = init.requirements ?? {};
    this.dispersions = toEntities(init.dispersions, DispersionInformation);
  }

  /**
   * The requirements are read as documented ("requireOtp") or as the service spells them ("requiereOtp").
   */
  static fromJSON(data: JsonObject): InstrumentInformation {
    const requirements: Partial<Record<Requirement, boolean>> = {};
    for (const requirement of REQUIREMENTS) {
      const value = data[requirement] ?? data[requirement.replace('require', 'requiere')];
      if (value !== undefined && value !== null) {
        requirements[requirement] = asBoolean(value);
      }
    }

    return new InstrumentInformation({
      status: parseEntity(data.status, Status),
      provider: asOptionalString(data.provider),
      serviceCode: asOptionalString(data.serviceCode),
      cardType: asOptionalString(data.cardType),
      cardTypes: asArray<string>(data.cardTypes),
      threeDS: asOptionalString(data.threeDS),
      credits: parseEntities(data.credits, CreditOption),
      pockets: asArray<Pocket>(data.pockets),
      bankList: asArray<Pocket>(data.bankList),
      zipCodeFormat: asOptionalString(data.zipCodeFormat),
      requirements,
      dispersions: parseEntities(data.dispersions, DispersionInformation),
    });
  }

  get displayInterest(): boolean {
    return this.requirements.displayInterest ?? false;
  }

  get requireOtp(): boolean {
    return this.requirements.requireOtp ?? false;
  }

  get requireCvv2(): boolean {
    return this.requirements.requireCvv2 ?? false;
  }

  get requirePockets(): boolean {
    return this.requirements.requirePockets ?? false;
  }

  get requireAvs(): boolean {
    return this.requirements.requireAvs ?? false;
  }

  get accountVerification(): boolean {
    return this.requirements.accountVerification ?? false;
  }

  get requirePin(): boolean {
    return this.requirements.requirePin ?? false;
  }

  get requireRedirection(): boolean {
    return this.requirements.requireRedirection ?? false;
  }

  toJSON(): JsonObject {
    return compact({
      status: this.status.toJSON(),
      provider: this.provider,
      serviceCode: this.serviceCode,
      cardType: this.cardType,
      cardTypes: this.cardTypes,
      threeDS: this.threeDS,
      credits: this.credits.map((credit) => credit.toJSON()),
      pockets: this.pockets,
      bankList: this.bankList,
      zipCodeFormat: this.zipCodeFormat,
      ...this.requirements,
      dispersions: this.dispersions.map((dispersion) => dispersion.toJSON()),
    });
  }
}

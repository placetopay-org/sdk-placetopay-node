import { CreditOption, type CreditOptionInit } from '../../entities/credit-option.js';
import { Entity, parseEntities, toEntities } from '../../entities/entity.js';
import { asInteger, asOptionalString } from '../../utils/cast.js';
import { compact, type JsonObject } from '../../utils/object.js';

export interface DispersionInformationInit {
  agreementType?: string;
  /**
   * Undefined for the principal merchant (the site of the login).
   */
  agreement?: number;
  reference?: string;
  credits?: (CreditOption | CreditOptionInit)[];
}

/**
 * Credits available for one agreement of a dispersion, returned by gateway/information when the request
 * has dispersions.
 */
export class DispersionInformation extends Entity {
  readonly agreementType: string | undefined;
  readonly agreement: number | undefined;
  readonly reference: string | undefined;
  readonly credits: CreditOption[];

  constructor(init: DispersionInformationInit = {}) {
    super();
    this.agreementType = init.agreementType;
    this.agreement = init.agreement;
    this.reference = init.reference;
    this.credits = toEntities(init.credits, CreditOption);
  }

  static fromJSON(data: JsonObject): DispersionInformation {
    return new DispersionInformation({
      agreementType: asOptionalString(data.agreementType),
      agreement: asInteger(data.agreement),
      reference: asOptionalString(data.reference),
      credits: parseEntities(data.credits, CreditOption),
    });
  }

  toJSON(): JsonObject {
    return compact({
      agreementType: this.agreementType,
      agreement: this.agreement,
      reference: this.reference,
      credits: this.credits.map((credit) => credit.toJSON()),
    });
  }
}

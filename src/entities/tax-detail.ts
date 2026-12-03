import { asNumber, asOptionalNumber, asString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Entity } from './entity.js';

export interface TaxDetailInit {
  /**
   * valueAddedTax, exciseDuty, ice, airportTax, stateTax...
   */
  kind?: string;
  amount?: number;
  base?: number;
}

export class TaxDetail extends Entity {
  readonly kind: string;
  readonly amount: number;
  readonly base: number | undefined;

  constructor(init: TaxDetailInit = {}) {
    super();
    this.kind = init.kind ?? '';
    this.amount = init.amount ?? 0;
    this.base = init.base;
  }

  static fromJSON(data: JsonObject): TaxDetail {
    return new TaxDetail({
      kind: asString(data.kind),
      amount: asNumber(data.amount),
      base: asOptionalNumber(data.base),
    });
  }

  toJSON(): JsonObject {
    return compact({ kind: this.kind, amount: this.amount, base: this.base });
  }
}

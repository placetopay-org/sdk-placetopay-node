import { asNumber, asOptionalNumber, asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Entity } from './entity.js';

export interface DiscountInit {
  code?: string;
  type?: string;
  amount?: number;
  base?: number;
  percent?: number;
}

/**
 * Discount applied to a transaction, e.g. by a payment modifier.
 */
export class Discount extends Entity {
  readonly code: string | undefined;
  readonly type: string | undefined;
  readonly amount: number;
  readonly base: number;
  readonly percent: number | undefined;

  constructor(init: DiscountInit = {}) {
    super();
    this.code = init.code;
    this.type = init.type;
    this.amount = init.amount ?? 0;
    this.base = init.base ?? 0;
    this.percent = init.percent;
  }

  static fromJSON(data: JsonObject): Discount {
    return new Discount({
      code: asOptionalString(data.code),
      type: asOptionalString(data.type),
      amount: asNumber(data.amount),
      base: asNumber(data.base),
      percent: asOptionalNumber(data.percent),
    });
  }

  toJSON(): JsonObject {
    return compact({ code: this.code, type: this.type, amount: this.amount, base: this.base, percent: this.percent });
  }
}

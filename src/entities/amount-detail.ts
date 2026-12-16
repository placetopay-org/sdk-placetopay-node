import { asNumber, asString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Entity } from './entity.js';

export interface AmountDetailInit {
  /**
   * discount, additional, vatDevolutionBase, shipping, handlingFee, insurance, giftWrap, subtotal, fee, tip,
   * airline or interest.
   * @see https://docs.placetopay.dev/checkout/tax-details#amount-details
   */
  kind?: string;
  amount?: number;
}

export class AmountDetail extends Entity {
  readonly kind: string;
  readonly amount: number;

  constructor(init: AmountDetailInit = {}) {
    super();
    this.kind = init.kind ?? '';
    this.amount = init.amount ?? 0;
  }

  static fromJSON(data: JsonObject): AmountDetail {
    return new AmountDetail({ kind: asString(data.kind), amount: asNumber(data.amount) });
  }

  toJSON(): JsonObject {
    return compact({ kind: this.kind, amount: this.amount });
  }
}

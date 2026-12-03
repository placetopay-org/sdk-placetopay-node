import { asNumber } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { AmountBase, type AmountBaseInit } from './amount-base.js';
import { Entity, parseEntity, toEntity } from './entity.js';

export interface AmountConversionInit {
  from?: AmountBase | AmountBaseInit;
  to?: AmountBase | AmountBaseInit;
  factor?: number;
}

/**
 * Amount requested (from) and the one charged (to) when they are in different currencies.
 */
export class AmountConversion extends Entity {
  from: AmountBase | undefined;
  to: AmountBase | undefined;
  factor: number;

  constructor(init: AmountConversionInit = {}) {
    super();
    this.from = toEntity(init.from, AmountBase);
    this.to = toEntity(init.to, AmountBase);
    this.factor = init.factor ?? 1;
  }

  static fromJSON(data: JsonObject): AmountConversion {
    return new AmountConversion({
      from: parseEntity(data.from, AmountBase),
      to: parseEntity(data.to, AmountBase),
      factor: asNumber(data.factor, 1),
    });
  }

  /**
   * Conversion of an amount to the same currency (factor 1).
   */
  static same(base: AmountBase | AmountBaseInit): AmountConversion {
    return new AmountConversion({ from: base, to: base, factor: 1 });
  }

  toJSON(): JsonObject {
    return compact({ from: this.from?.toJSON(), to: this.to?.toJSON(), factor: this.factor });
  }
}

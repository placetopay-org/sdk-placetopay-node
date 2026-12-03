import { asNumber, asString } from '../utils/cast.js';
import type { JsonObject } from '../utils/object.js';
import { Entity } from './entity.js';

export interface AmountBaseInit {
  currency?: string;
  total?: number;
}

export class AmountBase extends Entity {
  currency: string;
  total: number;

  constructor(init: AmountBaseInit = {}) {
    super();
    this.currency = init.currency ?? 'COP';
    this.total = init.total ?? 0;
  }

  static fromJSON(data: JsonObject): AmountBase {
    return new AmountBase({ currency: asString(data.currency, 'COP'), total: asNumber(data.total) });
  }

  toJSON(): JsonObject {
    return { currency: this.currency, total: this.total };
  }
}

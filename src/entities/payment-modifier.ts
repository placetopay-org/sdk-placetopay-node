import { asObject, asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Entity } from './entity.js';

export interface PaymentModifierInit {
  type?: string;
  code?: string;
  additional?: JsonObject;
}

/**
 * Modifies the payment, e.g. the discounts of the federal government in Uruguay.
 */
export class PaymentModifier extends Entity {
  static readonly TYPE_FEDERAL_GOVERNMENT = 'FEDERAL_GOVERNMENT';

  type: string | undefined;
  code: string | undefined;
  additional: JsonObject;

  constructor(init: PaymentModifierInit = {}) {
    super();
    this.type = init.type;
    this.code = init.code;
    this.additional = init.additional ?? {};
  }

  static fromJSON(data: JsonObject): PaymentModifier {
    return new PaymentModifier({
      type: asOptionalString(data.type),
      code: asOptionalString(data.code),
      additional: asObject(data.additional),
    });
  }

  /**
   * Adds the values given to the additional data, replacing the existing keys.
   */
  mergeAdditional(data: JsonObject): this {
    this.additional = { ...this.additional, ...data };
    return this;
  }

  toJSON(): JsonObject {
    return compact({ type: this.type, code: this.code, additional: this.additional });
  }
}

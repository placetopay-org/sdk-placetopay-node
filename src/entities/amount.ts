import { asNumber, asString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { AmountBase, type AmountBaseInit } from './amount-base.js';
import { AmountDetail, type AmountDetailInit } from './amount-detail.js';
import { parseEntities, toEntities } from './entity.js';
import { TaxDetail, type TaxDetailInit } from './tax-detail.js';

export interface AmountInit extends AmountBaseInit {
  taxes?: (TaxDetail | TaxDetailInit)[];
  details?: (AmountDetail | AmountDetailInit)[];
}

/**
 * Amount of a payment, with the taxes and details (shipping, tip...) included in its total.
 */
export class Amount extends AmountBase {
  taxes: TaxDetail[];
  details: AmountDetail[];

  constructor(init: AmountInit = {}) {
    super(init);
    this.taxes = toEntities(init.taxes, TaxDetail);
    this.details = toEntities(init.details, AmountDetail);
  }

  static override fromJSON(data: JsonObject): Amount {
    const amount = new Amount({ currency: asString(data.currency, 'COP'), total: asNumber(data.total) });
    amount.taxes = parseEntities(data.taxes, TaxDetail);
    amount.details = parseEntities(data.details, AmountDetail);

    return amount;
  }

  /**
   * Amount of a detail by its kind (shipping, tip, subtotal...), undefined when it was not provided.
   */
  detail(kind: string): number | undefined {
    return this.details.find((detail) => detail.kind === kind)?.amount;
  }

  override toJSON(): JsonObject {
    return compact({
      taxes: this.taxes.map((tax) => tax.toJSON()),
      details: this.details.map((detail) => detail.toJSON()),
      ...super.toJSON(),
    });
  }
}

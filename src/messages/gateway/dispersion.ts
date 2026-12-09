import { Credit, type CreditInit } from '../../entities/credit.js';
import { Entity, parseEntity, toEntity } from '../../entities/entity.js';
import { Payment, type PaymentInit } from '../../entities/payment.js';
import { PlacetoPayError } from '../../errors/placetopay-error.js';
import { asObject, asOptionalString } from '../../utils/cast.js';
import { compact, isPlainObject, type JsonObject } from '../../utils/object.js';

export interface DispersionInit {
  payment: Payment | PaymentInit;
  /**
   * Credit of this agreement, without it the one of the parent instrument applies.
   */
  credit?: Credit | CreditInit;
  /**
   * interestQueryCode of the interests() of this agreement, to charge the installments calculated.
   */
  metadata?: JsonObject;
}

/**
 * Child of a Gateway dispersion (field dispersions): the payment of one agreement and, optionally, the credit
 * dedicated to it. To charge the installments calculated by interests() send its interestQueryCode on the
 * metadata, with the same reference, amount and credit: the Gateway signs the code with them.
 */
export class Dispersion extends Entity {
  readonly payment: Payment;
  readonly credit: Credit | undefined;
  readonly metadata: JsonObject;

  /**
   * @throws PlacetoPayError without the agreementType, reference or amount of the payment
   */
  constructor(init: DispersionInit) {
    super();
    this.payment = toEntity(init.payment, Payment) ?? new Payment();
    this.credit = toEntity(init.credit, Credit);
    this.metadata = init.metadata ?? {};

    if (!this.payment.agreementType || !this.payment.reference || !this.payment.amount) {
      throw new PlacetoPayError(
        'Each dispersion requires the agreementType, the reference and the amount of its payment',
      );
    }
  }

  /**
   * The credit can come as instrument.credit (as it is sent) or as credit.
   */
  static fromJSON(data: JsonObject): Dispersion {
    const instrument = isPlainObject(data.instrument) ? data.instrument : {};

    return new Dispersion({
      payment: parseEntity(data.payment, Payment) ?? new Payment(),
      credit: parseEntity(instrument.credit ?? data.credit, Credit),
      metadata: asObject(data.metadata),
    });
  }

  get interestQueryCode(): string | undefined {
    return asOptionalString(this.metadata.interestQueryCode);
  }

  /**
   * Undefined for the principal merchant (the site of the login).
   */
  get agreement(): number | undefined {
    return this.payment.agreement;
  }

  get agreementType(): string | undefined {
    return this.payment.agreementType;
  }

  toJSON(): JsonObject {
    return compact({
      payment: this.payment.toJSON(),
      instrument: this.credit ? { credit: this.credit.toJSON() } : undefined,
      metadata: this.metadata,
    });
  }
}

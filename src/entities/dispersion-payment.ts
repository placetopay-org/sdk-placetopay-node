import { compact, isPlainObject, type JsonObject } from '../utils/object.js';
import { Payment, type PaymentInit } from './payment.js';

export interface DispersionPaymentInit extends PaymentInit {
  /**
   * Split of the payment among several agreements.
   */
  dispersion?: (Payment | PaymentInit)[];
}

/**
 * Payment that can be split among several agreements. Each dispersion takes the reference and description
 * of the parent payment.
 */
export class DispersionPayment extends Payment {
  dispersion: Payment[] = [];

  constructor(init: DispersionPaymentInit = {}) {
    super(init);
    (init.dispersion ?? []).forEach((payment) => this.addDispersion(payment));
  }

  static override fromJSON(data: JsonObject): DispersionPayment {
    const payment = Payment.parse(new DispersionPayment(), data);

    for (const item of Array.isArray(data.dispersion) ? data.dispersion : []) {
      if (isPlainObject(item)) {
        payment.addDispersion(Payment.fromJSON(item));
      }
    }

    return payment;
  }

  addDispersion(payment: Payment | PaymentInit): this {
    const entity = payment instanceof Payment ? payment : new Payment(payment);
    entity.reference = this.reference;
    entity.description = this.description;
    this.dispersion.push(entity);

    return this;
  }

  override toJSON(): JsonObject {
    return compact({
      ...super.toJSON(),
      dispersion: this.dispersion.map((payment) => payment.toJSON()),
    });
  }
}

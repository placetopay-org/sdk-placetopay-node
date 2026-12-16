import { DispersionPayment, type DispersionPaymentInit } from '../../entities/dispersion-payment.js';
import { Entity, parseEntity, toEntities, toEntity } from '../../entities/entity.js';
import { Instrument, type InstrumentInit } from '../../entities/instrument.js';
import { Person, type PersonInit } from '../../entities/person.js';
import { PlacetoPayError } from '../../errors/placetopay-error.js';
import { asArray, asObject, asOptionalString } from '../../utils/cast.js';
import { compact, isPlainObject, type JsonObject } from '../../utils/object.js';
import { Dispersion, type DispersionInit } from './dispersion.js';
import { hasCardOrToken } from './information-request.js';

export const ACTION_CHECKIN = 'checkin';

export interface ProcessRequestInit {
  payer: Person | PersonInit;
  instrument: Instrument | InstrumentInit;
  payment: DispersionPayment | DispersionPaymentInit;
  buyer?: Person | PersonInit;
  /**
   * checkin to only hold the funds, capture them later with checkout().
   */
  action?: typeof ACTION_CHECKIN;
  locale?: string;
  additional?: JsonObject;
  /**
   * interestQueryCode of interests() to charge the installments calculated, requiresConfirmation...
   */
  metadata?: JsonObject;
  idempotenceKey?: string;
  notificationURL?: string;
  ipAddress?: string;
  userAgent?: string;
  /**
   * Split of the payment among agreements, each one with its own credit. Use this or payment.dispersion.
   */
  dispersions?: (Dispersion | DispersionInit)[];
}

/**
 * Charges a card or a token directly on the Gateway (POST gateway/process), without redirecting the user.
 */
export class ProcessRequest extends Entity {
  readonly payer: Person;
  readonly instrument: Instrument;
  readonly payment: DispersionPayment;
  readonly buyer: Person | undefined;
  readonly action: typeof ACTION_CHECKIN | undefined;
  readonly locale: string | undefined;
  readonly additional: JsonObject;
  readonly metadata: JsonObject;
  readonly idempotenceKey: string | undefined;
  readonly notificationURL: string | undefined;
  readonly ipAddress: string | undefined;
  readonly userAgent: string | undefined;
  readonly dispersions: Dispersion[];

  /**
   * @throws PlacetoPayError without payer, payment, card or token, with an action other than checkin, or with
   * the dispersion on both fields
   */
  constructor(init: ProcessRequestInit) {
    super();
    const payer = toEntity(init.payer, Person);
    const payment = toEntity(init.payment, DispersionPayment);

    if (!payer) {
      throw new PlacetoPayError('The payer is required to process');
    }

    if (!payment) {
      throw new PlacetoPayError('The payment is required to process');
    }

    this.payer = payer;
    this.payment = payment;
    this.instrument = toEntity(init.instrument, Instrument) ?? new Instrument();
    this.buyer = toEntity(init.buyer, Person);
    this.action = init.action;
    this.locale = init.locale;
    this.additional = init.additional ?? {};
    this.metadata = init.metadata ?? {};
    this.idempotenceKey = init.idempotenceKey;
    this.notificationURL = init.notificationURL;
    this.ipAddress = init.ipAddress;
    this.userAgent = init.userAgent;
    this.dispersions = toEntities(init.dispersions, Dispersion);

    if (this.dispersions.length > 0 && this.payment.dispersion.length > 0) {
      throw new PlacetoPayError('Send the dispersion on dispersions or on payment.dispersion, not on both');
    }

    if (!hasCardOrToken(this.instrument)) {
      throw new PlacetoPayError('The instrument card number or token is required');
    }

    if (this.action && (this.action as string) !== ACTION_CHECKIN) {
      throw new PlacetoPayError(`The only action allowed to process is ${ACTION_CHECKIN}`);
    }
  }

  static fromJSON(data: JsonObject): ProcessRequest {
    const payer = parseEntity(data.payer, Person);
    const payment = parseEntity(data.payment, DispersionPayment);

    if (!payer) {
      throw new PlacetoPayError('The payer is required to process');
    }

    if (!payment) {
      throw new PlacetoPayError('The payment is required to process');
    }

    return new ProcessRequest({
      payer,
      payment,
      instrument: parseEntity(data.instrument, Instrument) ?? new Instrument(),
      buyer: parseEntity(data.buyer, Person),
      action: asOptionalString(data.action) as typeof ACTION_CHECKIN | undefined,
      locale: asOptionalString(data.locale),
      additional: asObject(data.additional),
      metadata: asObject(data.metadata),
      idempotenceKey: asOptionalString(data.idempotenceKey),
      notificationURL: asOptionalString(data.notificationURL),
      ipAddress: asOptionalString(data.ipAddress),
      userAgent: asOptionalString(data.userAgent),
      dispersions: asArray(data.dispersions)
        .filter(isPlainObject)
        .map((dispersion) => Dispersion.fromJSON(dispersion)),
    });
  }

  get isCheckin(): boolean {
    return this.action === ACTION_CHECKIN;
  }

  toJSON(): JsonObject {
    return compact({
      action: this.action,
      locale: this.locale,
      payer: this.payer.toJSON(),
      buyer: this.buyer?.toJSON(),
      instrument: this.instrument.toJSON(),
      payment: this.payment.toJSON(),
      additional: this.additional,
      metadata: this.metadata,
      idempotenceKey: this.idempotenceKey,
      notificationURL: this.notificationURL,
      ipAddress: this.ipAddress,
      userAgent: this.userAgent,
      dispersions: this.dispersions.map((dispersion) => dispersion.toJSON()),
    });
  }
}

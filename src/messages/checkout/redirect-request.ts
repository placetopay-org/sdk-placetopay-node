import { DispersionPayment, type DispersionPaymentInit } from '../../entities/dispersion-payment.js';
import { Entity, parseEntity, toEntity } from '../../entities/entity.js';
import {
  NameValuePair,
  parseNameValuePairs,
  toKeyValue,
  toNameValuePairs,
  type NameValuePairInit,
  type NameValuePairList,
} from '../../entities/name-value-pair.js';
import { Person, type PersonInit } from '../../entities/person.js';
import { Subscription, type SubscriptionInit } from '../../entities/subscription.js';
import { asBoolean, asObject, asOptionalString, asString } from '../../utils/cast.js';
import { isoDate } from '../../utils/date.js';
import { compact, type JsonObject } from '../../utils/object.js';

export interface RedirectRequestInit {
  returnUrl?: string;
  ipAddress?: string;
  userAgent?: string;
  payer?: Person | PersonInit;
  buyer?: Person | PersonInit;
  payment?: DispersionPayment | DispersionPaymentInit;
  subscription?: Subscription | SubscriptionInit;
  /**
   * es_CO by default.
   */
  locale?: string;
  paymentMethod?: string;
  cancelUrl?: string;
  /**
   * One day from now by default.
   */
  expiration?: string;
  captureAddress?: boolean;
  skipResult?: boolean;
  noBuyerFill?: boolean;
  fields?: NameValuePairList;
  metadata?: JsonObject;
  /**
   * checkin to create a preauthorization session.
   */
  type?: string;
}

/**
 * Session to pay (payment), to store a card or account (subscription) or to hold the funds (type checkin).
 */
export class RedirectRequest extends Entity {
  returnUrl: string | undefined;
  ipAddress: string | undefined;
  userAgent: string | undefined;
  payer: Person | undefined;
  buyer: Person | undefined;
  payment: DispersionPayment | undefined;
  subscription: Subscription | undefined;
  locale: string;
  paymentMethod: string | undefined;
  cancelUrl: string | undefined;
  expiration: string;
  captureAddress: boolean;
  skipResult: boolean;
  noBuyerFill: boolean;
  fields: NameValuePair[];
  metadata: JsonObject;
  type: string | undefined;

  constructor(init: RedirectRequestInit = {}) {
    super();
    this.returnUrl = init.returnUrl;
    this.ipAddress = init.ipAddress;
    this.userAgent = init.userAgent;
    this.payer = toEntity(init.payer, Person);
    this.buyer = toEntity(init.buyer, Person);
    this.payment = toEntity(init.payment, DispersionPayment);
    this.subscription = toEntity(init.subscription, Subscription);
    this.locale = init.locale ?? 'es_CO';
    this.paymentMethod = init.paymentMethod;
    this.cancelUrl = init.cancelUrl;
    this.expiration = init.expiration ?? isoDate(new Date(Date.now() + 24 * 60 * 60 * 1000));
    this.captureAddress = init.captureAddress ?? false;
    this.skipResult = init.skipResult ?? false;
    this.noBuyerFill = init.noBuyerFill ?? false;
    this.fields = toNameValuePairs(init.fields);
    this.metadata = init.metadata ?? {};
    this.type = init.type;
  }

  static fromJSON(data: JsonObject): RedirectRequest {
    return new RedirectRequest(RedirectRequest.initFromJSON(data));
  }

  /**
   * The constructor options from the data of a service, shared with CollectRequest.
   */
  protected static initFromJSON(data: JsonObject): RedirectRequestInit {
    return {
      returnUrl: asOptionalString(data.returnUrl),
      ipAddress: asOptionalString(data.ipAddress),
      userAgent: asOptionalString(data.userAgent),
      payer: parseEntity(data.payer, Person),
      buyer: parseEntity(data.buyer, Person),
      payment: parseEntity(data.payment, DispersionPayment),
      subscription: parseEntity(data.subscription, Subscription),
      locale: asString(data.locale, 'es_CO'),
      paymentMethod: asOptionalString(data.paymentMethod),
      cancelUrl: asOptionalString(data.cancelUrl),
      expiration: asOptionalString(data.expiration),
      captureAddress: asBoolean(data.captureAddress),
      skipResult: asBoolean(data.skipResult),
      noBuyerFill: asBoolean(data.noBuyerFill),
      fields: parseNameValuePairs(data.fields),
      metadata: asObject(data.metadata),
      type: asOptionalString(data.type),
    };
  }

  /**
   * Language of the locale, e.g. ES for es_CO.
   */
  get language(): string {
    return this.locale.slice(0, 2).toUpperCase();
  }

  /**
   * The reference of the payment, or of the subscription.
   */
  get reference(): string {
    return this.payment?.reference ?? this.subscription?.reference ?? '';
  }

  addField(field: NameValuePair | NameValuePairInit): this {
    this.fields.push(field instanceof NameValuePair ? field : new NameValuePair(field));
    return this;
  }

  /**
   * The fields as a { keyword: value } object.
   */
  fieldsToKeyValue(): JsonObject {
    return toKeyValue(this.fields);
  }

  toJSON(): JsonObject {
    return compact({
      locale: this.locale,
      payer: this.payer?.toJSON(),
      buyer: this.buyer?.toJSON(),
      payment: this.payment?.toJSON(),
      subscription: this.subscription?.toJSON(),
      fields: this.fields.map((field) => field.toJSON()),
      returnUrl: this.returnUrl,
      paymentMethod: this.paymentMethod,
      cancelUrl: this.cancelUrl,
      ipAddress: this.ipAddress,
      userAgent: this.userAgent,
      expiration: this.expiration,
      captureAddress: this.captureAddress,
      skipResult: this.skipResult,
      noBuyerFill: this.noBuyerFill,
      type: this.type,
      metadata: this.metadata,
    });
  }
}

import { asArray, asBoolean, asInteger, asOptionalString } from '../utils/cast.js';
import { compact, isPlainObject, type JsonObject } from '../utils/object.js';
import { Amount, type AmountInit } from './amount.js';
import { Discount, type DiscountInit } from './discount.js';
import { Entity, parseEntities, parseEntity, toEntities, toEntity } from './entity.js';
import { Item, type ItemInit } from './item.js';
import {
  NameValuePair,
  parseNameValuePairs,
  toKeyValue,
  toNameValuePairs,
  type NameValuePairInit,
  type NameValuePairList,
} from './name-value-pair.js';
import { PaymentModifier, type PaymentModifierInit } from './payment-modifier.js';
import { Person, type PersonInit } from './person.js';
import { Recurring, type RecurringInit } from './recurring.js';

export interface PaymentInit {
  reference?: string;
  description?: string;
  amount?: Amount | AmountInit;
  allowPartial?: boolean;
  shipping?: Person | PersonInit;
  items?: (Item | ItemInit)[];
  recurring?: Recurring | RecurringInit;
  discount?: Discount | DiscountInit;
  subscribe?: boolean;
  /**
   * Agreement of a dispersion item, undefined for the principal merchant.
   */
  agreement?: number;
  agreementType?: string;
  fields?: NameValuePairList;
  modifiers?: (PaymentModifier | PaymentModifierInit)[];
}

export class Payment extends Entity {
  reference: string | undefined;
  description: string | undefined;
  amount: Amount | undefined;
  allowPartial: boolean;
  shipping: Person | undefined;
  items: Item[];
  recurring: Recurring | undefined;
  discount: Discount | undefined;
  subscribe: boolean;
  agreement: number | undefined;
  agreementType: string | undefined;
  fields: NameValuePair[];
  modifiers: PaymentModifier[];

  constructor(init: PaymentInit = {}) {
    super();
    this.reference = init.reference;
    this.description = init.description;
    this.amount = toEntity(init.amount, Amount);
    this.allowPartial = init.allowPartial ?? false;
    this.shipping = toEntity(init.shipping, Person);
    this.items = toEntities(init.items, Item);
    this.recurring = toEntity(init.recurring, Recurring);
    this.discount = toEntity(init.discount, Discount);
    this.subscribe = init.subscribe ?? false;
    this.agreement = init.agreement;
    this.agreementType = init.agreementType;
    this.fields = toNameValuePairs(init.fields);
    this.modifiers = toEntities(init.modifiers, PaymentModifier);
  }

  static fromJSON(data: JsonObject): Payment {
    return Payment.parse(new Payment(), data);
  }

  /**
   * Fills a payment with the data of a service, shared with DispersionPayment.
   */
  protected static parse<T extends Payment>(payment: T, data: JsonObject): T {
    payment.reference = asOptionalString(data.reference);
    payment.description = asOptionalString(data.description);
    payment.amount = parseEntity(data.amount, Amount);
    payment.allowPartial = asBoolean(data.allowPartial);
    payment.shipping = parseEntity(data.shipping, Person);
    payment.items = parseEntities(isPlainObject(data.items) ? data.items.item : data.items, Item);
    payment.recurring = parseEntity(data.recurring, Recurring);
    payment.discount = parseEntity(data.discount, Discount);
    payment.subscribe = asBoolean(data.subscribe);
    payment.agreement = asInteger(data.agreement);
    payment.agreementType = asOptionalString(data.agreementType);
    payment.fields = parseNameValuePairs(data.fields);
    payment.modifiers = parseEntities(asArray(data.modifiers), PaymentModifier);

    return payment;
  }

  addField(field: NameValuePair | NameValuePairInit): this {
    this.fields.push(field instanceof NameValuePair ? field : new NameValuePair(field));
    return this;
  }

  addModifier(modifier: PaymentModifier | PaymentModifierInit): this {
    this.modifiers.push(modifier instanceof PaymentModifier ? modifier : new PaymentModifier(modifier));
    return this;
  }

  /**
   * The first modifier of the type given, and of the code when it is given.
   */
  modifier(type: string, code?: string): PaymentModifier | undefined {
    return this.modifiers.find((modifier) => modifier.type === type && (!code || code === modifier.code));
  }

  /**
   * The fields as a { keyword: value } object.
   */
  fieldsToKeyValue(): JsonObject {
    return toKeyValue(this.fields);
  }

  toJSON(): JsonObject {
    return compact({
      agreement: this.agreement,
      agreementType: this.agreementType,
      reference: this.reference,
      description: this.description,
      amount: this.amount?.toJSON(),
      shipping: this.shipping?.toJSON(),
      items: this.items.map((item) => item.toJSON()),
      recurring: this.recurring?.toJSON(),
      discount: this.discount?.toJSON(),
      fields: this.fields.map((field) => field.toJSON()),
      subscribe: this.subscribe || undefined,
      allowPartial: this.allowPartial || undefined,
      modifiers: this.modifiers.map((modifier) => modifier.toJSON()),
    });
  }
}

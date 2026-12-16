import { asBoolean, asInteger, asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { AmountConversion, type AmountConversionInit } from './amount-conversion.js';
import { Discount, type DiscountInit } from './discount.js';
import { parseEntity, toEntity } from './entity.js';
import {
  parseNameValuePairs,
  toKeyValue,
  toNameValuePairs,
  type NameValuePair,
  type NameValuePairList,
} from './name-value-pair.js';
import { StatusEntity } from './status-entity.js';
import { Status, type StatusInit } from './status.js';

export interface TransactionInit {
  status?: Status | StatusInit;
  /**
   * Reference as the merchant provides it.
   */
  reference?: string;
  /**
   * Reference of PlacetoPay, used to operate the transaction later.
   */
  internalReference?: number;
  paymentMethod?: string;
  paymentMethodName?: string;
  issuerName?: string;
  discount?: Discount | DiscountInit;
  amount?: AmountConversion | AmountConversionInit;
  authorization?: string;
  receipt?: string;
  franchise?: string;
  refunded?: boolean;
  processorFields?: NameValuePairList;
}

/**
 * Transaction of a Checkout session.
 */
export class Transaction extends StatusEntity {
  readonly reference: string | undefined;
  readonly internalReference: number | undefined;
  readonly paymentMethod: string | undefined;
  readonly paymentMethodName: string | undefined;
  readonly issuerName: string | undefined;
  readonly discount: Discount | undefined;
  readonly amount: AmountConversion | undefined;
  readonly authorization: string | undefined;
  readonly receipt: string | undefined;
  readonly franchise: string | undefined;
  readonly refunded: boolean;
  readonly processorFields: NameValuePair[];

  constructor(init: TransactionInit = {}) {
    super(toEntity(init.status, Status));
    this.reference = init.reference;
    this.internalReference = init.internalReference;
    this.paymentMethod = init.paymentMethod;
    this.paymentMethodName = init.paymentMethodName;
    this.issuerName = init.issuerName;
    this.discount = toEntity(init.discount, Discount);
    this.amount = toEntity(init.amount, AmountConversion);
    this.authorization = init.authorization;
    this.receipt = init.receipt;
    this.franchise = init.franchise;
    this.refunded = init.refunded ?? false;
    this.processorFields = toNameValuePairs(init.processorFields);
  }

  static fromJSON(data: JsonObject): Transaction {
    return new Transaction({
      status: parseEntity(data.status, Status),
      reference: asOptionalString(data.reference),
      internalReference: asInteger(data.internalReference),
      paymentMethod: asOptionalString(data.paymentMethod),
      paymentMethodName: asOptionalString(data.paymentMethodName),
      issuerName: asOptionalString(data.issuerName),
      discount: parseEntity(data.discount, Discount),
      amount: parseEntity(data.amount, AmountConversion),
      authorization: asOptionalString(data.authorization),
      receipt: asOptionalString(data.receipt),
      franchise: asOptionalString(data.franchise),
      refunded: asBoolean(data.refunded),
      processorFields: parseNameValuePairs(data.processorFields),
    });
  }

  /**
   * The processorFields as a { keyword: value } object (bin, installments, lastDigits...).
   */
  get additionalData(): JsonObject {
    return toKeyValue(this.processorFields);
  }

  /**
   * The information is valid, meaning the query was successful, not the transaction.
   */
  override isSuccessful(): boolean {
    return !this.status.isError();
  }

  toJSON(): JsonObject {
    return compact({
      status: this.status.toJSON(),
      internalReference: this.internalReference,
      paymentMethod: this.paymentMethod,
      paymentMethodName: this.paymentMethodName,
      issuerName: this.issuerName,
      amount: this.amount?.toJSON(),
      authorization: this.authorization,
      reference: this.reference,
      receipt: this.receipt,
      franchise: this.franchise,
      refunded: this.refunded,
      discount: this.discount?.toJSON(),
      processorFields: this.processorFields.map((field) => field.toJSON()),
    });
  }
}

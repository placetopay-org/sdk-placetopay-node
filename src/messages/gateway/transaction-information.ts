import { AmountConversion, type AmountConversionInit } from '../../entities/amount-conversion.js';
import { Amount, type AmountInit } from '../../entities/amount.js';
import { Discount, type DiscountInit } from '../../entities/discount.js';
import { parseEntities, parseEntity, toEntities, toEntity } from '../../entities/entity.js';
import { StatusEntity } from '../../entities/status-entity.js';
import { Status, type StatusInit } from '../../entities/status.js';
import { asBoolean, asInteger, asObject, asOptionalString } from '../../utils/cast.js';
import { compact, isPlainObject, type JsonObject } from '../../utils/object.js';

export interface TransactionInformationInit {
  status?: Status | StatusInit;
  date?: string;
  transactionDate?: string;
  internalReference?: number;
  reference?: string;
  paymentMethod?: string;
  franchise?: string;
  franchiseName?: string;
  issuerName?: string;
  amount?: Amount | AmountInit;
  conversion?: AmountConversion | AmountConversionInit;
  authorization?: string;
  receipt?: string;
  /**
   * AUTH_ONLY, CHECKIN, CREDIT, AUTH_CONFIRM, AUTH_CANCEL...
   */
  type?: string;
  refunded?: boolean;
  lastDigits?: string;
  provider?: string;
  discount?: Discount | DiscountInit;
  /**
   * Agreement of a dispersion item, undefined for the principal merchant.
   */
  agreement?: number;
  agreementType?: string;
  processorFields?: JsonObject;
  /**
   * Data of the processor, such as credit, installments, bin and expiration.
   */
  additional?: JsonObject;
  preAuthorization?: JsonObject;
  redirection?: JsonObject;
  dispersion?: (TransactionInformation | TransactionInformationInit)[];
}

/**
 * Transaction as the Gateway returns it on process, query, search and transaction actions.
 * Each dispersion item is another TransactionInformation.
 */
export class TransactionInformation extends StatusEntity {
  readonly date: string | undefined;
  readonly transactionDate: string | undefined;
  readonly internalReference: number | undefined;
  readonly reference: string | undefined;
  readonly paymentMethod: string | undefined;
  readonly franchise: string | undefined;
  readonly franchiseName: string | undefined;
  readonly issuerName: string | undefined;
  readonly amount: Amount | undefined;
  readonly conversion: AmountConversion | undefined;
  readonly authorization: string | undefined;
  readonly receipt: string | undefined;
  readonly type: string | undefined;
  readonly refunded: boolean;
  readonly lastDigits: string | undefined;
  readonly provider: string | undefined;
  readonly discount: Discount | undefined;
  readonly agreement: number | undefined;
  readonly agreementType: string | undefined;
  readonly processorFields: JsonObject;
  readonly additional: JsonObject;
  readonly preAuthorization: JsonObject;
  readonly redirection: JsonObject;
  readonly dispersion: TransactionInformation[];

  constructor(init: TransactionInformationInit = {}) {
    super(toEntity(init.status, Status));
    this.date = init.date;
    this.transactionDate = init.transactionDate;
    this.internalReference = init.internalReference;
    this.reference = init.reference;
    this.paymentMethod = init.paymentMethod;
    this.franchise = init.franchise;
    this.franchiseName = init.franchiseName;
    this.issuerName = init.issuerName;
    this.amount = toEntity(init.amount, Amount);
    this.conversion = toEntity(init.conversion, AmountConversion);
    this.authorization = init.authorization;
    this.receipt = init.receipt;
    this.type = init.type;
    this.refunded = init.refunded ?? false;
    this.lastDigits = init.lastDigits;
    this.provider = init.provider;
    this.discount = toEntity(init.discount, Discount);
    this.agreement = init.agreement;
    this.agreementType = init.agreementType;
    this.processorFields = init.processorFields ?? {};
    this.additional = init.additional ?? {};
    this.preAuthorization = init.preAuthorization ?? {};
    this.redirection = init.redirection ?? {};
    this.dispersion = toEntities(init.dispersion, TransactionInformation);
  }

  static fromJSON(data: JsonObject): TransactionInformation {
    return new TransactionInformation({
      status: parseEntity(data.status, Status),
      date: asOptionalString(data.date),
      transactionDate: asOptionalString(data.transactionDate),
      internalReference: asInteger(data.internalReference),
      reference: asOptionalString(data.reference),
      paymentMethod: asOptionalString(data.paymentMethod),
      franchise: asOptionalString(data.franchise),
      franchiseName: asOptionalString(data.franchiseName),
      issuerName: asOptionalString(data.issuerName),
      amount: parseEntity(data.amount, Amount),
      conversion: parseEntity(data.conversion, AmountConversion),
      authorization: asOptionalString(data.authorization),
      receipt: asOptionalString(data.receipt),
      type: asOptionalString(data.type),
      refunded: asBoolean(data.refunded),
      lastDigits: asOptionalString(data.lastDigits),
      provider: asOptionalString(data.provider),
      discount: parseEntity(data.discount, Discount),
      agreement: asInteger(data.agreement),
      agreementType: asOptionalString(data.agreementType),
      processorFields: asObject(data.processorFields),
      additional: asObject(data.additional),
      preAuthorization: asObject(data.preAuthorization),
      redirection: asObject(data.redirection),
      dispersion: parseEntities(data.dispersion, TransactionInformation),
    });
  }

  /**
   * Installments charged, from additional.credit.installments or additional.installments.
   */
  get installments(): number | undefined {
    const credit = isPlainObject(this.additional.credit) ? this.additional.credit : {};

    return asInteger(credit.installments ?? this.additional.installments);
  }

  /**
   * URL to send the user when the payment needs a redirection to continue (3DS, PSE...), empty otherwise.
   */
  get processUrl(): string {
    return asOptionalString(this.redirection.processURL) ?? '';
  }

  /**
   * The dispersion item of an agreement, undefined (or null) for the principal merchant.
   */
  dispersionFor(agreement: number | null | undefined, agreementType = 'MERCHANT'): TransactionInformation | undefined {
    return this.dispersion.find(
      (item) =>
        (item.agreement ?? null) === (agreement ?? null) &&
        (!item.agreementType || item.agreementType === agreementType),
    );
  }

  toJSON(): JsonObject {
    return compact({
      status: this.status.toJSON(),
      date: this.date,
      transactionDate: this.transactionDate,
      internalReference: this.internalReference,
      reference: this.reference,
      paymentMethod: this.paymentMethod,
      franchise: this.franchise,
      franchiseName: this.franchiseName,
      issuerName: this.issuerName,
      amount: this.amount?.toJSON(),
      conversion: this.conversion?.toJSON(),
      authorization: this.authorization,
      receipt: this.receipt,
      type: this.type,
      refunded: this.refunded,
      lastDigits: this.lastDigits,
      provider: this.provider,
      discount: this.discount?.toJSON(),
      agreement: this.agreement,
      agreementType: this.agreementType,
      processorFields: this.processorFields,
      additional: this.additional,
      preAuthorization: this.preAuthorization,
      redirection: this.redirection,
      dispersion: this.dispersion.map((item) => item.toJSON()),
    });
  }
}

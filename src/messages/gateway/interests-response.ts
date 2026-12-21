import { AmountConversion, type AmountConversionInit } from '../../entities/amount-conversion.js';
import { parseEntities, parseEntity, toEntities, toEntity } from '../../entities/entity.js';
import { StatusEntity } from '../../entities/status-entity.js';
import { Status, type StatusInit } from '../../entities/status.js';
import { asInteger, asNumber, asObject, asOptionalString } from '../../utils/cast.js';
import { compact, type JsonObject } from '../../utils/object.js';

export interface InterestsResponseInit {
  status?: Status | StatusInit;
  provider?: string;
  original?: number;
  /**
   * Value of each installment.
   */
  installment?: number;
  interest?: number;
  total?: number;
  conversion?: AmountConversion | AmountConversionInit;
  /**
   * When present it has to be sent as metadata.interestQueryCode on the process request.
   */
  interestQueryCode?: string;
  /**
   * MERCHANT or AIRLINE, for a dispersion child.
   */
  agreementType?: string;
  /**
   * Agreement of a dispersion child, undefined for the principal merchant.
   */
  agreement?: number;
  reference?: string;
  dispersions?: (InterestsResponse | InterestsResponseInit)[];
}

/**
 * Installment and interest values for the credit and amount requested. With dispersions, each agreement comes on
 * dispersions with its own status and values.
 */
export class InterestsResponse extends StatusEntity {
  readonly provider: string | undefined;
  readonly original: number;
  readonly installment: number;
  readonly interest: number;
  readonly total: number;
  readonly conversion: AmountConversion | undefined;
  readonly interestQueryCode: string | undefined;
  readonly agreementType: string | undefined;
  readonly agreement: number | undefined;
  readonly reference: string | undefined;
  readonly dispersions: InterestsResponse[];

  constructor(init: InterestsResponseInit = {}) {
    super(toEntity(init.status, Status));
    this.provider = init.provider;
    this.original = init.original ?? 0;
    this.installment = init.installment ?? 0;
    this.interest = init.interest ?? 0;
    this.total = init.total ?? 0;
    this.conversion = toEntity(init.conversion, AmountConversion);
    this.interestQueryCode = init.interestQueryCode;
    this.agreementType = init.agreementType;
    this.agreement = init.agreement;
    this.reference = init.reference;
    this.dispersions = toEntities(init.dispersions, InterestsResponse);
  }

  static fromJSON(data: JsonObject): InterestsResponse {
    const values = asObject(data.values);

    return new InterestsResponse({
      status: parseEntity(data.status, Status),
      provider: asOptionalString(data.provider),
      original: asNumber(values.original),
      installment: asNumber(values.installment),
      interest: asNumber(values.interest),
      total: asNumber(values.total),
      conversion: parseEntity(data.conversion, AmountConversion),
      interestQueryCode: asOptionalString(asObject(data.additional).interestQueryCode),
      agreementType: asOptionalString(data.agreementType),
      agreement: asInteger(data.agreement),
      reference: asOptionalString(data.reference),
      dispersions: parseEntities(data.dispersions, InterestsResponse),
    });
  }

  /**
   * The interests of an agreement, undefined (or null) for the principal merchant.
   */
  dispersionFor(agreement: number | null | undefined, agreementType = 'MERCHANT'): InterestsResponse | undefined {
    return this.dispersions.find(
      (dispersion) =>
        (dispersion.agreement ?? null) === (agreement ?? null) && dispersion.agreementType === agreementType,
    );
  }

  toJSON(): JsonObject {
    const values = {
      original: this.original,
      installment: this.installment,
      interest: this.interest,
      total: this.total,
    };
    const withoutValues = this.dispersions.length > 0 && Object.values(values).every((value) => value === 0);

    return compact({
      status: this.status.toJSON(),
      agreementType: this.agreementType,
      agreement: this.agreement,
      reference: this.reference,
      provider: this.provider,
      values: withoutValues ? undefined : values,
      conversion: this.conversion?.toJSON(),
      additional: compact({ interestQueryCode: this.interestQueryCode }),
      dispersions: this.dispersions.map((dispersion) => dispersion.toJSON()),
    });
  }
}

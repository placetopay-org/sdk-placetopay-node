import { asInteger, asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Entity } from './entity.js';

export interface CreditInit {
  installment: number;
  code?: string;
  type?: string;
  groupCode?: string;
  /**
   * Credit kind (ISSUER_NO_FEE, MERCHANT_WITHOUT_INTEREST...), some providers identify the credit by the kind
   * and the installment instead of the code, type and groupCode.
   */
  kind?: string;
}

/**
 * Credit and installment chosen to pay, taken from a CreditOption with toCredit().
 */
export class Credit extends Entity {
  readonly installment: number;
  readonly code: string | undefined;
  readonly type: string | undefined;
  readonly groupCode: string | undefined;
  readonly kind: string | undefined;

  constructor(init: CreditInit) {
    super();
    this.installment = init.installment;
    this.code = init.code;
    this.type = init.type;
    this.groupCode = init.groupCode;
    this.kind = init.kind;
  }

  /**
   * Without installment, a single installment.
   */
  static fromJSON(data: JsonObject): Credit {
    return new Credit({
      installment: asInteger(data.installment) ?? 1,
      code: asOptionalString(data.code),
      type: asOptionalString(data.type),
      groupCode: asOptionalString(data.groupCode),
      kind: asOptionalString(data.kind),
    });
  }

  /**
   * Credit charged in a single installment.
   */
  static oneInstallment(init: Omit<CreditInit, 'installment'> = {}): Credit {
    return new Credit({ ...init, installment: 1 });
  }

  toJSON(): JsonObject {
    return compact({
      code: this.code,
      type: this.type,
      groupCode: this.groupCode,
      installment: this.installment,
      kind: this.kind,
    });
  }
}

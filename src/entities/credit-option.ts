import { asArray, asInteger, asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Credit } from './credit.js';
import { Entity } from './entity.js';

export interface CreditOptionInit {
  code?: string;
  type?: string;
  groupCode?: string;
  description?: string;
  installments?: (number | string)[];
  kind?: string;
}

/**
 * A credit available for an instrument and its installments.
 */
export class CreditOption extends Entity {
  readonly code: string | undefined;
  readonly type: string | undefined;
  readonly groupCode: string | undefined;
  readonly description: string | undefined;
  readonly installments: number[];
  readonly kind: string | undefined;

  constructor(init: CreditOptionInit = {}) {
    super();
    this.code = init.code;
    this.type = init.type;
    this.groupCode = init.groupCode;
    this.description = init.description;
    this.installments = (init.installments ?? []).map((installment) => asInteger(installment) ?? 0);
    this.kind = init.kind;
  }

  /**
   * The options identified by kind come one per installment, with "installment" instead of "installments".
   */
  static fromJSON(data: JsonObject): CreditOption {
    const installments =
      data.installment !== undefined && data.installment !== null && !Array.isArray(data.installments)
        ? [data.installment]
        : asArray<number | string>(data.installments);

    return new CreditOption({
      code: asOptionalString(data.code),
      type: asOptionalString(data.type),
      groupCode: asOptionalString(data.groupCode),
      description: asOptionalString(data.description),
      installments,
      kind: asOptionalString(data.kind),
    });
  }

  /**
   * The credit to pay with this option in the installments given.
   */
  toCredit(installment: number): Credit {
    return new Credit({
      installment,
      code: nonEmpty(this.code),
      type: nonEmpty(this.type),
      groupCode: nonEmpty(this.groupCode),
      kind: nonEmpty(this.kind),
    });
  }

  toJSON(): JsonObject {
    return compact({
      code: this.code,
      type: this.type,
      groupCode: this.groupCode,
      description: this.description,
      installments: this.installments,
      kind: this.kind,
    });
  }
}

function nonEmpty(value: string | undefined): string | undefined {
  return value === '' ? undefined : value;
}

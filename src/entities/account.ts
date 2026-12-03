import { StatusType } from '../enums/status-type.js';
import { asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Entity, parseEntity, toEntity } from './entity.js';
import { Status, type StatusInit } from './status.js';

export interface AccountInit {
  bankCode?: string;
  bankName?: string;
  accountType?: string;
  accountNumber?: string;
  status?: Status | StatusInit;
}

/**
 * Bank account stored by a subscription.
 */
export class Account extends Entity {
  readonly type = 'account';
  readonly bankCode: string | undefined;
  readonly bankName: string | undefined;
  readonly accountType: string | undefined;
  readonly accountNumber: string | undefined;
  /**
   * Status of the subscription that stored the account, when it was provided.
   */
  readonly status: Status | undefined;

  constructor(init: AccountInit = {}) {
    super();
    this.bankCode = init.bankCode;
    this.bankName = init.bankName;
    this.accountType = init.accountType;
    this.accountNumber = init.accountNumber;
    this.status = toEntity(init.status, Status);
  }

  static fromJSON(data: JsonObject): Account {
    return new Account({
      bankCode: asOptionalString(data.bankCode),
      bankName: asOptionalString(data.bankName),
      accountType: asOptionalString(data.accountType),
      accountNumber: asOptionalString(data.accountNumber),
      status: parseEntity(data.status, Status),
    });
  }

  /**
   * Last digits of the account, to display them to the user.
   */
  get lastDigits(): string {
    return (this.accountNumber ?? '').slice(-4);
  }

  isApproved(): boolean {
    return this.status?.isApproved() ?? false;
  }

  isSuccessful(): boolean {
    return this.status !== undefined && this.status.type !== StatusType.ERROR && this.status.type !== StatusType.FAILED;
  }

  isRejected(): boolean {
    return this.status?.isRejected() ?? false;
  }

  toJSON(): JsonObject {
    return compact({
      status: this.status?.toJSON(),
      bankCode: this.bankCode,
      bankName: this.bankName,
      accountType: this.accountType,
      accountNumber: this.accountNumber,
    });
  }
}

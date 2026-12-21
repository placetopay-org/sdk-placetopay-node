import { asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Account } from './account.js';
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
import { Token } from './token.js';

export interface SubscriptionInformationInit {
  status?: Status | StatusInit;
  /**
   * token or account.
   */
  type?: string;
  instrument?: NameValuePairList;
}

/**
 * Result of a subscription session, with the instrument stored.
 */
export class SubscriptionInformation extends StatusEntity {
  readonly type: string | undefined;
  readonly instrument: NameValuePair[];

  constructor(init: SubscriptionInformationInit = {}) {
    super(toEntity(init.status, Status));
    this.type = init.type;
    this.instrument = toNameValuePairs(init.instrument);
  }

  static fromJSON(data: JsonObject): SubscriptionInformation {
    return new SubscriptionInformation({
      status: parseEntity(data.status, Status),
      type: asOptionalString(data.type),
      instrument: parseNameValuePairs(data.instrument),
    });
  }

  /**
   * The instrument stored as a Token or an Account, undefined when there is none.
   */
  parseInstrument(): Token | Account | undefined {
    if (this.instrument.length === 0) {
      return undefined;
    }

    const data = { status: this.status, ...toKeyValue(this.instrument) };

    switch (this.type) {
      case 'token':
        return Token.fromJSON(data);
      case 'account':
        return Account.fromJSON(data);
      default:
        return undefined;
    }
  }

  toJSON(): JsonObject {
    return compact({
      type: this.type,
      status: this.status.toJSON(),
      instrument: this.instrument.map((field) => field.toJSON()),
    });
  }
}

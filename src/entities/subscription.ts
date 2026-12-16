import { asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Entity } from './entity.js';
import {
  parseNameValuePairs,
  toKeyValue,
  toNameValuePairs,
  type NameValuePair,
  type NameValuePairList,
} from './name-value-pair.js';

export interface SubscriptionInit {
  reference?: string;
  description?: string;
  fields?: NameValuePairList;
}

/**
 * Session to store a card or account (tokenize), instead of a payment.
 */
export class Subscription extends Entity {
  readonly reference: string | undefined;
  readonly description: string | undefined;
  fields: NameValuePair[];

  constructor(init: SubscriptionInit = {}) {
    super();
    this.reference = init.reference;
    this.description = init.description;
    this.fields = toNameValuePairs(init.fields);
  }

  static fromJSON(data: JsonObject): Subscription {
    const subscription = new Subscription({
      reference: asOptionalString(data.reference),
      description: asOptionalString(data.description),
    });
    subscription.fields = parseNameValuePairs(data.fields);

    return subscription;
  }

  /**
   * The fields as a { keyword: value } object.
   */
  fieldsToKeyValue(): JsonObject {
    return toKeyValue(this.fields);
  }

  toJSON(): JsonObject {
    return compact({
      reference: this.reference,
      description: this.description,
      fields: this.fields.map((field) => field.toJSON()),
    });
  }
}

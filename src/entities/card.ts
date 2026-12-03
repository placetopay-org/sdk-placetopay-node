import { asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Entity } from './entity.js';

export interface CardInit {
  /**
   * Spaces and dashes are removed.
   */
  number?: string;
  /**
   * Expiration as MM/YY.
   */
  expiration?: string;
  cvv?: string;
}

/**
 * Card data sent directly to the Gateway, only for merchants allowed to handle it (PCI DSS).
 */
export class Card extends Entity {
  readonly number: string;
  readonly expiration: string | undefined;
  readonly cvv: string | undefined;

  constructor(init: CardInit = {}) {
    super();
    this.number = (init.number ?? '').replace(/\D/g, '');
    this.expiration = init.expiration;
    this.cvv = init.cvv;
  }

  static fromJSON(data: JsonObject): Card {
    return new Card({
      number: asOptionalString(data.number),
      expiration: asOptionalString(data.expiration),
      cvv: asOptionalString(data.cvv),
    });
  }

  get bin(): string {
    return this.number.slice(0, 6);
  }

  get lastDigits(): string {
    return this.number.slice(-4);
  }

  toJSON(): JsonObject {
    return compact({ number: this.number, expiration: this.expiration, cvv: this.cvv });
  }
}

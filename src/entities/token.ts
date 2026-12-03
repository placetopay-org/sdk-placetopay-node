import { asInteger, asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Entity } from './entity.js';

export interface TokenInit {
  token?: string;
  subtoken?: string;
  franchise?: string;
  franchiseName?: string;
  issuerName?: string;
  lastDigits?: string;
  /**
   * YYYY-MM-DD
   */
  validUntil?: string;
  bin?: string;
  owner?: string;
  /**
   * Only to charge the token when the service requires it.
   */
  cvv?: string;
  installments?: number;
}

/**
 * Card stored by a subscription or a tokenization.
 */
export class Token extends Entity {
  readonly token: string | undefined;
  readonly subtoken: string | undefined;
  readonly franchise: string | undefined;
  readonly franchiseName: string | undefined;
  readonly issuerName: string | undefined;
  readonly lastDigits: string | undefined;
  readonly validUntil: string | undefined;
  readonly bin: string | undefined;
  readonly owner: string | undefined;
  readonly cvv: string | undefined;
  readonly installments: number | undefined;

  constructor(init: TokenInit = {}) {
    super();
    this.token = init.token;
    this.subtoken = init.subtoken;
    this.franchise = init.franchise;
    this.franchiseName = init.franchiseName;
    this.issuerName = init.issuerName;
    this.lastDigits = init.lastDigits;
    this.validUntil = init.validUntil;
    this.bin = init.bin;
    this.owner = init.owner;
    this.cvv = init.cvv;
    this.installments = init.installments;
  }

  static fromJSON(data: JsonObject): Token {
    return new Token({
      token: asOptionalString(data.token),
      subtoken: asOptionalString(data.subtoken),
      franchise: asOptionalString(data.franchise),
      franchiseName: asOptionalString(data.franchiseName),
      issuerName: asOptionalString(data.issuerName),
      lastDigits: asOptionalString(data.lastDigits),
      validUntil: asOptionalString(data.validUntil),
      bin: asOptionalString(data.bin),
      owner: asOptionalString(data.owner),
      cvv: asOptionalString(data.cvv),
      installments: asInteger(data.installments),
    });
  }

  /**
   * Expiration as MM/YY, taken from validUntil. Empty when it is not a date.
   */
  get expiration(): string {
    const match = /^(\d{4})-(\d{2})/.exec(this.validUntil ?? '');

    return match ? `${match[2]}/${match[1].slice(-2)}` : '';
  }

  toJSON(): JsonObject {
    return compact({
      token: this.token,
      subtoken: this.subtoken,
      franchise: this.franchise,
      franchiseName: this.franchiseName,
      issuerName: this.issuerName,
      lastDigits: this.lastDigits,
      validUntil: this.validUntil,
      bin: this.bin,
      owner: this.owner,
      cvv: this.cvv,
      installments: this.installments,
    });
  }
}

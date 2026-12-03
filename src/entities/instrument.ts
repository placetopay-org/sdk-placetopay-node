import { asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Account, type AccountInit } from './account.js';
import { Card, type CardInit } from './card.js';
import { Credit, type CreditInit } from './credit.js';
import { Entity, parseEntity, toEntity } from './entity.js';
import { Token, type TokenInit } from './token.js';

export interface InstrumentInit {
  bank?: Account | AccountInit;
  token?: Token | TokenInit;
  credit?: Credit | CreditInit;
  card?: Card | CardInit;
  pin?: string;
  password?: string;
  pocket?: string;
  otp?: string;
}

/**
 * How the payment is made: a card, a token or a bank account, with the credit chosen.
 */
export class Instrument extends Entity {
  readonly bank: Account | undefined;
  readonly token: Token | undefined;
  readonly credit: Credit | undefined;
  readonly card: Card | undefined;
  readonly pin: string | undefined;
  readonly password: string | undefined;
  readonly pocket: string | undefined;
  readonly otp: string | undefined;

  constructor(init: InstrumentInit = {}) {
    super();
    this.bank = toEntity(init.bank, Account);
    this.token = toEntity(init.token, Token);
    this.credit = toEntity(init.credit, Credit);
    this.card = toEntity(init.card, Card);
    this.pin = init.pin;
    this.password = init.password;
    this.pocket = init.pocket;
    this.otp = init.otp;
  }

  static fromJSON(data: JsonObject): Instrument {
    return new Instrument({
      bank: parseEntity(data.bank, Account),
      token: parseEntity(data.token, Token),
      credit: parseEntity(data.credit, Credit),
      card: parseEntity(data.card, Card),
      pin: asOptionalString(data.pin),
      password: asOptionalString(data.password),
      pocket: asOptionalString(data.pocket),
      otp: asOptionalString(data.otp),
    });
  }

  toJSON(): JsonObject {
    return compact({
      bank: this.bank?.toJSON(),
      card: this.card?.toJSON(),
      credit: this.credit?.toJSON(),
      token: this.token?.toJSON(),
      pin: this.pin,
      password: this.password,
      pocket: this.pocket,
      otp: this.otp,
    });
  }
}

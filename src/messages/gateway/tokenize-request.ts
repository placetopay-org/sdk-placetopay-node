import { Entity, parseEntity, toEntity } from '../../entities/entity.js';
import { Instrument, type InstrumentInit } from '../../entities/instrument.js';
import { Person, type PersonInit } from '../../entities/person.js';
import { Subscription, type SubscriptionInit } from '../../entities/subscription.js';
import { PlacetoPayError } from '../../errors/placetopay-error.js';
import { asObject, asOptionalString } from '../../utils/cast.js';
import { compact, type JsonObject } from '../../utils/object.js';

export interface TokenizeRequestInit {
  instrument: Instrument | InstrumentInit;
  payer?: Person | PersonInit;
  /**
   * The reference identifies the token on the merchant side.
   */
  subscription?: Subscription | SubscriptionInit;
  locale?: string;
  ipAddress?: string;
  userAgent?: string;
  additional?: JsonObject;
}

/**
 * Stores a card on the Gateway (POST gateway/tokenize) and returns a token to charge it later, without
 * redirecting the user.
 */
export class TokenizeRequest extends Entity {
  readonly instrument: Instrument;
  readonly payer: Person | undefined;
  readonly subscription: Subscription | undefined;
  readonly locale: string | undefined;
  readonly ipAddress: string | undefined;
  readonly userAgent: string | undefined;
  readonly additional: JsonObject;

  /**
   * @throws PlacetoPayError without the card number
   */
  constructor(init: TokenizeRequestInit) {
    super();
    this.instrument = toEntity(init.instrument, Instrument) ?? new Instrument();
    this.payer = toEntity(init.payer, Person);
    this.subscription = toEntity(init.subscription, Subscription);
    this.locale = init.locale;
    this.ipAddress = init.ipAddress;
    this.userAgent = init.userAgent;
    this.additional = init.additional ?? {};

    if (!this.instrument.card?.number) {
      throw new PlacetoPayError('The instrument card number is required to tokenize');
    }
  }

  static fromJSON(data: JsonObject): TokenizeRequest {
    return new TokenizeRequest({
      instrument: parseEntity(data.instrument, Instrument) ?? new Instrument(),
      payer: parseEntity(data.payer, Person),
      subscription: parseEntity(data.subscription, Subscription),
      locale: asOptionalString(data.locale),
      ipAddress: asOptionalString(data.ipAddress),
      userAgent: asOptionalString(data.userAgent),
      additional: asObject(data.additional),
    });
  }

  toJSON(): JsonObject {
    return compact({
      locale: this.locale,
      payer: this.payer?.toJSON(),
      instrument: this.instrument.toJSON(),
      subscription: this.subscription?.toJSON(),
      ipAddress: this.ipAddress,
      userAgent: this.userAgent,
      additional: this.additional,
    });
  }
}

import { Entity, parseEntity, toEntities, toEntity } from '../../entities/entity.js';
import { Instrument, type InstrumentInit } from '../../entities/instrument.js';
import { Payment, type PaymentInit } from '../../entities/payment.js';
import { PlacetoPayError } from '../../errors/placetopay-error.js';
import { asArray, asOptionalString } from '../../utils/cast.js';
import { compact, isPlainObject, type JsonObject } from '../../utils/object.js';
import { Dispersion, type DispersionInit } from './dispersion.js';

export interface InformationRequestInit {
  instrument: Instrument | InstrumentInit;
  /**
   * Required to calculate the interests.
   */
  payment?: Payment | PaymentInit;
  locale?: string;
  /**
   * The agreements of a dispersion, to obtain the credits or interests of each one.
   */
  dispersions?: (Dispersion | DispersionInit)[];
}

/**
 * The instrument has a card number, a token or a subtoken.
 */
export function hasCardOrToken(instrument: Instrument): boolean {
  return [instrument.card?.number, instrument.token?.token, instrument.token?.subtoken].some(Boolean);
}

/**
 * Request of the Gateway information (credits and installments) and interests services, the instrument can be a
 * card or a token.
 */
export class InformationRequest extends Entity {
  readonly instrument: Instrument;
  readonly payment: Payment | undefined;
  readonly locale: string | undefined;
  readonly dispersions: Dispersion[];

  /**
   * @throws PlacetoPayError without card or token, or with a dispersion without its payment data
   */
  constructor(init: InformationRequestInit) {
    super();
    this.instrument = toEntity(init.instrument, Instrument) ?? new Instrument();
    this.payment = toEntity(init.payment, Payment);
    this.locale = init.locale;
    this.dispersions = toEntities(init.dispersions, Dispersion);

    if (!hasCardOrToken(this.instrument)) {
      throw new PlacetoPayError('The instrument card number or token is required');
    }
  }

  static fromJSON(data: JsonObject): InformationRequest {
    return new InformationRequest({
      instrument: parseEntity(data.instrument, Instrument) ?? new Instrument(),
      payment: parseEntity(data.payment, Payment),
      locale: asOptionalString(data.locale),
      dispersions: asArray(data.dispersions)
        .filter(isPlainObject)
        .map((dispersion) => Dispersion.fromJSON(dispersion)),
    });
  }

  toJSON(): JsonObject {
    return compact({
      locale: this.locale,
      instrument: this.instrument.toJSON(),
      payment: this.payment?.toJSON(),
      dispersions: this.dispersions.map((dispersion) => dispersion.toJSON()),
    });
  }
}

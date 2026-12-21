import { Entity, parseEntity, toEntity } from '../../entities/entity.js';
import { Instrument, type InstrumentInit } from '../../entities/instrument.js';
import { PlacetoPayError } from '../../errors/placetopay-error.js';
import { asOptionalString } from '../../utils/cast.js';
import { compact, pick, type JsonObject } from '../../utils/object.js';

export interface InstrumentRequestInit {
  instrument: Instrument | InstrumentInit;
  locale?: string;
}

/**
 * Request about a token or subtoken (information, invalidation). Only them are sent.
 */
export class InstrumentRequest extends Entity {
  readonly instrument: Instrument;
  readonly locale: string | undefined;

  /**
   * @throws PlacetoPayError without token or subtoken
   */
  constructor(init: InstrumentRequestInit) {
    super();
    this.instrument = toEntity(init.instrument, Instrument) ?? new Instrument();
    this.locale = init.locale;

    if (!this.instrument.token?.token && !this.instrument.token?.subtoken) {
      throw new PlacetoPayError('The instrument token or subtoken is required');
    }
  }

  static fromJSON(data: JsonObject): InstrumentRequest {
    return new InstrumentRequest({
      instrument: parseEntity(data.instrument, Instrument) ?? new Instrument(),
      locale: asOptionalString(data.locale),
    });
  }

  toJSON(): JsonObject {
    return compact({
      instrument: { token: pick(this.instrument.token?.toJSON() ?? {}, ['token', 'subtoken']) },
      locale: this.locale,
    });
  }
}

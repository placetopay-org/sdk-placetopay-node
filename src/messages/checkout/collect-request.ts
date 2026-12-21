import { parseEntity, toEntity } from '../../entities/entity.js';
import { Instrument, type InstrumentInit } from '../../entities/instrument.js';
import { PlacetoPayError } from '../../errors/placetopay-error.js';
import { asOptionalString } from '../../utils/cast.js';
import { compact, type JsonObject } from '../../utils/object.js';
import { RedirectRequest, type RedirectRequestInit } from './redirect-request.js';

export interface CollectRequestInit extends RedirectRequestInit {
  instrument: Instrument | InstrumentInit;
  provider?: string;
}

/**
 * Charges a token (or account) without the user. The payer is required.
 */
export class CollectRequest extends RedirectRequest {
  instrument: Instrument;
  provider: string | undefined;

  /**
   * @throws PlacetoPayError without payer
   */
  constructor(init: CollectRequestInit) {
    super(init);
    this.instrument = toEntity(init.instrument, Instrument) ?? new Instrument();
    this.provider = init.provider;

    if (!this.payer) {
      throw new PlacetoPayError('The payer is required to collect');
    }
  }

  static override fromJSON(data: JsonObject): CollectRequest {
    return new CollectRequest({
      ...RedirectRequest.initFromJSON(data),
      instrument: parseEntity(data.instrument, Instrument) ?? new Instrument(),
      provider: asOptionalString(data.provider),
    });
  }

  override toJSON(): JsonObject {
    return compact({ ...super.toJSON(), instrument: this.instrument.toJSON(), provider: this.provider });
  }
}

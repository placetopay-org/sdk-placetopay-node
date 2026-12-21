import { parseEntity, toEntity } from '../../entities/entity.js';
import { StatusEntity } from '../../entities/status-entity.js';
import { Status, type StatusInit } from '../../entities/status.js';
import { Token, type TokenInit } from '../../entities/token.js';
import { asObject, asOptionalString } from '../../utils/cast.js';
import { compact, type JsonObject } from '../../utils/object.js';

export interface TokenizeResponseInit {
  status?: Status | StatusInit;
  provider?: string;
  token?: Token | TokenInit;
  /**
   * Signature of the OTP validated, when the provider requires it.
   */
  otp?: string;
  additional?: JsonObject;
}

/**
 * Result of the tokenization: the status is OK when the card was stored and REJECTED when it could not be
 * validated (no token in that case).
 */
export class TokenizeResponse extends StatusEntity {
  readonly provider: string | undefined;
  readonly token: Token | undefined;
  readonly otp: string | undefined;
  readonly additional: JsonObject;

  constructor(init: TokenizeResponseInit = {}) {
    super(toEntity(init.status, Status));
    this.provider = init.provider;
    this.token = toEntity(init.token, Token);
    this.otp = init.otp;
    this.additional = init.additional ?? {};
  }

  /**
   * The token and the OTP come on instrument.
   */
  static fromJSON(data: JsonObject): TokenizeResponse {
    const instrument = asObject(data.instrument);

    return new TokenizeResponse({
      status: parseEntity(data.status, Status),
      provider: asOptionalString(data.provider),
      token: parseEntity(instrument.token, Token),
      otp: asOptionalString(instrument.otp),
      additional: asObject(data.additional),
    });
  }

  /**
   * The card was stored and the token can be used to charge it.
   */
  isTokenized(): boolean {
    return this.status.isSuccessful() && Boolean(this.token?.token);
  }

  toJSON(): JsonObject {
    return compact({
      status: this.status.toJSON(),
      provider: this.provider,
      instrument: compact({ token: this.token?.toJSON(), otp: this.otp }),
      additional: this.additional,
    });
  }
}

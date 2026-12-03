import { parseEntity, toEntity } from '../../entities/entity.js';
import { StatusEntity } from '../../entities/status-entity.js';
import { Status, type StatusInit } from '../../entities/status.js';
import { Token, type TokenInit } from '../../entities/token.js';
import { asInteger, asObject, asOptionalString } from '../../utils/cast.js';
import { compact, type JsonObject } from '../../utils/object.js';

export interface TokenInformationInit {
  status?: Status | StatusInit;
  id?: number;
  type?: string;
  token?: Token | TokenInit;
}

/**
 * Data of a token: franchise, last digits, bin, expiration and owner.
 */
export class TokenInformation extends StatusEntity {
  readonly id: number | undefined;
  readonly type: string | undefined;
  readonly token: Token | undefined;

  constructor(init: TokenInformationInit = {}) {
    super(toEntity(init.status, Status));
    this.id = init.id;
    this.type = init.type;
    this.token = toEntity(init.token, Token);
  }

  /**
   * The token data comes on data, together with its id and type.
   */
  static fromJSON(data: JsonObject): TokenInformation {
    const information = asObject(data.data);

    return new TokenInformation({
      status: parseEntity(data.status, Status),
      id: asInteger(information.id),
      type: asOptionalString(information.type),
      token: parseEntity(information, Token),
    });
  }

  toJSON(): JsonObject {
    return compact({
      status: this.status.toJSON(),
      data: this.token ? compact({ id: this.id, type: this.type, ...this.token.toJSON() }) : undefined,
    });
  }
}

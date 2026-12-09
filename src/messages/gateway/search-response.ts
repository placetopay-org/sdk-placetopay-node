import { parseEntities, parseEntity, toEntities, toEntity } from '../../entities/entity.js';
import { StatusEntity } from '../../entities/status-entity.js';
import { Status, type StatusInit } from '../../entities/status.js';
import { compact, type JsonObject } from '../../utils/object.js';
import { TransactionInformation, type TransactionInformationInit } from './transaction-information.js';

export interface SearchResponseInit {
  status?: Status | StatusInit;
  transactions?: (TransactionInformation | TransactionInformationInit)[];
}

/**
 * Transactions found by reference and amount.
 */
export class SearchResponse extends StatusEntity {
  readonly transactions: TransactionInformation[];

  constructor(init: SearchResponseInit = {}) {
    super(toEntity(init.status, Status));
    this.transactions = toEntities(init.transactions, TransactionInformation);
  }

  static fromJSON(data: JsonObject): SearchResponse {
    return new SearchResponse({
      status: parseEntity(data.status, Status),
      transactions: parseEntities(data.transactions, TransactionInformation),
    });
  }

  /**
   * The first approved transaction, in the order the service returns them.
   */
  lastApprovedTransaction(): TransactionInformation | undefined {
    return this.transactions.find((transaction) => transaction.isApproved());
  }

  toJSON(): JsonObject {
    return compact({
      status: this.status.toJSON(),
      transactions: this.transactions.map((transaction) => transaction.toJSON()),
    });
  }
}

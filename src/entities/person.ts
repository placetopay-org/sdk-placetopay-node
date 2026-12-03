import { isBusinessDocument, type DocumentType } from '../enums/document-type.js';
import { asOptionalString } from '../utils/cast.js';
import type { LooseString } from '../utils/types.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Address, type AddressInit } from './address.js';
import { Entity, parseEntity, toEntity } from './entity.js';

export interface PersonInit {
  document?: string;
  documentType?: LooseString<DocumentType>;
  name?: string;
  surname?: string;
  company?: string;
  email?: string;
  mobile?: string;
  address?: Address | AddressInit;
}

/**
 * Payer, buyer or shipping person.
 */
export class Person extends Entity {
  readonly document: string | undefined;
  readonly documentType: string | undefined;
  readonly name: string | undefined;
  readonly surname: string | undefined;
  readonly company: string | undefined;
  readonly email: string | undefined;
  readonly mobile: string | undefined;
  readonly address: Address | undefined;

  constructor(init: PersonInit = {}) {
    super();
    this.document = init.document;
    this.documentType = init.documentType;
    this.name = init.name;
    this.surname = init.surname;
    this.company = init.company;
    this.email = init.email;
    this.mobile = init.mobile;
    this.address = toEntity(init.address, Address);
  }

  static fromJSON(data: JsonObject): Person {
    return new Person({
      document: asOptionalString(data.document),
      documentType: asOptionalString(data.documentType),
      name: asOptionalString(data.name),
      surname: asOptionalString(data.surname),
      company: asOptionalString(data.company),
      email: asOptionalString(data.email),
      mobile: asOptionalString(data.mobile),
      address: parseEntity(data.address, Address),
    });
  }

  get isBusiness(): boolean {
    return isBusinessDocument(this.documentType ?? '');
  }

  toJSON(): JsonObject {
    return compact({
      document: this.document,
      documentType: this.documentType,
      name: this.name,
      surname: this.surname,
      email: this.email,
      mobile: this.mobile,
      company: this.company,
      address: this.address?.toJSON(),
    });
  }
}

import { asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Entity } from './entity.js';

export interface AddressInit {
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  phone?: string;
}

export class Address extends Entity {
  readonly street: string | undefined;
  readonly city: string | undefined;
  readonly state: string | undefined;
  readonly postalCode: string | undefined;
  readonly country: string | undefined;
  readonly phone: string | undefined;

  constructor(init: AddressInit = {}) {
    super();
    this.street = init.street;
    this.city = init.city;
    this.state = init.state;
    this.postalCode = init.postalCode;
    this.country = init.country;
    this.phone = init.phone;
  }

  static fromJSON(data: JsonObject): Address {
    return new Address({
      street: asOptionalString(data.street),
      city: asOptionalString(data.city),
      state: asOptionalString(data.state),
      postalCode: asOptionalString(data.postalCode),
      country: asOptionalString(data.country),
      phone: asOptionalString(data.phone),
    });
  }

  toJSON(): JsonObject {
    return compact({
      street: this.street,
      city: this.city,
      state: this.state,
      postalCode: this.postalCode,
      country: this.country,
      phone: this.phone,
    });
  }
}

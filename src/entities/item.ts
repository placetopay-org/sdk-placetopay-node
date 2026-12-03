import { asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import { Entity } from './entity.js';

export interface ItemInit {
  sku?: string;
  name?: string;
  category?: string;
  qty?: string;
  price?: string;
  tax?: string;
}

/**
 * Item of the purchase.
 */
export class Item extends Entity {
  readonly sku: string | undefined;
  readonly name: string | undefined;
  readonly category: string | undefined;
  readonly qty: string | undefined;
  readonly price: string | undefined;
  readonly tax: string | undefined;

  constructor(init: ItemInit = {}) {
    super();
    this.sku = init.sku;
    this.name = init.name;
    this.category = init.category;
    this.qty = init.qty;
    this.price = init.price;
    this.tax = init.tax;
  }

  static fromJSON(data: JsonObject): Item {
    return new Item({
      sku: asOptionalString(data.sku),
      name: asOptionalString(data.name),
      category: asOptionalString(data.category),
      qty: asOptionalString(data.qty),
      price: asOptionalString(data.price),
      tax: asOptionalString(data.tax),
    });
  }

  toJSON(): JsonObject {
    return compact({
      sku: this.sku,
      name: this.name,
      category: this.category,
      qty: this.qty,
      price: this.price,
      tax: this.tax,
    });
  }
}

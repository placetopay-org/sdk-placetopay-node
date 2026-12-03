import { asInteger, asOptionalString } from '../utils/cast.js';
import { compact, type JsonObject } from '../utils/object.js';
import type { LooseString } from '../utils/types.js';
import { Entity } from './entity.js';

export interface RecurringInit {
  /**
   * Frequency to resubmit the transaction. Y = annual, M = monthly, D = daily.
   */
  periodicity?: LooseString<'Y' | 'M' | 'D'>;
  interval?: number;
  nextPayment?: string;
  /**
   * Maximum times that the recurrence will happen, -1 for no limit. This or dueDate is required.
   */
  maxPeriods?: number;
  dueDate?: string;
  notificationUrl?: string;
}

/**
 * Recurring payments scheduled with the session.
 */
export class Recurring extends Entity {
  readonly periodicity: string | undefined;
  readonly interval: number | undefined;
  readonly nextPayment: string | undefined;
  readonly maxPeriods: number | undefined;
  readonly dueDate: string | undefined;
  readonly notificationUrl: string | undefined;

  constructor(init: RecurringInit = {}) {
    super();
    this.periodicity = init.periodicity;
    this.interval = init.interval;
    this.nextPayment = init.nextPayment;
    this.maxPeriods = init.maxPeriods;
    this.dueDate = init.dueDate;
    this.notificationUrl = init.notificationUrl;
  }

  static fromJSON(data: JsonObject): Recurring {
    return new Recurring({
      periodicity: asOptionalString(data.periodicity),
      interval: asInteger(data.interval),
      nextPayment: asOptionalString(data.nextPayment),
      maxPeriods: asInteger(data.maxPeriods),
      dueDate: asOptionalString(data.dueDate),
      notificationUrl: asOptionalString(data.notificationUrl),
    });
  }

  toJSON(): JsonObject {
    return compact({
      periodicity: this.periodicity,
      interval: this.interval,
      nextPayment: this.nextPayment,
      maxPeriods: this.maxPeriods,
      dueDate: this.dueDate,
      notificationUrl: this.notificationUrl,
    });
  }
}

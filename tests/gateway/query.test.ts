import { describe, expect, it } from 'vitest';
import { sent } from '../helpers.js';
import { gateway } from './helpers.js';

describe('Gateway queries', () => {
  it('queries a transaction by its internal reference', async () => {
    const response = await gateway().query(230364);

    expect(sent()).toEqual({ internalReference: 230364 });
    expect(response.internalReference).toBe(230364);
    expect(response.isApproved()).toBe(true);

    expect((await gateway().query(404)).isSuccessful()).toBe(false);
  });

  it('searches the transactions by reference', async () => {
    const response = await gateway().search('ORDER_1', { currency: 'CLP', total: 15000 });

    expect(sent()).toEqual({ reference: 'ORDER_1', amount: { currency: 'CLP', total: 15000 } });
    expect(response.isSuccessful()).toBe(true);
    expect(response.transactions).toHaveLength(2);
    expect(response.lastApprovedTransaction()?.internalReference).toBe(454);

    const notFound = await gateway().search('NOT_FOUND', { currency: 'CLP', total: 15000 });
    expect(notFound.transactions).toEqual([]);
    expect(notFound.lastApprovedTransaction()).toBeUndefined();
  });

  it('always digests with sha256', async () => {
    expect((await gateway({ algorithm: 'sha1' }).query(230364)).isSuccessful()).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { AmountBase, PlacetoPayError, StatusType, TransactionAction, TransactionRequest } from '../../src/index.js';
import { placetopay, sent } from '../helpers.js';

describe('PlacetoPay transaction actions', () => {
  it('captures a preauthorization', async () => {
    const response = await placetopay().checkout(640, { currency: 'USD', total: 500 });

    expect(sent()).toEqual({ internalReference: 640, action: 'checkout', amount: { currency: 'USD', total: 500 } });
    expect(response.isApproved()).toBe(true);
    expect(response.payment?.internalReference).toBe(641);
    expect(response.payment?.authorization).toBe('550044');
  });

  it('captures a preauthorization without amount', async () => {
    await placetopay().checkout(640);

    expect(sent()).toEqual({ internalReference: 640, action: 'checkout' });
  });

  it('releases a preauthorization with a zero amount', async () => {
    await placetopay().checkout(640, new AmountBase({ currency: 'USD', total: 0 }));

    expect(sent().amount).toEqual({ currency: 'USD', total: 0 });
  });

  it('reauthorizes a preauthorization', async () => {
    const response = await placetopay().reauthorize(640, { currency: 'USD', total: 700 });

    expect(sent()).toMatchObject({ action: 'reauthorization', amount: { currency: 'USD', total: 700 } });
    expect(response.isApproved()).toBe(true);
    expect(response.payment?.amount?.to?.total).toBe(700);
  });

  it('confirms a transaction', async () => {
    const response = await placetopay().confirm(84);

    expect(sent()).toEqual({ internalReference: 84, action: 'confirm' });
    expect(response.isApproved()).toBe(true);
  });

  it('cancels a transaction', async () => {
    const response = await placetopay().cancelTransaction(84);

    expect(sent()).toEqual({ internalReference: 84, action: 'cancel' });
    expect(response.isSuccessful()).toBe(true);
    expect(response.isRejected()).toBe(true);
    expect(response.payment?.status.reason).toBe('?C');
  });

  it('accepts a TransactionRequest', async () => {
    const response = await placetopay().transaction(
      new TransactionRequest({ internalReference: 640, action: TransactionAction.CHECKOUT }),
    );

    expect(response.isApproved()).toBe(true);
  });

  it('accepts the action as text', async () => {
    await placetopay().transaction({ internalReference: 84, action: 'confirm' });

    expect(sent().action).toBe('confirm');
  });

  it('reads an error', async () => {
    const response = await placetopay().confirm(404);

    expect(response.isSuccessful()).toBe(false);
    expect(response.status.type).toBe(StatusType.FAILED);
    expect(response.status.message).toBe('No existe la transacción que busca');
    expect(response.payment).toBeUndefined();
  });

  it('rejects an unknown action', async () => {
    await expect(placetopay().transaction({ internalReference: 84, action: 'refund' as never })).rejects.toThrow(
      'Unknown transaction action refund',
    );
  });

  it('requires the internal reference and the action', async () => {
    await expect(placetopay().transaction({ action: 'confirm' } as never)).rejects.toThrow(
      'The internalReference and the action are required',
    );
  });

  it('rejects anything but a request or its object', async () => {
    await expect(placetopay().transaction([84, 'confirm'] as never)).rejects.toThrow(PlacetoPayError);
  });
});

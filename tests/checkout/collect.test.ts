import { describe, expect, it } from 'vitest';
import { PlacetoPayError, StatusType, Transaction, type CollectRequestInit, type JsonObject } from '../../src/index.js';
import { baseRequest, placetopay, sent } from '../helpers.js';

const PAYER = {
  documentType: 'CC',
  document: '1040035020',
  name: 'Cassie',
  surname: 'Walsh',
  email: 'lance04@lockman.com',
};
const TOKEN = 'cbdfb8e3304270a8ef107eeb19729f397a1fe1e045bf2e704e4f62c5242e91b6';

const collectRequest = (overrides: JsonObject) => baseRequest(overrides) as CollectRequestInit;

describe('PlacetoPay.collect()', () => {
  it('reads an approved collect', async () => {
    const response = await placetopay().collect(
      collectRequest({ payer: PAYER, instrument: { token: { token: TOKEN, installments: '3' } } }),
    );

    expect(response.isSuccessful()).toBe(true);
    expect(response.requestId).toBeDefined();
    expect(response.status.isApproved()).toBe(true);
    expect(response.lastApprovedTransaction()).toBeInstanceOf(Transaction);
  });

  it('reads a pending collect', async () => {
    const response = await placetopay().collect(
      collectRequest({ payer: PAYER, payment: { reference: 'PENDING' }, instrument: { token: { token: TOKEN } } }),
    );

    expect(response.isSuccessful()).toBe(true);
    expect(response.status.type).toBe(StatusType.PENDING);
  });

  it('rejects anything but a request or its object', async () => {
    await expect(placetopay().collect('collect' as never)).rejects.toThrow('Wrong collect request');
  });

  it('requires the payer before calling the service', async () => {
    await expect(placetopay().collect(collectRequest({ instrument: { token: { token: TOKEN } } }))).rejects.toThrow(
      new PlacetoPayError('The payer is required to collect'),
    );
  });

  it('only sends the installments when requested', async () => {
    await placetopay().collect(collectRequest({ payer: PAYER, instrument: { token: { token: TOKEN } } }));
    expect(sent().instrument).toEqual({ token: { token: TOKEN } });

    await placetopay().collect(
      collectRequest({ payer: PAYER, instrument: { token: { token: TOKEN, installments: '3' } } }),
    );
    expect(sent().instrument).toEqual({ token: { token: TOKEN, installments: 3 } });
  });

  it('sends the credit chosen from the instrument information', async () => {
    const information = await placetopay().instrumentInformation({ instrument: { token: { token: TOKEN } } });

    await placetopay().collect(
      collectRequest({
        payer: PAYER,
        instrument: { token: { token: TOKEN }, credit: information.credits[0].toCredit(6) },
      }),
    );

    expect(sent().instrument.credit).toEqual({ code: '0', type: '00', groupCode: 'C', installment: 6 });
  });

  it('sends the pocket of the card', async () => {
    await placetopay().collect(collectRequest({ payer: PAYER, instrument: { pocket: 10, token: { token: TOKEN } } }));
    expect(sent().instrument.pocket).toBe('10');

    await placetopay().collect(collectRequest({ payer: PAYER, instrument: { token: { token: TOKEN } } }));
    expect(sent().instrument).not.toHaveProperty('pocket');
  });
});

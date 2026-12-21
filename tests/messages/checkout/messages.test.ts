import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  CollectRequest,
  Instrument,
  Notification,
  Person,
  PlacetoPayError,
  RedirectResponse,
  Status,
  StatusType,
  Token,
} from '../../../src/index.js';
import { placetopay } from '../../helpers.js';
import { fixture } from '../../mocks/fixtures.js';

describe('CollectRequest', () => {
  it('reads and serializes a collect with credit', () => {
    const data = {
      locale: 'es_CO',
      payer: {
        name: 'Cassie',
        surname: 'Walsh',
        email: 'lance04@lockman.com',
        document: '1040035020',
        documentType: 'CC',
      },
      payment: {
        reference: 'TEST_20200304_202408',
        description: 'Et dolorem voluptate voluptatem porro delectus.',
        amount: { currency: 'COP', total: 143000 },
      },
      instrument: {
        token: { token: 'e317950201950c59e91b6a59b25d439888a504579715a09bc0862c76b64335d9', installments: 3 },
        credit: { code: '500', type: '02', groupCode: 'P', installment: 3 },
      },
      expiration: '2021-09-11T20:33:55+00:00',
      captureAddress: false,
      skipResult: false,
      noBuyerFill: false,
      provider: 'PROVIDER',
      metadata: { initiatorIndicator: 'AGENT' },
    };
    const request = CollectRequest.fromJSON(data);

    expect(request.instrument.credit).toMatchObject({ code: '500', type: '02', groupCode: 'P', installment: 3 });
    expect(request.instrument.toJSON()).toEqual(data.instrument);
    expect(request.toJSON()).toEqual(data);
    expect(request.provider).toBe('PROVIDER');
  });

  it('accepts instances and objects', () => {
    const request = new CollectRequest({
      instrument: new Instrument({ token: new Token({ token: 'a_token' }) }),
      provider: 'PROVIDER',
      payer: new Person({ document: '1040035000', documentType: 'CC', name: 'John' }),
      returnUrl: 'https://example.com/return',
    });
    const fromObjects = new CollectRequest({
      instrument: { token: { token: 'a_token' } },
      provider: 'PROVIDER',
      payer: { document: '1040035000', documentType: 'CC', name: 'John' },
      returnUrl: 'https://example.com/return',
      expiration: request.expiration,
    });

    expect(request.payer?.name).toBe('John');
    expect(request.instrument.token?.token).toBe('a_token');
    expect(fromObjects.toJSON()).toEqual(request.toJSON());
  });

  it('requires the payer', () => {
    expect(() => new CollectRequest({ instrument: {} })).toThrow(
      new PlacetoPayError('The payer is required to collect'),
    );
  });
});

describe('Notification', () => {
  it('reads and validates a notification', () => {
    const data = fixture('notification-it-parses-correctly-the-notification');
    const notification = Notification.fromJSON(data, '024h1IlD');

    expect(notification.isValid()).toBe(true);
    expect(notification.isApproved()).toBe(true);
    expect(notification.isRejected()).toBe(false);
    expect(notification.requestId).toBe(83);
    expect(notification.reference).toBe('TEST_20161010_213937');
    expect(notification.toJSON()).toEqual(data);
  });

  it('is read by the client with its tranKey', () => {
    const notification = placetopay({ tranKey: '024h1IlD' }).readNotification(
      fixture('notification-it-parses-a-notification-post'),
    );

    expect(notification.isValid()).toBe(true);
    expect(notification.status.type).toBe(StatusType.REJECTED);
    expect(notification.isApproved()).toBe(false);
  });

  it('validates a sha256 signature', () => {
    const data = {
      status: { status: 'APPROVED', reason: '00', message: 'Aprobada', date: '2026-11-03T14:44:03-05:00' },
      requestId: 898,
      reference: 'TEST-1793735042',
      signature: `sha256:${createHash('sha256').update('898APPROVED2026-11-03T14:44:03-05:00024h1IlD').digest('hex')}`,
    };

    expect(Notification.fromJSON(data, '024h1IlD').isValid()).toBe(true);
    expect(Notification.fromJSON(data, 'other-tran-key').isValid()).toBe(false);
  });

  it('rejects a sha256 signature without its prefix', () => {
    const data = {
      status: { status: 'APPROVED', reason: '00', message: 'Aprobada', date: '2026-11-03T14:44:03-05:00' },
      requestId: 898,
      reference: 'TEST-1793735042',
      signature: createHash('sha256').update('898APPROVED2026-11-03T14:44:03-05:00024h1IlD').digest('hex'),
    };

    expect(Notification.fromJSON(data, '024h1IlD').isValid()).toBe(false);
  });

  it('keeps the tranKey out of the JSON', () => {
    expect(JSON.stringify(Notification.fromJSON({}, 'a-secret'))).not.toContain('a-secret');
  });
});

describe('RedirectResponse', () => {
  it('reads the status as an entity or as an object', () => {
    expect(
      RedirectResponse.fromJSON({ status: Status.quick(StatusType.OK, '00'), requestId: 100 }).isSuccessful(),
    ).toBe(true);
    expect(
      RedirectResponse.fromJSON({
        requestId: '100',
        processUrl: 'http://localhost/payment/process',
        status: { status: 'OK', reason: 2, message: 'Aprobada', date: '2019-03-10T12:36:36-05:00' },
      }).requestId,
    ).toBe(100);
  });
});

import { describe, expect, it } from 'vitest';
import { StatusType, type JsonObject } from '../../src/index.js';
import { baseRequest, placetopay, settings } from '../helpers.js';
import { RestCarrierMock, digest } from '../mocks/rest-carrier-mock.js';

const TOKEN = 'faketoken12f233bd8f5d42138d681bf07ea8295429df07a4af287703e30c891';

const sentAuth = (): JsonObject => RestCarrierMock.instance().body.auth as JsonObject;

describe('Authentication with the service', () => {
  it('returns the status of a failed login', async () => {
    const response = await placetopay({ login: 'failed_login' }).request(baseRequest());

    expect(response.status.type).toBe(StatusType.FAILED);
    expect(response.isSuccessful()).toBe(false);
  });

  it('sends the additional authentication data', async () => {
    const response = await placetopay({ authAdditional: { 'testing-auth': 'ERROR-200' } }).request(baseRequest());

    expect(response.status.type).toBe(StatusType.FAILED);
    expect(response.status.reason).toBe('401');
    expect(response.status.message).toBe('Autenticación fallida 200');
  });

  it('digests the tranKey with sha256 by default', async () => {
    await placetopay().query(10012);

    expect(sentAuth().tranKey).toBe(digest('sha256', sentAuth()));
    expect(settings().algorithm).toBe('sha256');
  });

  it('digests the checkout requests with the configured algorithm', async () => {
    const client = placetopay({ algorithm: 'sha1' });

    await client.query(10012);
    expect(sentAuth().tranKey).toBe(digest('sha1', sentAuth()));

    await client.invalidateToken({ instrument: { token: { token: TOKEN } } });
    expect(sentAuth().tranKey).toBe(digest('sha1', sentAuth()));
  });

  it('always digests the gateway requests with sha256', async () => {
    const client = placetopay({ algorithm: 'sha1' });

    expect((await client.tokenInformation({ instrument: { token: { token: TOKEN } } })).isSuccessful()).toBe(true);
    expect(sentAuth().tranKey).toBe(digest('sha256', sentAuth()));

    expect((await client.instrumentInformation({ instrument: { token: { token: TOKEN } } })).isSuccessful()).toBe(true);
    expect(sentAuth().tranKey).toBe(digest('sha256', sentAuth()));
  });
});

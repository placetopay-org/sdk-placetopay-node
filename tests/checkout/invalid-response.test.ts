import { describe, expect, it } from 'vitest';
import { PlacetoPayServiceError } from '../../src/index.js';
import { placetopay } from '../helpers.js';

const clientReturning = (response: () => Response) => placetopay({ fetch: () => Promise.resolve(response()) });

describe('Invalid responses of the service', () => {
  it.each([
    ['empty body on success', () => new Response('', { status: 200 }), 'status: 200'],
    ['empty body on error', () => new Response('', { status: 400 }), 'status: 400'],
    [
      'html error page',
      () => new Response('<html>502 Bad Gateway</html>', { status: 502, headers: { 'Content-Type': 'text/html' } }),
      'status: 502',
    ],
    ['truncated payload', () => new Response('{"status":{"status":"APPRO', { status: 200 }), 'length: 26'],
    ['json null literal', () => new Response('null', { status: 200 }), 'length: 4'],
    ['json scalar', () => new Response('42', { status: 200 }), 'length: 2'],
  ])('rejects a non JSON response: %s', async (_name, response, expected) => {
    const query = clientReturning(response).query(10008);

    await expect(query).rejects.toThrow(PlacetoPayServiceError);
    await expect(clientReturning(response).query(10008)).rejects.toThrow(expected);
  });

  it('still reads a successful response', async () => {
    const body =
      '{"requestId":10008,"status":{"status":"APPROVED","reason":"00","message":"Ok","date":"2026-08-26T10:00:00-05:00"}}';
    const response = await clientReturning(() => new Response(body, { status: 200 })).query(10008);

    expect(response.requestId).toBe(10008);
    expect(response.isSuccessful()).toBe(true);
  });

  it('still reads a business error with an error status code', async () => {
    const body =
      '{"status":{"status":"FAILED","reason":"request_not_valid","message":"La moneda proporcionada es invalida","date":"2026-08-26T10:00:00-05:00"}}';
    const response = await clientReturning(() => new Response(body, { status: 400 })).query(10008);

    expect(response.isSuccessful()).toBe(false);
    expect(response.status.reason).toBe('request_not_valid');
    expect(response.status.message).toBe('La moneda proporcionada es invalida');
  });
});

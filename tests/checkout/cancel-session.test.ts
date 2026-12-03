import { describe, expect, it } from 'vitest';
import { RedirectInformation, StatusType } from '../../src/index.js';
import { placetopay } from '../helpers.js';

describe('PlacetoPay.cancelSession()', () => {
  it('cancels a session', async () => {
    const response = await placetopay().cancelSession(10012);

    expect(response.isSuccessful()).toBe(true);
    expect(response.status.type).toBe(StatusType.OK);
    expect(response.session).toBeInstanceOf(RedirectInformation);
    expect(response.session?.requestId).toBe(10012);
    expect(response.session?.status.type).toBe(StatusType.REJECTED);
    expect(response.session?.status.reason).toBe('MC');
    expect(response.session?.request?.payment?.reference).toBe('Ord1001');
    expect(response.toJSON().session.requestId).toBe(10012);
  });

  it('reads an error', async () => {
    const response = await placetopay().cancelSession(99999);

    expect(response.isSuccessful()).toBe(false);
    expect(response.status.type).toBe(StatusType.FAILED);
    expect(response.session).toBeUndefined();
  });
});

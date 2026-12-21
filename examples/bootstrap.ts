/**
 * Single point to create the PlacetoPay (Checkout) and Gateway clients of the examples, with the credentials
 * of the .env file (see .env.example).
 */
import { Gateway, PlacetoPay } from '@placetopay/sdk-placetopay-node';

export const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function env(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Set ${name} on the .env file, see .env.example`);
  }

  return value;
}

/**
 * Random reference for the tests.
 */
export function reference(prefix = 'TEST'): string {
  return `${prefix}_${Date.now()}`;
}

/**
 * The date of some hours from now, as the ISO 8601 that the service expects.
 */
export function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 3_600_000).toISOString();
}

export function placetopay(): PlacetoPay {
  return new PlacetoPay({
    login: env('P2P_LOGIN'),
    tranKey: env('P2P_TRANKEY'),
    baseUrl: env('P2P_URL'),
  });
}

/**
 * Uses the credentials and url of a site enabled for the Gateway API.
 */
export function gateway(): Gateway {
  return new Gateway({
    login: env('P2P_GATEWAY_LOGIN'),
    tranKey: env('P2P_GATEWAY_TRANKEY'),
    baseUrl: env('P2P_GATEWAY_URL'),
  });
}

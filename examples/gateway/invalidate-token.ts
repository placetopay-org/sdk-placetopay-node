/**
 * Invalidates a token so it can no longer be used, for example when the customer removes the card.
 */
import { gateway } from '../bootstrap.ts';

// Replace it with the token returned by tokenize.ts
const token = 'e07ca9986cf0ecac8a557322ab4c4fe0e2c8d9cbab4f1ab4a0d4c5b5f4c1e6d7';

// The subtoken works too: { subtoken }
const response = await gateway().invalidateToken({ instrument: { token: { token } } });

if (response.isSuccessful()) {
  console.log('TOKEN INVALIDATED');
} else {
  // FAILED when the token does not exist
  console.log(response.status.message);
}

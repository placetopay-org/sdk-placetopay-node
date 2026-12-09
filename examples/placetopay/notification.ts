/**
 * Receives the notifications that PlacetoPay sends to the notificationUrl when a session changes its status.
 * Starts a server on http://localhost:3000, with a framework (Express, Fastify...) just pass the JSON body
 * to readNotification().
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { text } from 'node:stream/consumers';
import { placetopay } from '../bootstrap.ts';

const client = placetopay();

async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
  try {
    const notification = client.readNotification(JSON.parse(await text(request)));

    // Check that the signature is valid before trusting it
    if (!notification.isValid()) {
      response.writeHead(400).end();
      return;
    }

    if (notification.isApproved()) {
      // Release the product of the order with notification.reference
    } else {
      // Reject the order
    }

    response.writeHead(200).end();
  } catch {
    response.writeHead(400).end();
  }
}

createServer((request, response) => void handle(request, response)).listen(3000, () => {
  console.log('Waiting for notifications on http://localhost:3000');
});

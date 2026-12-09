# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

First version, ported from the [PHP SDK](https://github.com/placetopay-org/sdk-placetopay-php) with the conventions of
Node.js. Requires Node.js 24 or higher, written in TypeScript and published as ES modules and CommonJS.

### Added

- `PlacetoPay` client for the Checkout API:
  - `request()`, `query()` and `cancelSession()` of the sessions, with `type` `checkin` for the preauthorizations.
  - `collect()` to charge a token without redirection.
  - `reverse()`, with an optional amount for a partial refund.
  - `transaction()` with the `TransactionAction` actions and the shortcuts `checkout()`, `reauthorize()`, `confirm()` and
    `cancelTransaction()`.
  - `invalidateToken()`, `instrumentInformation()` and `tokenInformation()`.
  - `readNotification()`, `Notification.isValid()` validates the sha1 and the `sha256:` signatures.
- `Gateway` client for the Gateway API, always digesting with sha256:
  - `information()` and `interests()`, credits, installments and their value for a card number or a token, also for
    each agreement of a mall (`dispersions`).
  - `process()` charges a card or a token without redirection, with `action` `checkin` to hold the funds and
    `dispersions` or `payment.dispersion` to split it.
  - `tokenize()` and `invalidateToken()`.
  - `query()` and `search()`.
  - `transaction()` with the `GatewayAction` actions and the shortcuts `reverse()`, `refund()`, `checkout()`,
    `reauthorize()`, `confirm()` and `cancel()`, that take `{ amount, authorization }`.
- Requests and responses as classes with `fromJSON()` and `toJSON()`, the clients also take plain objects.
- `StatusType`, `DocumentType`, `TransactionAction` and `GatewayAction` constants with their union types.
- `PlacetoPayError` and `PlacetoPayServiceError` errors, with their `code`.
- `algorithm`, `timeout`, `headers`, `authAdditional`, `fetch` and `logger` options. The logger masks the card number,
  cvv, pin, otp and password.
- Examples in TypeScript for each operation, run directly with Node.js.

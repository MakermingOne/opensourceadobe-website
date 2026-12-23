# Tool submissions and sponsorships

This independent Worker serves the same-origin `/partners/` area. The main site links to the form, pricing and refund terms. Its configured guides mount the optional card renderer. The API returns no cards until a placement has a verified payment and an active display period.

## Local development

Use Node 24 or newer from this directory.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
node local.mjs example 8798
```

Open [the form](http://127.0.0.1:8798/partners/) and [the review queue](http://127.0.0.1:8798/partners/admin/) in the same browser. The loopback demo uses SQLite, synthetic receipts and simulated refunds. It sends no email and makes no payment requests. Use sample data only. The application link is private.

## Integration

Run `node site.mjs check directory` to inspect the public placement map. Regenerate settings per host. Test and production each need independent databases, owner sessions, signing keys, verified sender addresses and provider credentials. Use the migrations in order. The neutral Wrangler template disables payments. No deployment credentials are distributed.

Render `<div data-sponsor-slot><script defer src="/partners/embed.js"></script></div>` on the configured pages only. On client-side navigation, dispatch `partner-dispose` on the mount before removal. Preserve the Sponsored label, separate editorial suggestions and use qualified links. The host provides its own analytics preferences and page tracking.

A checkout URL or successful redirect alone grants no placement. The handler verifies the provider signature, reads the order and checks the application, product, amount, currency, environment and payment status. Reversals suspend display. Inspect payments flagged for attention with the provider before any intervention. Withdrawal stops display and does not itself refund a purchase.

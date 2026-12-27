# ArtDeco order automation

The Pages app works without the separate scheduled Worker. Staff can download the RFQ from cart orders. A TKN drawing brief is available after payment. The production sheet requires an approved revision. A download does not authorize a booking or a production run.

## Integration boundary

The interfaces below belong to ArtDeco. They are not published Epoint, ATB, carrier or TKN endpoints. There are no live provider adapters in this release. Leave the scheduled worker undeployed until the adapters have passed sandbox acceptance.

Use three private Cloudflare service bindings in the separate worker configuration. Each adapter maps the ArtDeco envelope to a provider API. Keep merchant credentials in that adapter's secrets. Use an isolated staging D1 database for testing. Do not send customer information to testing services. Use a test mailbox.

Every call is a JSON POST to the service binding at /ACTION with id, ref, seq and action. The adapter must echo id and ref. HTTP 200 with matching completed data advances one step. Return 202 while pending. The id is the Idempotency-Key. Enforce it durably for all side effects, including retries after timeouts. Never use browser redirects as payment confirmation. Amounts are integer minor units of the order currency.

| Binding | Action | Required result |
|---|---|---|
| TKN_ADAPTER | packing | approved, currency, approved retail total including options, crates with lengthMm, widthMm, heightMm, grossKg |
| FREIGHT_ADAPTER | rate | guaranteed, currency, reference, expires (Unix seconds), freight, other (all remaining charges) |
| PAYMENT_ADAPTER | checkout | invoice, currency, amount, url, expires (Unix seconds) |
| PAYMENT_ADAPTER | status | invoice, currency, amount, status captured, unique receipt after merchant and order verification |
| TKN_ADAPTER | drawing | reviewed, version, fresh customer-restricted HTTPS url |
| TKN_ADAPTER | produce | accepted, version and durable workId for the approved drawing |
| TKN_ADAPTER | ready | workId and ready |
| FREIGHT_ADAPTER | dispatch | confirmed rate, collected, carrier, tracking |
| FREIGHT_ADAPTER | track | tracking and delivered |

Set PAYMENT_HOSTS to the approved hosted checkout hostnames in the Worker and Pages. Confirm USD and CAD processing and settlement, limits, refunds and reconciliation with the provider. Do not map these amounts to AZN. For split payments, the first payment is rounded up to the nearest cent and the remaining balance is due before dispatch.

Require the carrier to confirm the final street address, import terms, unloading and quote validity before accepting a booking. Missing phone or address blocks dispatch. TKN must verify engineering feasibility and have revision-specific access controls. The adapter must reject cancelled or superseded releases before commitment and reconcile pending work with manual operations.

## Operations

Run node test-automation.mjs and node test-account.mjs. After the site build, run node test-checkout.cjs with Playwright installed. For a staging deployment, supply RESEND_API_KEY, FROM_EMAIL, AUTOMATION_FROM (UTC Unix seconds), approved PAYMENT_HOSTS and the three bindings. The default configuration has no bindings to partners. Enable AUTOMATION_ENABLED only for new orders after testing. TKN_RELEASE and FREIGHT_RELEASE are separate opt-ins for external commitments. The worker polls five orders per minute. Review adapter exceptions, aged jobs and delivery failures. Turn off the release switches and reconcile existing provider work before switching to manual operations.

## Factory portal (Pages, independent of the scheduled Worker)

The owner can enable automatic invitations in orders-admin by saving a verified TKN mailbox. Leave empty to disable future invitations. Existing invitations can be revoked individually. For paid cart orders the first payment confirmation triggers the invitation. Check the active recipient in each order and reissue a failed or expired invitation manually. Revisions and approvals rotate the 30-day private per-order link. Treat this link as a credential. Do not use the portal and a factory service adapter for the same orders.

The factory submits reviewed PDFs up to 1.8 MB, records production against the approved version and provides packing information before the balance or dispatch. PDFs use a lazily created kit_pdf D1 table. Files persist with the order. Keep access limited to trusted staff and verified partners. Use the manual admin workflow for exceptions. The portal does not operate machinery or connect to a factory ERP.

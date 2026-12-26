# Green Heaven Nursery

Online nursery storefront for Green Heaven Nursery, built with React, TypeScript, Vite and Firebase.

## Local development

```bash
npm install
npm run dev
```

Create a local environment file from `.env.example` and configure the values required by the Firebase and Razorpay code in this branch. Never commit real credentials.

## Build checks

```bash
npm run lint
npm run build
```

The production build runs TypeScript checking followed by the Vite build.

## Razorpay / Magic Checkout

This branch contains the Magic Checkout client integration and server API routes. Razorpay credentials must be configured as server-side Vercel environment variables:

- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET` (when webhook signature verification is enabled)

Do not add a `VITE_` prefix to secret values. Do not paste credentials into GitHub issues, pull-request comments, chat, or source files.

Configure the Magic Checkout Shipping Info URL in the Razorpay Dashboard to the deployed production endpoint:

`https://YOUR_PRODUCTION_DOMAIN/api/razorpay/shipping-info`

Do not configure this to a Preview deployment for live customer payments.

## Delivery limitations in the current shipping branch

- Nagaon local delivery and India Post parcel checkout are separate options.
- The India Post option currently validates the six-digit Indian PIN format only. It does not perform a live India Post pincode/serviceability lookup.
- Live-plant acceptance, packing rules, actual postage and destination availability must be confirmed with India Post before dispatch.
- The displayed ₹80 amount is a provisional customer shipping estimate, not an official India Post quote.
- COD is disabled in the checkout implementation. Confirm COD is also disabled in the Razorpay Dashboard/account settings.

## Production readiness — not yet approved

The shipping/Magic Checkout work is in an open draft pull request and its Vercel deployment is a Preview, not the production site. Do not merge or collect live customer payments until all of the following are completed:

1. Configure and verify the production Razorpay keys and Magic Checkout Shipping Info URL in Vercel/Razorpay.
2. Confirm India Post accepts the nursery's live plants and packaging, and verify destination serviceability and the final postage for each parcel.
3. Test the complete prepaid flow in Razorpay Test Mode, including address/shipping selection, payment verification, webhook delivery, retries and order persistence.
4. Replace or harden the in-memory payment/idempotency ledger with durable storage and test duplicate webhook/payment events across serverless invocations.
5. Confirm the production deployment and smoke-test the live storefront before announcing launch.

## Store routes

The storefront uses hash-based routes for the home page, search, product pages, cart, checkout, orders, order tracking and seller dashboard.

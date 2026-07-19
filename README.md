# ZYNX MC Webstore

ZYNX MC is a production-ready, responsive Minecraft webstore for ranks, crate keys, and coin bundles. It includes a cinematic black-and-purple storefront, secure UPI order capture, private payment-proof uploads, player support, and an authenticated order-management console.

## Technology

- Semantic HTML, modern CSS, and vanilla JavaScript
- Netlify Functions for validated server-side APIs
- Netlify Database with Drizzle ORM for order records
- Netlify Blobs for private payment screenshots
- Netlify Identity for role-protected administration
- Netlify Forms for support requests

The repository includes Firebase-named compatibility modules because those paths were part of the original specification. The production implementation uses Netlify-native services so persistent data and authentication remain integrated with the deployment platform and no database credentials are exposed to browsers.

## Local Development

1. Install dependencies with `npm install`.
2. Link the project to its Netlify site if it is not already linked.
3. Set `ZYNX_UPI_ID` and `ZYNX_UPI_NAME` in the Netlify environment.
4. Start local emulation with `netlify dev --port 8889`.
5. Open `http://localhost:8889`.

Netlify Database is provisioned automatically and applies the migration in `netlify/database/migrations` during deployment.

## Payment Setup

`ZYNX_UPI_ID` is required to enable checkout. `ZYNX_UPI_NAME` controls the merchant name encoded in the generated payment QR. If the UPI ID is not configured, checkout remains safely disabled rather than accepting unverifiable payments.

## First Administrator

1. Open Identity in the Netlify project dashboard.
2. Invite the administrator email address.
3. After the invitation is accepted, open that user and add the `admin` role.
4. Sign in at `/admin/login.html`.

Administrator routes and APIs verify the server-controlled `admin` role. The console refreshes order data every eight seconds and supports approval, rejection, deletion, revenue summaries, and private screenshot viewing.

## Deployment

Deploy the repository directly to Netlify. The publish directory is the repository root, functions are in `netlify/functions`, and the database migration is applied automatically. Netlify Forms and Netlify Identity are enabled for the linked site.

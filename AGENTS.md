# ZYNX MC Project Guide

## Architecture

This is a static HTML/CSS/vanilla JavaScript storefront backed by Netlify platform services. Public pages call Netlify Functions under `/api`. Functions validate product prices server-side, store structured orders in Netlify Database, and place payment screenshots in a private Netlify Blobs store. Administrator sessions use Netlify Identity and require the server-controlled `admin` role.

## Key Directories

- `pages/`: storefront, checkout, support, FAQ, and legal pages
- `admin/`: login, overview, and order-management pages
- `css/`: shared public styles, responsive rules, and admin styles
- `js/`: public interactions, checkout submission, and admin behavior
- `netlify/functions/`: payment configuration, order CRUD, and private screenshot APIs
- `db/`: Drizzle schema and Netlify Database client
- `netlify/database/migrations/`: generated database migrations
- `assets/`: local image and icon assets
- `firebase/`: compatibility module retained for the requested project shape

## Conventions

- Keep the browser application framework-free and progressively enhanced.
- Keep product IDs, names, and prices synchronized between `js/checkout.js` and `netlify/functions/_shared.ts`; the function values are authoritative.
- Validate all order input again in Netlify Functions. Never trust browser prices or status values.
- Store relational records in Netlify Database and binary uploads in Netlify Blobs.
- Require the `admin` Identity role for every administrative API, not only for admin pages.
- Use CSS custom properties from `css/style.css` and preserve the black, purple, glassmorphism visual system.
- Generate a new migration with `npm run db:generate` after every schema change.

## Configuration

Checkout reads `ZYNX_UPI_ID` and `ZYNX_UPI_NAME` from the server environment. Do not hardcode payment identifiers or credentials. The first administrator must be invited in Netlify Identity and assigned the `admin` role through the Netlify dashboard.

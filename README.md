# HomeShop

HomeShop is a responsive grocery storefront built with React, Vite, Express and the MongoDB driver. The starting point was the public HomeShop repository at commit `9d770e9`. It used React Router and a static catalog with client-side shopping forms. This version carries over all 109 catalog entries and optimizes their original images as WebP. It includes a new storefront, customer accounts, persistent orders, an admin dashboard and a delivery partner dashboard.

## Project layout

| Path | Responsibility |
| --- | --- |
| `client/` | React and Vite package. The source is organized into reusable components, pages, layouts, centralized routes, shared store state, hooks, services, styles, constants and utilities. |
| `server/` | Express package. `server.js` starts the process and opens storage. `app.js` assembles middleware and routes. Routes connect to domain controllers, services, validators and the persistence model. |
| `server/seed/catalog.json` | Read-only catalog seed used to initialize an empty Atlas database. Static product URLs still resolve to files in `client/public/`. |
| `server/tests/` | API, payment contract and Chromium storefront tests. |
| `PROJECT_TREE.md` | Complete source and asset tree for this release. |

[TripMingle's public source at commit 4c7c561](https://github.com/adityagupta0511/TripMingle-Tour-Travel/tree/4c7c561f076296427ab861afcbefd2148258ac2a) uses `client/` and `server/`, a central React router and feature folders, plus Express route, controller and model modules. HomeShop follows that separation with the requested `client/` and `server/` names. The uploaded TripMingle archive exceeded the transfer limit, so the public source tree and representative modules were used as the reference.

HomeShop keeps ES modules, its existing MongoDB driver and revision-checked store document, and its HTTP-only session cookies. Catalog entries, order snapshots, account addresses and sessions retain their existing relationships. A collection-by-collection Mongoose migration or JWT switch would change the storage or authentication contract. Cloudinary and upload middleware have no role in the existing HomeShop asset pipeline. Ratings and WebSockets are outside this migration.

## Run locally

Use Node.js 22.13 or newer. Run commands from the project root.

```sh
npm ci
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Start the API and Vite in separate terminals.

```sh
# Terminal 1
npm run dev:server

# Terminal 2
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to the API at http://127.0.0.1:3001. Set `HOMESHOP_API_PROXY_TARGET` in `client/.env` if your API listens elsewhere. Keep secrets in `server/.env`.

To build and run a single same-origin server:

```sh
npm run build
npm start
```

With the example configuration this serves the built frontend at http://localhost:3001. Set `APP_ORIGIN` to the URL you use to open the app when testing OAuth or email links. The root scripts honor a legacy root `.env`, with settings in `server/.env` taking precedence. Use the same Atlas database name to retain existing records. A new database receives the bundled catalog on its first successful connection. The server verifies Atlas connectivity and store write access before opening its HTTP port.

To provision staff, set a unique email and strong password for each admin or courier in `server/.env` before starting. The server creates each initial staff account once.

## Connect to MongoDB Atlas

1. Create or select a cluster in Atlas. Under **Database Access**, create a database user with `readWrite` on the database you intend to use. An Atlas dashboard login and a database user are separate credentials.
2. Under **Network Access**, add the outbound IP address of the machine running Express. For a local application use your current public IP. For a hosted application use its stable egress IP or your configured Atlas private connection.
3. In the cluster's **Connect → Drivers** dialog, select the Node.js driver and copy the `mongodb+srv://` Atlas URI. Replace the username and password placeholders with the database user's credentials. Percent-encode reserved URI characters in the username or password. Keep the URI on the backend.
4. Set these values in `server/.env` and restart the backend. A normal Atlas SRV URI uses a host ending in `.mongodb.net`.

   ```dotenv
   MONGODB_URI=mongodb+srv://homeshop_app:ENCODED_PASSWORD@YOUR_CLUSTER.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DATABASE=homeshop
   ```

5. Start the API with `npm run dev:server` and the UI with `npm run dev`. Confirm that the terminal prints `MongoDB Atlas connected. Database: homeshop` before `HomeShop listening on 3001`. On startup failure, check the URI, cluster state, database-user permissions and network allowlist. The API remains offline until the configured database is reachable.

### Verify a real write

Create a fresh account in HomeShop, add one item to its cart, favorite it, and place a cash-on-delivery order. Close and reopen the app, then sign in again. The wishlist and order should still be present, and the purchased quantity should be deducted from the saved basket. A browser session cookie identifies the customer or guest basket, while MongoDB stores its contents.

In **Atlas → Data Explorer** or **Browse Collections**, open `homeshop → store` and filter for `{ "_id": "main" }`. Check that `users` contains the new account and its `favorites` and `cart`, `orders` contains the new order, and `products` reflects the inventory change. Categories are stored as product category fields. Razorpay identifiers and payment state are attached to their orders. Guest baskets under `guestBaskets` expire after 30 days of inactivity. Expired records are pruned during guest updates. Active guest baskets merge into the account on sign-in. Favorites and carts left by the previous version in the browser are imported on the first successful basket load. Browser storage still holds display preferences such as recent searches and saved location.

- [Atlas driver connection instructions](https://www.mongodb.com/docs/atlas/driver-connection/)
- [Atlas IP access list](https://www.mongodb.com/docs/atlas/security/add-ip-address-to-list/)
- [Atlas database users](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/)
- [Atlas Data Explorer](https://www.mongodb.com/docs/atlas/atlas-ui/databases/)

## Storage model and migration

This release retains the existing `store` document and revision-checked writes. Stock changes, order creation and cart consumption can still commit in one write. Signed-in carts and wishlists are embedded in each user, while guest baskets live in the same store document. The catalog JSON in `server/seed/` is read-only initialization data. Application writes go to Atlas.

Separate indexed collections are appropriate as order history, guest carts, or traffic grow. MongoDB's 16 MiB BSON document limit, per-document write contention and full-document reads make the current model a poor fit for a high-volume storefront. A future migration should begin with `users`, `products`, `orders`, `sessions`, `guestBaskets`, and `supportRequests`. Keep historical prices and payment details in each order, add unique indexes on stable IDs and email, index orders by customer and date, and use TTL indexes for expiring sessions and guest baskets. Use a MongoDB transaction for inventory, checkout and cart updates. Before cutover, back up the store, stage and dry-run the conversion, compare counts and references, test payment and order idempotency, and pause writes for the final export and import. Reconcile any post-cutover writes before rolling back.

If another copy of HomeShop still has a legacy `store.json` or `preview.json`, retain it privately and migrate before first starting the new app on the target database. Stop writes to the old application before taking the final snapshot. Run a dry run locally and check the counts:

```sh
npm run db:import -- /path/to/store.json
```

Point `server/.env` at an **unused** Atlas database and apply the import:

```sh
npm run db:import -- /path/to/store.json --apply
```

The import refuses to replace any initialized HomeShop store, including a catalog-only store. Verify record counts, existing credentials, inventory and order history in the staged database before switching environments. Retain the backup until the migration is accepted. If the target already has real data, stage and reconcile the two sources before cutover.

## Integrations

| Service | Environment variables and behavior |
| --- | --- |
| Razorpay | Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Start with a test-mode key pair and enable automatic capture. Online checkout creates an order server-side, verifies the signature and confirms the captured amount and currency. A customer can resume payment or check a captured payment from My orders. |
| Google Maps | Set `GOOGLE_MAPS_EMBED_KEY`. Restrict the browser key to the Maps Embed API and your deployment's referrer. Courier coordinates come from a browser with geolocation permission while sharing an assigned active delivery. Customers receive updates during 15-second refreshes and can also open a map link. |
| Google Places and geocoding | Set `GOOGLE_PLACES_KEY` and `GOOGLE_GEOCODING_KEY` on the server. Set `DELIVERY_PINS` or configure serviceability zones from the admin dashboard. |
| Google OAuth | Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `APP_ORIGIN`. Register the exact redirect URL `${APP_ORIGIN}/api/auth/google/callback`. Existing password accounts keep their current sign-in method. |
| SMTP | Set `SMTP_URL`, `MAIL_FROM` and `APP_ORIGIN` to enable password recovery and email verification. Verification is initiated from the account page. Contact form messages are stored for admins in the dashboard. |

For a hosted deployment, run `npm ci` and `npm run build`. Set `NODE_ENV=production`, `MONGODB_URI`, `PORT` and your public HTTPS `APP_ORIGIN`, then run `npm start`. Configure `TRUST_PROXY=1` only for a deployment with one trusted reverse proxy. The Express server serves the built site and API from the same origin.

## API

Mutation endpoints accept JSON. Account and staff routes use an HTTP-only session cookie.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/products`, `GET /api/config` | Browse the catalog and see which integrations are configured |
| `POST /api/register`, `POST /api/login`, `POST /api/logout` | Manage a customer session |
| `GET /api/me`, `PATCH /api/me` | Read or update the signed-in account |
| `GET /api/auth/google`, `GET /api/auth/google/callback` | Google account login |
| `POST /api/forgot-password`, `POST /api/reset-password` | Initiate or complete password recovery |
| `POST /api/send-verification`, `POST /api/verify-email` | Initiate or complete email verification |
| `POST /api/addresses`, `DELETE /api/addresses/:id` | Manage saved addresses |
| `PUT /api/favorites` | Save a list of catalog IDs |
| `POST /api/orders`, `GET /api/orders` | Place an order or list accessible orders |
| `GET /api/orders/:id/payment`, `POST /api/orders/:id/payment`, `POST /api/orders/:id/reconcile` | Resume, confirm, or check an online payment |
| `PATCH /api/orders/:id` | Assign a courier or update order status and live location |
| `GET /api/admin`, `POST /api/admin/products`, `PATCH /api/admin/products/:id` | Admin inventory, customers and contact messages |
| `POST /api/contact`, `PATCH /api/admin/tickets/:id` | Submit and manage support requests |
| `GET /api/shopping`, `POST /api/notifications/read` | Account shopping data and notification state |
| `POST /api/lists`, `PUT /api/lists/:id`, `DELETE /api/lists/:id` | Manage grocery lists |
| `GET /api/delivery/:pin`, `GET /api/places`, `GET /api/places/:id`, `GET /api/geocode` | Check serviceability and use configured location providers |
| `GET /api/discovery`, `POST /api/discovery/search` | Read aggregate shopping signals and record matching catalog searches |
| `POST /api/cart/session`, `PATCH /api/cart`, `POST /api/cart/quote` | Load a guest or account basket, apply changes and quote stock, coupons and totals |
| `POST /api/orders/:id/cancel`, `GET /api/orders/:id/invoice` | Cancel an eligible order or download its invoice |
| `GET /api/admin/shopping`, `PUT /api/admin/coupons`, `PUT /api/admin/delivery` | Manage coupons and delivery settings |

An order request has a unique `requestId`, product IDs and quantities, a delivery address, payment method and optional coupon. Prices, delivery charges, discounts and inventory are checked on the server. Retrying the same request ID returns the original order.

## Verification and release scope

Run `npm run build` and `npx playwright install chromium`, then set `TEST_MONGODB_URI` to a disposable MongoDB instance and run `npm test`. The tests create and drop randomized test databases. A local MongoDB instance is accepted only by the test fixture. Set `CHROMIUM_PATH` to use a preinstalled Chromium. The suite uses real MongoDB writes and an offline Razorpay contract test. It covers catalog import, authentication and authorization, saved addresses, favorites, server-calculated totals, inventory, duplicate checkout requests, courier assignment and location access. A Chromium test covers desktop and mobile rendering, search, favorites, account creation and checkout.

The hosted storefront requires its own Atlas credentials and Network Access configuration. Live Razorpay, Google and SMTP flows require provider credentials. The offline payment test verifies order creation, signature checks and captured payment confirmation with a controlled gateway response.

This version targets a working portfolio deployment. The MongoDB adapter keeps application state in a single document with revision-checked writes. A larger store should use separate collections and indexed queries. Online orders hold inventory while awaiting payment and support manual reconciliation. Automated payment webhooks, payment expiry, automatic refunds and multi-site dispatch are outside this release. Admins can create catalog entries using existing catalog images, adjust price and stock, and archive or restore products.

## Order history and payment verification

Run `npm ci`, copy `server/.env.example` to `server/.env`, set `MONGODB_URI` to an Atlas driver connection string and `MONGODB_DATABASE=homeshop`, then run `npm run build` and `npm start`. Open http://localhost:3001. Existing data continues to use `store` with `_id: "main"`. No migration is needed.

- Place a COD order, open My orders, and search by product or order ID. Open details, download the PDF, reorder and check the cart at current prices. Cancel an unassigned confirmed order, then refresh. Verify that the reserved stock returns once.
- Deliver a COD order through the staff dashboard. COD stays pending until an authorized staff member explicitly records cash collection.
- To enable test payments, set `RAZORPAY_MODE=test`, `RAZORPAY_KEY_ID=rzp_test_REPLACE_ME`, `RAZORPAY_KEY_SECRET=REPLACE_ME` and `RAZORPAY_WEBHOOK_SECRET=REPLACE_ME` in `server/.env`. Use Razorpay Standard Checkout in Test Mode and configure automatic capture. Enabled UPI apps and flows depend on the merchant, device and Razorpay availability.
- Configure a reachable HTTPS staging endpoint at `/api/webhooks/razorpay`, with a matching webhook secret. Subscribe to `payment.captured`, `order.paid`, `payment.failed` and `refund.processed`. Check success, dismissal, retry, reconciliation and a test refund. When support completes a refund in Razorpay, the signed processed event updates the order. An early, unassigned order becomes cancellable once the full refund is recorded.
- A pending Razorpay order can still capture through another Checkout window. Failed or abandoned attempts therefore keep the reservation while payment is possible. Review long-open attempts in Razorpay and reconcile from My Orders before inventory adjustment. A provider creation timeout is recovered by its receipt. If there is no match, support must resolve it rather than creating a second potentially payable gateway order.
- If secrets were previously committed or shared, rotate the Atlas database user's password and Razorpay API and webhook secrets at their providers. Update server configuration and the webhook dashboard, restart, and verify with Test Mode. Review upstream Git history separately if the repository retains history older than the uploaded snapshot.

For automated tests use an isolated MongoDB server:
```sh
npm run build
TEST_MONGODB_URI='<disposable-mongodb-uri>' CHROMIUM_PATH='/path/to/chromium' npm run test --workspace server
```

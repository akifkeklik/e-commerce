<div align="center">

# Mercato — full-stack e-commerce

**A Next.js storefront on a Spring Boot API: catalogue, cart, discount codes, orders with row-locked stock,
payments with refunds and moderated reviews — designed and tested as one product.**

**[▶ Live storefront](https://e-commerce-pi-ten-60.vercel.app)** · **[API docs (Swagger UI)](https://ecommerce-backend-api-rxk3.onrender.com/swagger-ui.html)** · demo login: `demo` / `Demo1234!`

[![Backend CI](https://github.com/akifkeklik/e-commerce/actions/workflows/backend.yml/badge.svg)](https://github.com/akifkeklik/e-commerce/actions/workflows/backend.yml)
[![Frontend CI](https://github.com/akifkeklik/e-commerce/actions/workflows/frontend.yml/badge.svg)](https://github.com/akifkeklik/e-commerce/actions/workflows/frontend.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Java](https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5-6DB33F?logo=spring-boot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)

<a href="https://e-commerce-pi-ten-60.vercel.app"><img src="docs/screenshots/home.jpg" alt="Mercato home page" width="880"></a>

</div>

The interesting part is not the CRUD but what happens when money and stock are involved: two customers buying the
last item, a discount code with one use left, a payment that is declined and retried, an order cancelled after it
was paid. Each of these has a rule in the API, a screen in the storefront, and a test.

**Try it:** open the [storefront](https://e-commerce-pi-ten-60.vercel.app), press **Continue with the demo account**, add something to the cart and check out
with `WELCOME10`. Pick the *declined* test card to see a failed payment, retry it from the order page, then cancel
the order and watch the payment turn into a refund.

## Screenshots

| Product | Checkout |
|---|---|
| <img src="docs/screenshots/product.jpg" alt="Product page" width="430"> | <img src="docs/screenshots/checkout.jpg" alt="Checkout with simulated test cards" width="430"> |
| **Order confirmation** | **Store admin** |
| <img src="docs/screenshots/order.jpg" alt="Order page with progress and payment" width="430"> | <img src="docs/screenshots/admin.jpg" alt="Admin back office" width="430"> |
| **Dark mode** | **Shop** |
| <img src="docs/screenshots/product-dark.jpg" alt="Product page in dark mode" width="430"> | <img src="docs/screenshots/catalog.jpg" alt="Catalogue with category filter" width="430"> |

## Architecture

```mermaid
flowchart LR
    B["Browser"] -->|"pages, /api/v1/*<br/>httpOnly session cookies"| W
    subgraph W["Next.js 16 on Vercel"]
        RSC["Server Components<br/>cached catalogue ('use cache')"]
        BFF["BFF route handlers<br/>/api/session · /api/v1/*"]
    end
    RSC -->|"server-side fetch"| API
    BFF -->|"Bearer JWT, refresh on expiry"| API
    subgraph API["Spring Boot 3.5 on Render"]
        CTRL["REST /api/v1"] --> SVC["Services<br/>orders · discounts · payments · reviews"]
        SVC --> PORT["PaymentGateway port"]
    end
    SVC --> DB[("PostgreSQL 16 on Neon<br/>Flyway")]
    PORT -.-> SIM["Simulated provider"]
```

| Decision | Why |
|---|---|
| **Backend-for-frontend proxy** | The browser only talks to the storefront's own origin. `/api/v1/*` is forwarded to the API with the access token from an **httpOnly** cookie, so no token is ever readable by JavaScript, and there is no CORS to configure. Expired access tokens are refreshed transparently (the API rotates refresh tokens). Cross-site writes are refused. |
| **Cached catalogue** | Product and category pages are Server Components with `'use cache'`; they render from Vercel's cache even while the free-tier API sleeps, and catalogue writes made through the BFF revalidate them. A failed read is never cached and shows a "store is waking up" state with a retry. |
| **One contract** | Frontend types are generated from the API's OpenAPI document (`npm run api:types`). CI fails if the committed types drift from the contract, and a backend test fails if two DTOs collapse into one schema name. |
| **Server state in one place** | TanStack Query for everything the user changes (cart, orders, reviews, admin), with query keys in one module. No global client store. |
| **Feature modules** | `src/features/<auth, catalog, cart, checkout, orders, reviews, account, admin>` each own their hooks, components and schemas; `src/shared` holds the API client, design tokens and UI primitives; `src/app` only composes routes. |

## What it does

| Area | Storefront | API |
|---|---|---|
| **Auth** | Sign in, register, one-click demo account, profile. Route guard for cart, checkout, account and admin. | Register, login, refresh-token rotation, logout. A refresh token cannot call the API. Missing or invalid token → 401, wrong role → 403. |
| **Catalogue** | Home, category filters, search, sort, pagination, product pages with stock state and ratings. | Products, categories, search; sorting limited to known fields; draft and published states. |
| **Cart** | Server-side cart with quantity limits from live stock. | One cart per customer (guest carts by session exist in the API). |
| **Checkout** | Address form validated with the API's rules, discount codes, three simulated test cards. | Stock reserved under a row lock, so the last unit cannot be sold twice. |
| **Discount codes** | `WELCOME10`, `SAVE25` shown at checkout; errors shown on the field. | Percentage and fixed amount, validity window, usage limits, minimum amount, scope. The code row is locked at checkout. |
| **Payments** | Pay, see a decline, retry from the order page. | Declined → 402, retry allowed, never charged twice. Cancelling a paid order refunds it. |
| **Orders** | History, progress tracker, payment details, cancel with refund. | Order states, cancellation that releases stock and gives the discount use back. |
| **Reviews** | Ratings summary, paginated reviews, helpful votes, write a review. | One per customer and product, shown after approval, one helpful vote per reader. |
| **Admin** | Create and publish products, set stock, moderate reviews, move orders through fulfilment. | `@PreAuthorize` on every staff endpoint. |

## How an order works, step by step

**Checkout** (`OrderService.createOrder`)
1. A new order is created as **Pending**, with shipping and billing addresses (billing defaults to shipping).
2. Each product is loaded **with a row lock**; if too little is available the whole order fails, otherwise the
   quantity is **reserved**.
3. An `Idempotency-Key` makes a retried checkout return the first order instead of creating a second one.
4. A discount code is validated and its use recorded **in the same transaction**: a rejected code fails the order.
5. Totals are `subtotal + shipping + tax − discount`.

**Expiry**

An order not paid within 30 minutes is cancelled by a scheduled job, which releases its stock and discount use.
On the free demo the job only runs while the API is awake.

**Payment**
1. The customer pays the pending order with a provider token; the **order row is locked**.
2. Approved: the payment is saved and the order becomes **Confirmed**. Declined: the failure is saved with the
   provider's code, the API returns **402**, and the customer can retry on the same payment row.
3. Paying an already-paid order returns the existing payment — never a second charge.

**Cancellation**
1. Only pending, confirmed or processing orders can be cancelled.
2. The discount use is **given back** and the reservation released (or sold stock restored).
3. A paid order is **refunded** first; if the provider refuses, the cancellation is rolled back.

Admins then move orders through shipped and delivered; delivered orders unlock "verified purchase" on reviews.

## API

The API is documented with OpenAPI; Swagger UI's *Try it out* calls the server it is served from.

<img src="docs/screenshots/swagger-ui.png" alt="Swagger UI of the API with authentication, category and order endpoints" width="880">

## Repository

```
backend/            Spring Boot API (Java 17, Maven)
frontend/           Next.js storefront (TypeScript, Tailwind CSS 4, TanStack Query)
docs/screenshots/   README images
render.yaml         Render blueprint for the API
docker-compose.yml  The whole stack locally
```

## Run locally

**Everything in containers** (Docker only):

```bash
cp .env.example .env          # set JWT_SECRET: openssl rand -base64 32
docker compose up --build     # storefront http://localhost:3000 · API http://localhost:8080
```

The API loads the demo catalogue on start. For an admin account, put a BCrypt hash in `DEMO_ADMIN_PASSWORD_HASH`
in `.env` before the first start; the `admin` user is created with that password.

**Developing** (JDK 17, Maven, Node 22):

```bash
docker compose up -d postgres
cd backend && mvn spring-boot:run -Dspring-boot.run.profiles=dev     # needs JWT_SECRET in the environment
cd frontend && npm ci && npm run dev                                 # API_URL defaults to http://localhost:8080
```

Demo shopper: `demo` / `Demo1234!` (also one click on the sign-in page).

## Tests

| Suite | Count | What it covers |
|---|---|---|
| Backend (`cd backend && mvn test`) | 75 | End-to-end checkout over HTTP (discounts, declined then approved payment, no double charge, refund on cancel), migrations and the demo catalogue on real PostgreSQL via Testcontainers, the Render blueprint, the OpenAPI contract, catalogue sorting, concurrency on real PostgreSQL (last unit, last discount use, parallel payments, duplicate checkout, lock ordering), order expiry, domain rules. |
| Frontend (`cd frontend && npm test`) | 35 | Session cookies (httpOnly, expiry, tampering), the same-origin guard, safe post-login redirects, URL state of the shop, API error messages, formatting. |

CI also type-checks, lints and builds the storefront with the API unreachable, which is what a deploy must survive
while the free-tier API is asleep.

### Bugs this integration caught

Building the storefront against the real API surfaced problems that the API's own tests had missed:

- Any product with tags returned **500** (a lazy collection was serialized after the transaction closed); the
  category list failed the same way. The live catalogue was empty, so nobody had seen it.
- Orders never included their **payment**, so no client could tell a paid order from an unpaid one.
- Two DTOs named `CategoryDto` and two named `PaymentDto` **collapsed into one OpenAPI schema each**, so the
  published contract was wrong.
- Unauthenticated requests returned **403** instead of 401, so a client could not tell "sign in again" from "not
  allowed".
- `sortBy` accepted any column name (an unknown one was a 500) and search had no page-size cap.

Each now has a regression test.

## Deployment

| Part | Where | Notes |
|---|---|---|
| Storefront | Vercel | Root directory `frontend`, environment variable `API_URL` = the API's URL. |
| API | Render (free) | `render.yaml`, `rootDir: backend`; only `backend/**` changes redeploy it. Sleeps after 15 idle minutes; a scheduled workflow (`keep-demo-warm.yml`) keeps it awake 07:00–23:00 Istanbul time. |
| Database | Neon PostgreSQL (free) | SSL; Flyway applies the schema and the idempotent demo catalogue (`db/demo`). |

## Limits

- Payments use the simulated provider; there is no live Stripe or iyzico integration.
- No image upload yet: products created in the admin show a monogram until an image is added to the database.
- Shipping has a model but no carrier integration; admins move orders through shipped and delivered.
- Rate limiting is in memory, per instance. It is per visitor only when `PROXY_SECRET` has the same value on the
  storefront and the API; otherwise all storefront traffic shares one limit.
- Known issue: product pages served from the cache log a React hydration error (#418) in the browser console; the
  page recovers by rendering on the client and every flow works.

## License

[MIT](LICENSE) · Built by [Akif Keklik](https://github.com/akifkeklik)

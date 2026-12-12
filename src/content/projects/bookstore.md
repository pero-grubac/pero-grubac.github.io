---
order: 5
slug: bookstore
title: "Bookstore"
kind: system
year: 2026
summary: "Online bookshop where orders reserve stock and a worker sends the e-mail."
metaDescription: "Bookstore, an online bookshop on FastAPI: orders that reserve stock under row locks, a Redis cache, and a Celery worker that records each order's e-mail."
description: "An online bookshop for public-domain classics, live on free hosting. A React static site calls a FastAPI service, both on Render. The API reserves stock while the book rows are locked, answers at once, and queues the confirmation e-mail for a Celery worker through Redis; the page shows the e-mail as soon as the worker has recorded it. Customers and admins sign in with one click; the demo data resets every 6 hours, and the API enforces the demo's limits. 371 API and 75 web tests."
flow: "React → FastAPI ⇄ Redis + Celery + PostgreSQL"
highlights: []
stack: ["FastAPI", "Python", "React", "TypeScript", "PostgreSQL", "SQLAlchemy", "Alembic", "Redis", "Celery", "Docker", "JWT", "REST APIs", "pytest", "Vitest"]
links:
  demos:
    - url: "https://bookstore-web-43ha.onrender.com"
  apiDocs: "https://bookstore-demo-api.onrender.com/docs"
  demoNote: "The demo runs on free hosting that sleeps when idle, so the first load can take up to a minute."
  repos:
    - label: "GitHub"
      url: "https://github.com/pero-grubac/bookstore-demo-api"
  codeOnRequest: true
image: "../../assets/bookstore/demo.webp"
imageAlt: "Bookstore: the catalog of the demo bookshop, signed in as a demo customer, with a title search, an author filter, the category shelves and the Adventure shelf"
video: "/assets/bookstore/demo.mp4"
featured: true
caseStudy: true
---

## What it does

Bookstore is an online bookshop for public-domain classics, built as a live demo of a FastAPI backend. Customers browse the shelves by category, search the titles, put a few books in the cart and place the order. The API checks and reserves the stock in one transaction, answers straight away, and leaves the confirmation e-mail to a Celery worker. The page then waits for that e-mail and shows it as soon as the worker has recorded it.

There are two roles. Customers order books, cancel their own pending orders and read their confirmation e-mails. Admins move orders from pending to paid to shipped, manage the books, authors and categories, and see the customers and every e-mail. Every endpoint except registration and sign-in needs a JWT.

The live demo needs no sign-up: "Try as a customer" and "Try as an admin" sign in with one click, and Swagger UI takes the same demo accounts under **Authorize**. The catalog has 37 public-domain books by 14 authors, world and Serbian classics, in 10 categories, and the demo data comes with 12 orders in every status and their e-mails. The data resets every 6 hours. Demo accounts have small limits, such as 3 copies of a book and 5 books per order, and some actions are disabled; the page shows the reason next to the button.

## Architecture

The project is two repositories: the API and its worker, and the web app.

- **The web app** is React 19 with TypeScript, built by Vite into a static site on Render. The browser calls the API directly, with the token as a Bearer header, and CORS lets in only the static site's origin.
- **The API** is FastAPI on Render. The code is split by feature: authors, books, categories, customers, orders and e-mails each have a folder with the same four files, models, schemas, service and router. Routers only deal with HTTP, and services hold the rules and the queries.
- **The worker** is Celery, built from the same image. On Render the API and the worker run in one container.
- **PostgreSQL** on Neon holds the catalog, the customers, the orders and the `sent_emails` table, through SQLAlchemy 2.1 and Alembic migrations.
- **Redis**, Render's Key Value store, holds the book cache and the Celery queue.

An order goes like this. `POST /orders` locks the rows of the ordered books (`SELECT … FOR UPDATE`), checks and reserves the stock, saves the order with the catalog's prices and commits. Only then does it queue the confirmation task and answer `201`. The worker reads the order and records the e-mail in `sent_emails`; in demo mode no e-mail is ever sent. Meanwhile the page asks for the customer's e-mails every 2 seconds, for up to a minute, and shows the confirmation when it arrives.

## Decisions and why

- **The server decides prices and stock.** The client sends only book ids and quantities. The book rows stay locked while the order is placed, so two visitors can't buy the last copy twice.
- **The e-mail never slows down or breaks an order.** The task is queued only after the commit. If the queue is down, the order is still placed and only the e-mail is skipped.
- **The cache is best-effort.** A single book is served from Redis and cleared when the book or its stock changes. If Redis fails, the API keeps working from PostgreSQL.
- **Services raise domain errors, not HTTP errors.** `NotFoundError` and `ConflictError` become `404` and `409` in one handler, so the business rules don't depend on FastAPI.
- **Money is `NUMERIC(10,2)` and `Decimal`**, never floating point.
- **The API enforces every rule.** The web app only explains what the API would refuse: an action a demo account can't do stays visible, disabled, with the reason, and a refusal shows the API's own reason.
- **Typed against the real API.** The web app's types are generated from the API's OpenAPI schema, and every request names an operation from it, so a call to an endpoint that doesn't exist fails the type check.
- **Expect a sleeping server.** The free host sleeps, so the page checks `/health` with backoff while the API wakes and says so, and the How it works page opens without the API.

## Security

- **Passwords are hashed with Argon2**, and sign-in uses the OAuth2 password flow, which is also what makes Swagger's **Authorize** button work.
- **The session ends with the tab.** The token is kept in `sessionStorage` and sent as a Bearer header, never as a cookie, and the page signs out on any `401`.
- **Demo mode guards the public demo.** Registration is off. Text is checked for links, e-mail addresses, phone numbers and HTML, with a blocklist in Latin and Cyrillic. Orders have caps per account, per IP and in total between resets, and sign-ins, writes and request bodies are rate- and size-limited. Admins see customers' e-mail addresses masked.
- **The server trusts its database, not the token.** Whether an account is a demo account comes from the database, not from the token's claim, and tokens signed with any other algorithm are rejected.
- **Production refuses to start when it isn't safe**: without a strong signing key or an encrypted database connection, or when asked to migrate at start-up. Migrations run only from a separate workflow, started by hand on the main branch.
- **Nothing from third parties in the page.** Its Content-Security-Policy allows scripts, styles and fonts only from the site and requests only to the API, and an e-mail's HTML opens in a sandboxed frame with no scripts, forms or navigation.

## Testing and deployment

The API has 371 tests with pytest and httpx, on SQLite in memory with Redis turned off and the Celery queue mocked. Most of them, 231, are a role matrix: every endpoint called by an anonymous visitor, a demo customer, a demo admin, a customer, an admin, a forged token and an expired token, and every `403` checked for its reason. Others cover the demo rules, the demo data and its reset, the cache and the queue, the e-mail outbox and the production checks. A smoke test then runs the real Docker stack: migrations, seed, sign-in, an order, and its e-mail arriving through the worker. The web app has 75 Vitest tests, 37 of them checking the WCAG AA contrast of every colour.

GitHub Actions lints and tests the API on every pull request. On the main branch it also migrates and resets the demo data twice on PostgreSQL and Redis service containers and runs the smoke test. Only then does it call Render's deploy hook for exactly the commit it tested, and it refuses to deploy a push with new migrations until the migrations workflow has run. The web app's CI checks the encoding, formatting, lint, generated API types, type check and tests, builds, checks the link preview, and has Render deploy the tested commit.

Everything runs on free plans: the web app as a Render static site, the API and the worker on Render, Redis in Render Key Value and PostgreSQL on Neon. A scheduled workflow resets the data every 6 hours by emptying every table and seeding again in one transaction, so it either completes or changes nothing.

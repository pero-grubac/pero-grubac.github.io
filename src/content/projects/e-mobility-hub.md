---
order: 2
slug: e-mobility-hub
title: "eMobilityHub"
kind: system
year: 2025
summary: "Electric vehicle rental platform: four apps on one database."
metaDescription: "eMobilityHub, an electric vehicle rental platform: an Angular back office, a JSP shop with card payments, a promotions portal and a Spring Boot API."
description: "Electric vehicle rental platform made of four apps on one database: an Angular back office for admins, operators and managers, a mobile-first JSP shop where clients rent, pay by card and get a PDF invoice, a JSP promotions portal, and the Spring Boot API. Operators see the fleet on an OpenStreetMap map; managers get revenue and fault statistics."
flow: "Angular → Nginx → Spring Boot API + JSP apps → MySQL"
highlights: []
stack: ["Spring Boot", "Java", "Angular", "TypeScript", "JSP", "MySQL", "Spring Security", "Flyway", "OpenAPI", "Leaflet", "Testcontainers", "Docker", "Nginx", "JWT"]
links:
  # Only the launcher: it wakes the services and lists the demo accounts
  demos:
    - url: "https://emh-launcher.onrender.com"
  demoNote: "The demo runs on free hosting that sleeps when idle, so the first load can take up to two minutes while it wakes up. The launcher page lists the demo accounts for every role."
  repos:
    - label: "GitHub"
      url: "https://github.com/pero-grubac/e-Mobility-Hub"
  codeOnRequest: true
image: "../../assets/e-mobility-hub/demo.webp"
imageAlt: "eMobilityHub: the operator's vehicle map, with the fleet of cars, bicycles and scooters on a city map marked as available, rented or broken, and the car a client has just rented selected"
video: "/assets/e-mobility-hub/demo.mp4"
featured: true
caseStudy: true
---

## What it does

I built eMobilityHub as a rental platform for electric cars, bicycles and scooters, for a fictional rental company. It is four applications on one MySQL database, one for each kind of user:

- **Employees** use an Angular back office. Administrators manage the fleet, manufacturers, clients and employees and import vehicles from CSV. Operators follow the rentals and see every vehicle on a map, coloured by its status. Managers can do both, and they also set the rental prices and read the revenue and fault statistics.
- **Clients** use a mobile-first web shop built with JSP. They register, pick a vehicle, set the start location on a map, show an ID document and a driver's licence for a car, pay by card, ride with a live clock and running price, and get a PDF invoice when they finish. They can also report a broken vehicle and see all their rentals.
- **Managers** publish promotions and announcements in a separate JSP portal, and both are also available as RSS feeds.
- A **Spring Boot API** sits behind the back office and the promotions portal.

## Architecture

The Angular back office is served by Nginx, which also forwards its API calls to Spring Boot, so the browser talks to one origin and the session cookie stays first-party. The promotions portal calls the API from its own server, with the manager's token in a Bearer header. RSS readers get the feeds straight from the API.

The client web shop is a classic Model 2 application (servlets and JSP) on its own Tomcat, and it reads and writes MySQL directly over JDBC: the assignment did not allow it to use the REST API.

The API owns the database schema. Flyway migrates it when the API starts and Hibernate only validates it; in Docker, the two JSP apps wait until the API reports healthy, because the schema has to exist first. Inside the API, every request passes the JWT filter, CSRF protection and the role rules before it reaches the controllers, services and JPA repositories. Vehicle images are kept in their own volume.

## Decisions and why

- **One API, several front ends.** I put the back office and the promotions portal on the same REST API, so the business rules and role checks live in one place.
- **A cookie for browsers, a Bearer header for servers.** Browsers get the JWT in an httpOnly, SameSite=Strict cookie that scripts cannot read, and a CSRF token is required exactly when that cookie authenticates a write. The promotions portal is a server-side client, so it sends a Bearer header and needs no CSRF token.
- **The same origin everywhere.** Nginx in Docker, a proxy during development and a rewrite rule on the live demo put the single-page app and the API on one origin, so the cookie stays first-party and there is no CORS to get wrong.
- **The API owns the schema.** Docker, the integration tests and CI all build the database from the same Flyway migrations.
- **Joined inheritance for vehicles.** Common columns live in one table and each vehicle type has its own, so the statistics can group revenue by vehicle type in a JPQL query.
- **Shared CRUD base classes.** I wrote paging, CRUD, renting, breaking and fixing, and image handling once; each vehicle type only adds its own fields.
- **The CSV import goes row by row.** A bad row is reported with its row number and the reason, and every valid row is still saved.

## Security

- Every endpoint has an explicit role rule on the server, and anything not listed is denied. The Angular menus only mirror those rules.
- Passwords are hashed with BCrypt.
- A broken token counts as anonymous, not as an error: an expired or forged token never causes a server error, the rules answer 401 or 403, and a 401 sends the back office to the sign-in page.

## Testing and deployment

The API has 1,468 tests, the two JSP apps 226 and the Angular app 90. The API tests run the real security configuration through MockMvc (401 versus 403, broken tokens, cookie flags, when CSRF is required) and the whole API on MySQL 8 in Testcontainers, with the schema from Flyway and a 27-case role matrix. A second matrix sends a request to every endpoint as every kind of caller with the live demo's rules on, and checks each answer: allowed, signed out, the wrong role, or refused by the demo rules. The client shop's data access is tested on a MySQL database built from the API's migrations: one active ride per client, rented or broken vehicles refused, and invoices only for their owner.

CI runs only what changed: it works out which apps a commit touched and runs only their jobs. A pull request gets the fast checks: every text file is UTF-8, the API's tests without a database, the Angular tests and production build, and the launcher. On main it also runs the database tests on MySQL and on TiDB, the live demo's database, the JSP apps, the demo reset twice on fresh databases, a Docker Compose smoke test that signs in through Nginx to verify the cookie session and the CSRF protection, and an end-to-end run of the demo stack. Only when all of that passes does it deploy the services that changed to Render. Maven, npm, the Angular build and the Docker layers are cached; a newer push to a pull request cancels its older run, while every push to main is tested and deployed.

The live demo runs on Render's free plan: the API and one Tomcat with both JSP apps as Docker services, and the back office and a launcher page as static sites. The launcher wakes the sleeping services and opens each role's app already signed in. Migrations are applied by a manual workflow from main, never on start, and a scheduled workflow resets the demo's data every six hours.

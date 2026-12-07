# Neon Nights age-gated ticket shop

Neon Nights is a Next.js app that sells tickets to an 18+ club night only
after a guest proves their age with a European Digital Identity (EUDI) wallet.
The club learns only that the guest is over 18, not their name or birth date.
The app requests the proof through the `age-over-18` presentation
configuration of the `urban-entertainment` tenant of
[EUDIPLO](https://github.com/openwallet-foundation-labs/eudiplo).

The app is demo 02 of 03 in the EUDIPLO demo set. To try the whole set without
running it yourself, see the [deployed demo suite](https://eudi.solutions).

> Need help running EUDIPLO in production or connecting it to your services?
[Support & Care for EUDIPLO](https://open-elements.com/eudiplo) offers support,
integration, and further development from active contributors to the project.

![The Neon Nights intro page, with an Enter the club button and a note that the age check needs a test PID from Demo Government: a person aged 18 or over to pass, a person under 18 to fail.](docs/images/intro.png)

> **Note:** Neon Nights isn't a real club, and the shop doesn't take payments.

## Before you begin

To run the app, you need the following:

- Node.js 20.9 or later.
- The client secret of the `urban-entertainment-gateway` client in EUDIPLO.
- An EUDI wallet app on your phone, such as Paradym.
- A test PID in that wallet, issued by Demo Government. To pass the age check,
  use a person aged 18 or over, for example **Fill Adult**. To see the check
  fail, use a person under 18, for example **Fill Minor**.

## Run the app locally

1.  Copy the example environment file:

    ```bash
    cp .env.example .env.local
    ```

1.  In `.env.local`, set `EUDIPLO_CLIENT_SECRET` to your client secret.

1.  In `.env.local`, set `APP_SECRET` to a random value of at least 32
    characters. To generate one, run the following command:

    ```bash
    openssl rand -hex 32
    ```

1.  Install the dependencies:

    ```bash
    npm install
    ```

1.  Start the development server:

    ```bash
    npm run dev
    ```

1.  In your browser, open `http://localhost:3001`.

## Configure the app

The app reads the following environment variables when it handles a request,
not when it builds. You can run `npm run build` without setting them.

| Variable | Required | Description |
|---|---|---|
| `EUDIPLO_URL` | Yes | The base URL of EUDIPLO, without a trailing slash. |
| `EUDIPLO_CLIENT_ID` | Yes | The ID of the gateway client. The client needs only the `presentation:request` scope, limited to the `age-over-18` presentation configuration. |
| `EUDIPLO_CLIENT_SECRET` | Yes | The secret of the gateway client. |
| `APP_SECRET` | Yes | The key that signs the age pass cookie. Use at least 32 characters. |
| `PRESENTATION_CONFIG_ID` | No | The presentation configuration to request. The default is `age-over-18`. |
| `APP_URL` | No | The public URL of the app. The default is `http://localhost:3001`. With an `https://` URL, the app enables the same-device flow and secure cookies. |
| `DEMO_HUB_URL` | No | The URL of the **Back to overview** link on the intro page. |
| `NEXT_DEMO_URL` | No | The URL of the **Next: The Pearls** link on the intro page. |
| `DEMO_GOV_URL` | No | The URL of the **Get a test PID at Demo Government** link on the intro page. |

## Buy a ticket

1.  Open `http://localhost:3001` and click **Enter the club**.
1.  Click **Get tickets**, and then click **Verify age with EU Wallet**. The
    app shows a QR code.
1.  Scan the QR code with your wallet app, and then share your age in the
    wallet. The wallet shares only the "over 18" flag.

    The age check dialog looks like this:

    ![The age check dialog, with a QR code that expires in 3 minutes. The club receives only Over 18: yes. Name, date of birth, address, photo, and ID number stay in the wallet.](docs/images/age-check.png)

1.  When the check passes, the tickets unlock. Choose up to 4 tickets, and
    then click **Continue to checkout**.
1.  Enter a name and an email address, choose a payment method, and then click
    **Pay**. The app shows your ticket with a QR code.

If the check fails, the app tells you why. For example, a PID of a person
under 18 shows "Your ID doesn't show that you're 18 or older."

## How the age check works

When you click Verify age with EU Wallet, the following happens:

1.  The browser calls `POST /api/age-check`.
1.  The server requests an OAuth 2.0 access token from EUDIPLO with the client
    credentials grant. It caches the token until shortly before the token
    expires.
1.  The server asks EUDIPLO to create a presentation request for the
    `age-over-18` configuration.
1.  The server keeps EUDIPLO's session ID to itself. It returns the request as
    a QR code and sets an opaque, HttpOnly check cookie in the browser.
1.  The browser polls `GET /api/age-check` every 2 seconds. When EUDIPLO
    reports the session as `completed` with `age_equal_or_over.18` set to
    `true`, the server sets a signed age pass cookie that is valid for 30
    minutes. The server keeps only the result of the check, never the claims.
1.  The server renders the tickets and accepts a purchase only for a valid
    age pass. You can't reach the checkout by URL.

The client secret never reaches the browser. Only `lib/eudiplo.ts` uses the
secret, and that module is marked `server-only`.

### Same-device flow

When `APP_URL` is a public `https://` URL, the app also offers **Wallet on
this phone? Open it**. After the presentation, the wallet sends the phone's
browser to `/age/return`. The server checks that the check cookie belongs to
this browser and that the `response_code` matches the session before it sets
the age pass.

On `localhost`, the app offers only the QR code, because a wallet on another
device can't reach the redirect.

## Project structure

The following table describes the main files:

| File | Description |
|---|---|
| `app/page.tsx` | The intro page, served at `/`. |
| `app/(site)/club/page.tsx` | The event page with the lineup and the tickets, served at `/club`. |
| `app/age-gate.tsx` | The age check dialog: the QR code, the countdown, the status polling, and the error messages. |
| `app/ticket-shop.tsx` | The ticket selection and the checkout drawer. |
| `app/order-confirmation.tsx` | The ticket that the app shows after a purchase. |
| `app/api/age-check/route.ts` | Starts an age check and reports its status. Sets the age pass on success. |
| `app/age/return/route.ts` | Handles the wallet's redirect in the same-device flow. |
| `app/tickets/actions.ts` | The purchase. Checks the age pass again on the server. |
| `lib/age-check.ts` | The age checks in progress and the mapping of EUDIPLO results to guest-friendly messages. |
| `lib/age-pass.ts` | Signs and verifies the age pass cookie. |
| `lib/eudiplo.ts` | The EUDIPLO API client. Runs only on the server. |
| `lib/event.ts` | The event details, ticket tiers, and payment methods. |
| `lib/orders.ts` | The demo orders. |

## Limitations

- The app keeps age checks and orders in memory. They work in a single process
  only and are lost when the server restarts.
- The app reads results by polling EUDIPLO, not through a webhook, because an
  app on `localhost` can't receive one.

# Urban Entertainment · NEON NIGHTS (18+)

Server-rendered event site that sells tickets only after an age check with an
EUDI wallet, through the `age-over-18` presentation configuration of the
`urban-entertainment` tenant in EUDIPLO. After the purchase, the guest can add
the entry ticket to the same wallet, as the `ticket` credential.

```bash
cp .env.example .env.local   # fill in EUDIPLO_CLIENT_SECRET and APP_SECRET
npm install
npm run dev                  # http://localhost:3001
```

`/` is the demo intro (demo 02 of 03); the event site is at `/club`. It
asks for a test PID from Demo Government: 18 or over to pass, under 18 to
fail. `DEMO_HUB_URL`, `NEXT_DEMO_URL` and `DEMO_GOV_URL` set its links to
the demo overview, the next demo (The Pearls) and Demo Government.

## How the gate works

1. "Verify you're 18+" calls `POST /api/age-check`. The server creates the
   EUDIPLO request with the least-privilege gateway client, keeps EUDIPLO's
   session ID to itself and gives the browser a QR code plus an opaque,
   HttpOnly check cookie.
2. The page polls `GET /api/age-check`. When EUDIPLO reports the session
   `completed` with `age_equal_or_over.18 = true`, the server sets a signed,
   30-minute **age pass** cookie. Only the result is kept, never the claims.
3. `/tickets`, the purchase and the confirmation are rendered only for a
   valid age pass, checked on the server. The checkout cannot be reached by URL.

Failure codes from EUDIPLO are shown as guest-friendly messages
(`claim_value_mismatch` → "Your ID doesn't show that you're 18 or older").

## The ticket in the wallet

The confirmation shows **Add to wallet**. It calls `POST /api/ticket-credential`,
which creates a single-use offer of the `ticket` credential
(`TICKET_CREDENTIAL_ID`) with the pre-authorized code flow, for the order of
this browser only. The offer expires after 10 minutes, and the page polls
`GET /api/ticket-credential` until the wallet has picked it up. The gateway
client needs the `issuance:offer` role for the `ticket` configuration.

The credential contains `event`, `date`, `doors`, `venue`, `holder`,
`tickets`, `admits`, and `order_id`. `holder` and `tickets` are in capitals,
as printed on the ticket, such as `LENA HOFFMANN` and `2 × REGULAR`.

A wallet that supports SD-JWT VC SVG templates, such as Paradym, draws the
ticket itself. The app serves what the wallet needs:

| Route | Content |
|---|---|
| `/vct/ticket` | The type metadata: the card name, the claim labels in English and German, and the SVG template with the claim that fills each placeholder. |
| `/vct/ticket/card.svg` | The SVG template, `wallet/card-template.svg`. |

A wallet fetches the type metadata only when the credential type, `vct`, is
an `https` URL, so the `vct` of the ticket is
`https://neon-nights.eudi.solutions/vct/ticket`. The app builds the `vct` in
the metadata from the host that the wallet requested, so the two values match.
Behind a proxy, the proxy must pass the `X-Forwarded-Host` and
`X-Forwarded-Proto` headers.

When you edit the template, keep the following in mind:

- Each placeholder, such as `{{holder}}`, must name an `svg_id` in
  `lib/ticket-type.ts`. This also applies to placeholders in comments.
  Otherwise, the wallet doesn't draw the card.
- The event line, `SA 12.12.26 · HALLE OST · 23:00`, is part of the design,
  not filled in. Change it in the template when the event in `lib/event.ts`
  changes.
- Fixed text is converted to outlines, so the card looks the same without the
  design fonts. The holder's data is text in Menlo, which iPhones have. The
  wallet's renderer uses only the first font in `font-family`; Android shows
  its own font instead.
- Keep the template self-contained, without scripts, external fonts, or
  external images, at 856 × 540, the size of an ID card.
- Restart the app after an edit. The app reads the template once and computes
  its integrity hash from it.

## Same-device flow

With `APP_URL` set to a public `https://` address, the page also offers
"Wallet on this phone? Open it". The wallet then returns the phone's browser
to `/age/return`, which checks that the check cookie belongs to this browser
and that `response_code` matches the session before issuing the pass. On
`localhost`, only the QR code (cross-device) is offered.

## Demo limits

- Checks are kept in memory: one process, lost on restart.
- Results are read by polling; no webhook (localhost cannot receive one).

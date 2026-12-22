# Sophia Coon — model portfolio

## Sophia: how to change your site

1. Open this project in Claude Code or Codex.
2. Say what you want, for example "swap the black dress photos for these", and add the original photo files.
3. Look at the preview it shows you.
4. Say "publish". Your site updates by itself in a minute or two.

To undo something, say "undo the last change and publish". Your AI follows the rules in `AGENTS.md`.

This repository is public, so only add photos you are happy for anyone to see.

## About the code

Editorial one-page portfolio for a real model, plus three labelled design
directions behind it. Next.js 16 App Router, server-rendered on Vercel
(`sophia-portfolio`, `phiazen.com`).

## Routes

| Route | What it is |
|---|---|
| `/` | the shipping portfolio — hero + three photo sections + details |
| `/sequence` `/magazine` `/contact-sheet` | the same content as three design directions, with an example switcher |
| `POST /api/contact/` | the booking form, delivered by Resend. The only dynamic route |

Everything else is prerendered. The trailing slash matters — `trailingSlash: true`
means `/sequence` 308-redirects to `/sequence/`, and the form posts to
`/api/contact/`.

## Commands

```bash
npm run dev      # http://localhost:3000
npm run build    # 7 static routes + ƒ /api/contact
npm start        # serve the production build
npm test         # build, then assert the prerendered HTML (11 tests)
npm run lint     # 0 errors; 2 accepted no-img-element warnings
npm run a11y     # axe over all four routes, needs a server: `npm start -- -p 3210`
npm run a11y -- https://phiazen.com/   # ...or against production
```

The `tests/` folder is not in this repository, so `npm test` and `npm run a11y` do
not run here. Use `npm run lint` and `npm run build`.

`node --test tests/` does *not* work on Node 26 — it resolves `tests` as a module
and dies with `MODULE_NOT_FOUND`, which reads like a failing suite. Use bare
`node --test` or `npm test`.

`tests/` holds one suite plus `a11y.mjs`, which needs a running server and so is
deliberately named outside test discovery. **Run `npm run a11y` on all four
routes, never one** — `/` hides the example switcher, so checking `/` alone is
blind to any state that only exists on `/sequence`, `/magazine` or
`/contact-sheet`. That is how a 4.07:1 contrast bug once shipped under a "0
violations" note.

## Photos

`public/photos/` holds every referenced photo at three widths — `<base>-480.webp`,
`<base>-900.webp` and the full-size original — because each `<img>` builds its
`srcSet` by string surgery on the base name. Add a photo and you add all three
files, or one viewport band 404s without failing the build.
`portfolio-photos/` is the raw source library — gitignored, never served, never
deployed.

Each `<img>` also carries a `sizes` value measured off the CSS grid it lands in,
per frame, not per story. The story grids give different frames different column
counts, so a single value per story makes the browser download a source narrower
than the box it paints into. **Change a story grid's columns and you change
`sizes` in the same edit** — `npm test` pins both halves and will tell you: the
rendered `sizes` per figure, and every grid, gutter, hero split and `gap:` those
widths were measured from.

These are real photographs of a real person. Never AI-generate, restage or
substitute one.

## Contact form

`app/_lib/contact.ts` is the single source of truth for the destination inbox and
the per-field length caps — the server route and the client dialog both import
it, so the two sides cannot drift.

`app/api/contact/route.ts` validates on the server (required fields, email shape,
16 KB body cap, control characters stripped so a newline in a name cannot inject
into the subject, honeypot short-circuit, best-effort per-IP rate limit) and then
sends through Resend.

| Env var | Effect |
|---|---|
| `RESEND_API_KEY` | required. Missing → the route answers `503`, it never 500s |
| `RESEND_EMAIL_DOMAIN` | optional. Set → sends as `contact@<domain>`; unset → falls back to Resend's free shared `onboarding@resend.dev` sender |
| `RESEND_TO` | optional test-redirect. Point it at `delivered@resend.dev` to exercise the real send path without mailing a real person |

Both senders are on the Resend free tier. Local values live in `.env.local`,
which is gitignored — never commit it, never print the key.

**Testing the form:** probe the `400` / honeypot-`200` / `413` / `429` / `405`
paths freely. For the success path, start the server with
`RESEND_TO=delivered@resend.dev` — a valid POST with the default `to` sends a
real email to a real person.

## Unused scaffold

`db/`, `worker/`, `examples/`, `drizzle/`, `vite.config.ts`,
`app/chatgpt-auth.ts` and `app/_sites-preview/` are leftovers from the vinext
starter. Nothing in the app imports them. `npm run dev` is the only correct way
to start the site — do not run `vite` or `wrangler`.

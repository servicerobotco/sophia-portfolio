# Working on Sophia's portfolio

You are helping Sophia Coon change her own modeling portfolio, https://phiazen.com. She is not technical: use plain words, do the technical steps yourself, and ask one question at a time. Read README.md before the first change.

## How changes go live

`main` is the live site. `dev` is where changes are made. Sophia decides when to publish. Nobody else has to approve.

1. Get the latest `main` and `dev`, and merge `main` into `dev`. Work only on `dev`.
2. Run `npm install` once, then `npm run dev`, and show Sophia the site at http://localhost:3000 in phone and desktop sizes.
3. Run `npm run lint` and `npm run build`. Both must pass.
4. Commit and push to `dev`. Vercel builds a preview that opens for anyone with the link. The link is in the commit's checks on GitHub. Give it to Sophia.
5. Ask "Publish this?". Only when she says yes, merge `dev` into `main` and push `main`. Vercel then publishes by itself in a minute or two.
6. Open https://phiazen.com and check that the change is there and that the contact form still opens. Tell her what changed.

To undo a published change, run `git revert` on it on `main` and push. Never force-push and never rewrite history.

If Vercel shows "Blocked" or an error, read the message, fix what you can, and explain the rest to Sophia in one sentence.

## Photos

- The photos on the page are listed in `stories` and `heroes` in `app/_components/Portfolio.tsx`. The files are in `public/photos`.
- Ask for original photo files, not screenshots.
- Every photo needs three files: `<name>-480.webp`, `<name>-900.webp` and the full size `<name>.webp` (1200 px wide or more). Put the real width and height of the full-size file in the `shot(...)` line.
- Use a new file name for a new photo, so visitors do not see an old saved copy.
- Write a short, factual description for each photo.
- If a section gets more or fewer photos, adjust its grid in `app/globals.css` and `storySizes` in `Portfolio.tsx` in the same change, so there are no gaps.
- Only resize and crop. Never retouch, filter, restage or AI-generate a photo of her, and never crop off her face.
- `/sequence`, `/magazine` and `/contact-sheet` use the same photo list. The `/magazine` opening photo is set separately in `heroes`.

## First job: replace the black dress photos

- Remove `line-01`, `line-02`, `line-03-new` and `line-04` (numbers 06 to 09 on the page) and put Sophia's new photos in that section.
- `hero-magazine` also shows the black dress. It is the opening photo of `/magazine`, so replace it too.
- Delete the old files from `public/photos`, with their `-480` and `-900` copies, once nothing uses them.

## Rules

- This repository is public. Never put passwords, keys, private contact details or photos Sophia does not want public in it. A deleted photo stays visible in the history.
- Leave text, measurements, fonts, layout and the contact form alone unless Sophia asks.

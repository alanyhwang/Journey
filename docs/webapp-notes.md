# Webapp design notes

Reasons behind choices that the code alone doesn't show. The rules for writing frontend code are in [webapp/AGENTS.md](../webapp/AGENTS.md).

## Requests and safety

- There is no login: the app listens on localhost only. Route handlers that read or change the journal therefore refuse cross-site requests (`lib/same-origin.ts`). The check compares `Origin` with the `Host` the browser used, because behind Docker `request.url` can carry the server's internal address.
- Server Actions can be reached by a direct POST, so each one resolves the journal's owner itself and the backend limits every query to that owner.
- Reflection and import are route handlers rather than actions: one streams newline-delimited JSON, the other accepts files larger than an action's body limit.
- Failed imports and AI calls log only the error's name, never journal text.
- Form values such as emotions and thinking traps are cast in `lib/entry-form.ts`. The backend's schemas do the real validation.

## The desk and the book

- The desk layout stays mounted while you move between days. The calendar keeps its month and only the pages turn. It follows the journal when that opens a day in another month.
- A new `initial` month from the layout means the journal changed, so the calendar refetches the other months it holds.
- The book remembers the last spread, decorations included, in the root layout. That lets a page turn start from the right place after any navigation. While a page turns, the half not yet covered still shows the old spread.
- Dragging the journal writes to the element once per frame and saves on release. A double-click is detected from two quick presses, because pointer capture retargets the browser's `dblclick` event.
- The journal's position is a per-screen arrangement, so it lives in browser storage. The server always renders the usual spot.
- The happy reminder is picked when the app opens and stays until it's dismissed or the app is opened again.
- The page wrapper lets clicks through to the meadow, and each interactive area opts back in.

## Entry forms and AI help

- A form closes in the same transition as the refreshed page data, so the old text doesn't flash back.
- A crisis check runs on the server before any text reaches a model. Continuing needs an explicit acknowledgement.
- What the AI helped with travels with the reframe in hidden inputs.
- A month note that includes gratitude entries needs a yes for each note before it goes to a cloud provider. The server refuses without it. The answer isn't stored, and the general cloud consent doesn't count.
- Search filters live in the URL, so the back button and reloads keep them. Typing waits 250 ms. The form ignores URL changes that it asked for itself.

## Preferences and sound

- Any element with `data-sound` plays when pressed: pointer presses on the way down so they feel physical, keyboard activation on click.
- Preferences show at once and go back if the save fails.

## Running it

- One `.env` at the repository root serves the whole workspace. Next.js only loads `.env` files from its own folder, so `next.config.ts` loads the root one. Variables that are already set win.
- `NEXT_WATCH_POLL_MS` turns on file polling for Docker Desktop, which often fails to forward file changes. It isn't needed outside Docker.
- `allowedDevOrigins` includes `127.0.0.1` because that address is faster on Windows. It has no effect in production.
- Browser tests run on port 3100 against `journey_test` with a mock AI server on 3199, and replace or blank out real AI keys. The smoke test only reads, so it is safe to point at a running journal.
- The seasons blend only in the few days around a change of season. Every other day shows its own season in full.

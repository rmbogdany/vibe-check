# Vibe Check

**Get the plan out of the group chat.** Share a link, everyone ranks the options and vetoes the hard no's, and Vibe Check picks the winner. No accounts needed.

Built with React, TanStack Start, Tailwind CSS and Cloudflare Workers with a D1 database.

## How it works

1. Someone makes a poll with 2 to 15 options and shares the link.
2. Everyone drags the options into order and benches anything they won't do.
3. The poll's creator sees the winner, the standings and everyone's notes, as a list or a graph.

**Scoring** is a Borda count with a knockout: in a poll with _N_ options, 1st place earns _N_ points, 2nd earns *N*−1, and so on down to 1. One veto from anyone rules an option out. A tie for first goes to the option with the most first-place votes, then to the one that beats the others head to head. If it's still tied, the creator can press **Pick for us** for a random choice. If every option is vetoed, the results name the closest call: fewest vetoes, then most points.

## Decisions worth explaining

**Links instead of accounts.** Each poll has two random 128-bit tokens: one to respond, one to see results. The respond page never receives the results token. The app keeps no list of someone's polls, because clearing the browser would wipe it: creators bookmark their results page instead.

**A ballot is a list, not a set of numbers.** The browser sends options in order and the server derives each rank from its position, so nobody can send a fake rank. The server also requires every option exactly once.

**Retries are safe.** Each ballot carries its own ID, so sending it again on bad reception doesn't count twice.

**A random pick sticks.** The server makes the pick and saves it, so reloading can't reroll it. It lapses if later votes change which options are tied.

**Little to leak.** There are no accounts, emails or analytics. A daily job deletes polls after 30 days.

**Hardened by default.** A nonce-based Content Security Policy, rate-limited writes, bound SQL parameters, web links only, cross-site calls refused, and generic messages for internal errors.

One limit to know about: without accounts, someone can respond more than once from different browsers. That's a fair trade among friends, but don't run an election on it.

## Themes

Components use tokens such as `bg-surface` and `text-brand`, never a specific color. To add a theme, copy a block in [`themes.css`](src/styles/themes.css), change its values, list it in [`themes.ts`](src/lib/themes.ts), and pick an icon in [`theme-select.tsx`](src/components/theme-select.tsx). Tests fail if a token is missing or a color pair falls below WCAG AA contrast.

## Run it locally

You need Node.js 22.13 or newer.

```sh
npm install
npm run db:migrate:local
npm run dev
```

Open <http://localhost:3000>. Local data stays on your machine.

While `npm run dev` is running, <http://localhost:3000/debug> lists every poll in your local database. The page is left out of production builds. To list the titles and vote counts of live polls, run `npm run polls:live`, which needs your Cloudflare login.

`npm run check` runs formatting, lint, type and unit checks.

## Deploy to Cloudflare

```sh
npx cf auth login
npx cf d1 create --name vibe-check
```

Put the new database's ID in `config.databaseId` in `package.json`. It's an identifier, not a secret. Then:

```sh
npm run db:migrate
npm run deploy
```

Run both again after pulling a change that adds a migration, in that order.

After changing the ID, run `npm run db:migrate:local` again, because local data is stored per ID.

## Project layout

| Path             | What's there                                    |
| ---------------- | ----------------------------------------------- |
| `src/routes`     | One file per page                               |
| `src/components` | Interface pieces                                |
| `src/lib`        | Scoring, validation and other logic, with tests |
| `src/server`     | The API, database queries and security headers  |
| `src/debug`      | A list of local polls, for development only     |
| `src/styles`     | Theme tokens and global styles                  |
| `migrations`     | Database schema                                 |

## Credits

The fonts, Urbanist and Epilogue, are used under the SIL Open Font License.

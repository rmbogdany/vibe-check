# Vibe Check

**Get the plan out of the group chat.** Share a link, everyone ranks the options and vetoes the hard no's, and Vibe Check picks the winner. No accounts needed.

**[Try it at vibes.rachaelbogdany.com](https://vibes.rachaelbogdany.com)**

![Poll results on desktop: Tacos on 5th wins, above the standings and a link to share](docs/images/results-desktop.png)

## At a glance

|                 |                                                 |
| --------------- | ----------------------------------------------- |
| **Status**      | Live                                            |
| **Type**        | Personal project                                |
| **Role**        | Designer and developer: Rachael Bogdany         |
| **Timeline**    | December 2026 to January 2027                   |
| **Built with**  | React, TypeScript, TanStack Start, Tailwind CSS |
| **Runs on**     | Cloudflare Workers, with a D1 (SQLite) database |
| **Tested with** | Vitest and Playwright                           |

## The problem

"Where are we eating Friday?" gets a lot of replies in a group chat, but rarely an answer. A simple vote can still pick a place someone can't or won't go. Vibe Check asks everyone for their full ranking and their hard no's, then gives the group one answer.

## How it works

| 1. Make a poll                                                                  | 2. Rank and veto                                                                                               | 3. See the winner                                                               |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| ![New poll form on a phone, asking where to eat Friday](docs/images/create.png) | ![Ballot on a phone, with options in ranked order and buttons to move or bench each one](docs/images/vote.png) | ![Results on a phone, with Tacos on 5th as the winner](docs/images/results.png) |
| Add 2 to 15 options, then share the link.                                       | Put the options in order, and bench anything you won't do.                                                     | The poll's creator sees the winner, the standings and everyone's notes.         |

### Features

- Rank by dragging, with arrow buttons or from the keyboard.
- Add a note to any option, including why you vetoed it.
- Edit a vote after sending it.
- See the results as a list or a graph, and share the winner with the group.
- Let the app pick at random when a tie can't be settled.
- Choose from three themes: dark, light and date night.

### How the winner is picked

1. **Points:** in a poll with 5 options, 1st place earns 5 points, 2nd earns 4, and so on down to 1. This is called a Borda count.
2. **Vetoes:** one veto from anyone rules an option out.
3. **Ties:** the option with the most first-place votes wins, then the one that beats the others head to head. If it's still tied, the creator can press **Pick for us** for a random choice.
4. **Everything vetoed:** the results name the closest call, which is the option with the fewest vetoes, then the most points.

## Decisions and tradeoffs

### Links instead of accounts

Nobody should have to sign up to say they want tacos. Each poll has two private links: one to vote, and one to see the results. The voting page never receives the results link.

**Tradeoff:** someone could vote twice from different browsers. That's fair among friends, but don't run an election on it.

### One veto rules an option out

Points alone could pick something a person can't or won't do, so a single veto is enough to remove it.

**Tradeoff:** a group can veto everything. When that happens, the results name the closest call instead of leaving people with nothing.

### Keep as little data as possible

There are no accounts, emails or analytics, and polls are deleted after 30 days. Data that isn't kept can't leak.

**Tradeoff:** the app can't list someone's past polls, so creators need to save the address of their results page.

### Draw the results in the browser

Cloudflare's free plan allows 10ms of server CPU for each request. In local tests, drawing a busy 200-vote poll on the server took about 20ms. Drawing it in the browser cut that to about 5ms.

**Tradeoff:** the results take a moment to appear after the page opens.

## Accessibility

- Everything works from the keyboard, including ranking.
- Tap targets are at least 44px.
- Keyboard focus and screen reader announcements follow each change, such as moving an option or sending a vote.
- Animations are cut when someone's device asks for reduced motion.
- Tests fail if a theme's text, controls or graph colors fall below WCAG AA contrast.
- An automated check with axe in January 2027 found no violations on the main pages, in all three themes.

## Under the hood

- **Votes can't be faked with numbers.** The browser sends the options in order, and the server works out each rank. Every option must appear exactly once.
- **Bad reception is fine.** Each vote has its own ID, so sending it again updates it instead of counting it twice. Results stay on screen if the connection drops.
- **A random pick sticks.** The server makes and saves it, so reloading can't change it. It only lapses if later votes change the tie.
- **Security is built in.** Links use random 128-bit tokens, and all input is validated on the server. The site also has a strict Content Security Policy, rate limits and bound SQL values.
- **It fits the free plan.** Votes are usually well under 1 KB, and every lookup uses an index.

## Run it locally

You need Node.js 22.13 or newer.

```sh
npm install
npm run db:migrate:local
npm run dev
```

Open <http://localhost:3000>. Local data stays on your machine.

### See your polls

While `npm run dev` is running, <http://localhost:3000/debug> lists every poll in your local database. The page is left out of production builds. To list the titles and vote counts of live polls, run `npm run polls:live`, which needs your Cloudflare login.

### Check your work

`npm run check` runs formatting, lint, type and unit checks. `npm run test:e2e` builds the site and runs the browser tests in your installed Google Chrome. They use your local database and delete the polls they make.

### Add a theme

Components use tokens such as `bg-surface` and `text-brand`, never a specific color. To add a theme, copy a block in [`themes.css`](src/styles/themes.css), change its values, list it in [`themes.ts`](src/lib/themes.ts), and pick an icon in [`theme-select.tsx`](src/components/theme-select.tsx). Tests fail if a token is missing or a color pair falls below WCAG AA contrast.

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
| `docs/images`    | Screenshots for this page                       |
| `e2e`            | Browser tests of the main flows                 |
| `src/debug`      | A list of local polls, for development only     |
| `src/styles`     | Theme tokens and global styles                  |
| `migrations`     | Database schema                                 |

## Credits

The fonts, Urbanist and Epilogue, are used under the SIL Open Font License.

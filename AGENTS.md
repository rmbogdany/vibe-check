# Working on Vibe Check

- Scoring lives in `src/lib/scoring.ts` with tests beside it. Keep scoring math out of components.
- Validate all input in `src/lib/validation.ts`, and keep all SQL in `src/server/poll-store.ts` with bound values. The exception is `src/debug`, which must never reach a production build.
- Never send the results token to the respond page.
- Use theme tokens, never raw colors, in components.
- Keep tap targets at least 44px, and make everything work by keyboard.
- Prefer the platform or a few lines of code over a new dependency.
- Run `npm run check` before committing.

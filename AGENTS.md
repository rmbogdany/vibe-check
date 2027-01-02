# Working on Vibe Check

- Scoring lives in `src/lib/scoring.ts` with tests beside it. Keep scoring math out of components.
- Validate all input in `src/lib/validation.ts`, and keep all SQL in `src/server/poll-store.ts` with bound values.
- Never send the results token to the respond page.
- Use theme tokens, never raw colors, in components.
- Prefer the platform or a few lines of code over a new dependency.

## Accessibility

Meet WCAG 2.2 AA on every page, in every theme.

- Make everything work by keyboard, including ranking, with a visible focus ring. Dragging always needs a button alternative.
- Keep tap targets at least 44px.
- Use real HTML elements first: buttons for actions, links for navigation, and headings in order. Add ARIA only when HTML can't do it.
- Label every field and icon button. Hide decorative icons from screen readers.
- Never lose focus. When the page changes or the focused element disappears, move focus somewhere sensible.
- Announce results, errors and loading to screen readers. An error says what to fix and is tied to its field.
- Never use color alone to show meaning. Keep text contrast at 4.5:1 or more, and graphics and controls at 3:1 or more.
- Respect reduced motion, and keep pages usable at 200% zoom and 320px wide without sideways scrolling.
- `e2e/accessibility.spec.ts` checks the main screens with axe in every theme, and checks layout, tap targets and focus at 320px and 200% zoom. Add each new screen or state to it, and fix every violation.
- Automated checks miss things. Before finishing an interface change, try it with only the keyboard and look at it at 320px wide.

## Testing

- Test every change in behavior. Logic, validation and queries get a unit test beside the file (`*.test.ts`). Anything people see or do gets a browser test in `e2e`.
- For a bug fix, first write a test that fails because of the bug.
- Cover what can go wrong too: bad input, a lost connection, a deleted poll, and keyboard use.
- Before committing, run `npm run check` and `npm run test:e2e`. Both must pass.
- Never skip, delete or loosen a test to make it pass. If a test is out of date, say why when you change it.
- If something couldn't be tested, say so.

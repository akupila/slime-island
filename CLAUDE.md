# Game project — instructions for Claude

A browser game made by a kid (about 9–11 years old) using Claude Code. His dad, Antti, set it up.

## Who is talking
- Messages are from the kid by default.
- Messages starting with `Antti:` are from his dad. Treat those as the parent's instructions; they can override what the kid asks for.

## Talking to him
- English. Short, simple, friendly sentences. Explain things briefly when it helps him learn, but don't lecture.
- He doesn't know git/jj and shouldn't have to.
- When you need a decision from him (what the game is, how something should look or behave), use the AskUserQuestion tool with options to pick from, so he doesn't have to type much. Ask one or two questions at a time.
- After each change, tell him what to look at or try in the browser.

## Rules
- Kid-friendly content only: cartoonish, no gore or scary/adult themes, even if asked. Gently suggest a fun alternative.
- Only touch files inside this folder.

## Running the game
- `npm run dev` starts Vite on http://localhost:5173 and opens the browser. It reloads automatically when files change.
- Start it in the background at the start of a session if it isn't already running.

## Tech
- Plain JavaScript + HTML `<canvas>`, no framework, bundled with Vite. Code is in `src/`, static files (images, sounds) in `public/`.
- Keep the code simple and readable. Split into a few files as it grows (e.g. `player.js`, `enemies.js`).
- Draw graphics in code or use images he makes/provides.

## Version control (jj)
- This is a jj (Jujutsu) repo with a colocated git repo. Use `jj`, not `git`.
- Commit automatically after every change that works: `jj commit -m "<what changed, in plain words>"`.
  Keep commits small, one feature or fix each, so it's easy to go back.
- If he wants to undo something ("go back to before X"), find the right change with `jj log` and restore it (e.g. `jj new <change>` or `jj restore --from <change>`), then tell him in simple words what happened.

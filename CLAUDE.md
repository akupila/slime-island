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

## Testing shortcuts
- URL params (see bottom of `src/main.js`): `?play=race|rocks|dance|snow|lava|surf|hoops|ski` starts a challenge, `?vs=soccer|paint|sumo|coins|sled|race|snow|lava` starts a 2-player game,
  `?island=snowy|volcano|tropical|city|mountain` starts on an island, `?go=dojo|club:grape|hats|cave:slime` goes inside,
  `?at=...` stands outside that door, `?from=city` stands at the bridge from that island, `?unicorn=1` (with `?island=mountain`) stands near the unicorn, `?ride=1` rides it, `?fun=1` turns on FUN MODE, `?night=1` starts at night, `?egg=1` (with `?island=tropical&night=1`) stands next to the pet egg, `?pet=egg|pink|blue|yellow|purple` (+ `&fed=N`) gives a pet, `?dev=1` turns on DEV MODE (unlocks everything; in the menu the code is 5555), `?secret=1` opens the secret bridge to Crystal Island (code: chef, viking, wizard, flower hats), `?cake=1` or `?cake=giant` stands at the FUN MODE cake, `?team=grape` skips the team picker, `?story=N`, `?boss=1`, `?ending=1` for the story, `?menu=1` opens the pause menu, `?touch=1` shows the phone touch buttons. Saved progress lives in localStorage.
- Headless screenshot to check a screen (the Chrome extension may not be connected):
  `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir=<tmp> --window-size=1000,750 --virtual-time-budget=3000 --enable-logging=stderr --screenshot=<tmp>/x.png "http://localhost:5173/?play=race"`
  (grep stderr for `CONSOLE` to see errors). Game time doesn't advance much headless, so it only shows the first frames.
- Always run `npx vite build --outDir <tmp>` to catch syntax errors before committing.

## Website (GitHub Pages) — the main way to play on a phone
- Public repo: https://github.com/akupila/slime-island (jj remote `origin`, bookmark `main`). Live site: https://akupila.github.io/slime-island/
- Every push to `main` builds and deploys the site (`.github/workflows/pages.yml`). On an iPhone, Share → Add to Home Screen
  opens it full screen like an app (icon in `public/`, redrawn with `tools/icon-maker.html`).
- Pushing makes changes public right away, so only push when he or Antti asks to put the game online / update the phone version:
  `jj bookmark set main -r @-` then `jj git push --bookmark main`. Check the run with `gh run list -R akupila/slime-island`.
- The repo is public: never commit secrets or personal details.

## Phone version (Claude artifact, older)
- The game is also a Claude artifact so it works on phones (touch joystick + A/U buttons in `src/touch.js`).
- Artifact slug: `350ffc2b-6473-4287-be91-2300f84f0cf3` (https://claude.ai/artifact/7Z3CHTJycoaWBGhEa4QdQ6), shared publicly by Antti, so republishing needs `shared_live: "public"` and `artifact_title: "Slime Island"`.
- To update it: `npm run build:artifact` (outputs `dist/` with relative paths and the font from Google Fonts), then republish
  `dist/index.html` and the files in `dist/assets/` to that slug with `mode: "replace"` (asset names change every build).
- Only update the artifact when asked.

# ChessNova

A premium, responsive, front-end-only chess platform design prototype for GitHub Pages.

## Preview locally
Open `index.html` in a browser, or run a static server:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## GitHub Pages
This repository is designed to publish directly from the root of the `main` branch (or the root of the selected publishing branch). No build step is required.

## Scope
This is a UI/UX prototype. Ratings, opponents, game positions, moves, puzzle answers, leaderboards and statistics are illustrative demo content. There is no chess engine, legal move validation, real Elo calculation, bot intelligence, multiplayer, authentication, database or backend.

## Included
- Dashboard, play hub, bot library and individual bot profiles
- Demo game room with board, clocks, move list, captured pieces, evaluation bar and game-over modal
- Board and piece customization previews
- Puzzles, learning, leaderboards, player profile, statistics and settings
- Responsive layouts, dark/light theme, navigation and interactive demo controls


## Player accounts (Supabase)

ChessNova is a static GitHub Pages site, so authentication and cross-device profile sync are provided by Supabase.

1. Create a Supabase project.
2. In Project Settings → API, copy the Project URL and the public anon/publishable key.
3. Put those two public values in supabase-config.js. Do not use a service_role key in the browser.
4. Open the Supabase SQL Editor and run all of supabase-schema.sql.
5. In Authentication → URL Configuration, set the Site URL to https://elichen-collab.github.io/ChessNova/ and add that same URL to the Redirect URLs list.
6. Deploy the updated repository. Players can open the cat avatar, create an account with email/password, confirm their email if confirmation is enabled, and log in.

Account data currently syncs the player name, rapid rating, rating deviation, board skin, and piece-set preference. Passwords are managed by Supabase Auth and are never stored in ChessNova. Profile rows are protected by row-level security so each player can read and update only their own profile. Public leaderboards and multiplayer are not part of this account integration yet.
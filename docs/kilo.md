# KILO: Final Delivery and Handoff
 
**Project:** Birdwatching Simulator
**Course:** CIS 486
**Final release tag:** `v1.0-capstone`
**Team:** `Ethan / emullins4`
**Date submitted:** `12/01/2026`

## 1. Quick links
 
| What | Link |
|---|---|
| Production app | https://ethan.barrycumbie.com |
| DEV app (Render) | https://birdwatching-simulator.onrender.com/ |
| Repository | https://github.com/edmullins/Birdwatching-Simulator |
| Final release | https://github.com/edmullins/Birdwatching-Simulator/releases/tag/v1.0-capstone |
| Capabilities | [Section 4](#4-capabilities) |
| What changed after JULIETT | [Section 12](#12-what-changed-after-juliett) |
| Known issues | [Section 13](#13-known-issues-and-limitations) |
| Next steps | [Section 14](#14-next-steps) |
| Open issues | https://github.com/edmullins/Birdwatching-Simulator/issues |
| Actions runs | https://github.com/edmullins/Birdwatching-Simulator/actions |
 
---
 
## 2. What it does
 
Birdwatching Simulator is a single-player, browser-based birdwatching game. Each scene is built from layered real-life photos (a background, occlusion layers, and bird sprites). The player scans the scene and **zooms in through a binocular-shaped mask**, then type birds name to score points based on rarity.
 
- Each level gives the player **5 minutes** to find/identify a minimum number of birds by typing their name.
- Birds get smaller, more distant, more obscured, and more evasive as levels progress.
- The background location changes every 10 levels.
- Rarity tiers: **Basic, Rare, Epic, Legendary**. Higher rarity means more points and lower spawn probability.
- Failing to reach the minimum ends the run; the level reached is submitted for the leaderboard.
**Zoom controls**
 
| Device | How to zoom |
|---|---|
| Desktop | Hold **Spacebar**; the binocular mask follows the mouse |
| Mobile / touch | **Press and hold a finger** on the scene; the mask follows the finger *(added after JULIETT, see [Section 13](#13-what-changed-after-juliett))* |
 
## 3. Users
 
| User | What they do |
|---|---|
| Player | Registers or logs in, plays, runs appear on the leaderboard |
 
## 4. Capabilities
 
Status values: **Done**, **Partial**, **Not started**. Confirm each row against the production app before submitting.
 
| Capability | Status | Notes |
|---|---|---|
| Layered scene rendering (background, occlusion, birds) | `[Partial]` | CSS-composited layers |
| Desktop spacebar zoom with binocular mask | `[Done]` | CSS scale of the existing layer, no asset reload |
| **Mobile press-and-hold zoom** | `[Done]` |
| Bird click scoring by rarity | `[Done]` | |
| Level timer and difficulty scaling | `[Partial]` | |
| Account registration/login (sessions) | `[Done]` | `express-session` + `connect-mongo`, passwords hashed with bcrypt |
| Leaderboard (max level reached) | `[Done]` | |
| Server-side run validation / anti-cheat | `[Done]` | Flags runs instead of rejecting them |
| Bird seeding and thumbnail scripts | `[Done]` | `npm run seed:birds`, `npm run thumbs:birds` |
| Tamagotchi / pet care | `[Partial]` | Post-MVP in design doc |
 
## 5. Architecture
 
```mermaid
flowchart LR
    Player[Browser: desktop or mobile] -->|HTTPS| Host[Production host]
    Host --> App[Node.js + Express 5 server.js]
    App -->|static files| Public[public/: game client, assets]
    App -->|REST API| Routes[src/: routes, models, logic]
    Routes -->|Mongoose| DB[(MongoDB)]
    App -->|sessions| DB
    GH[GitHub: main branch] -->|GitHub Actions| Host
```
 
**Repository layout**
 
| Path | Purpose |
|---|---|
| `server.js` | Express entry point |
| `src/` | Server code (routes, models, logic) `[VERIFY: list subfolders]` |
| `public/` | Browser client: HTML, CSS, JS, image assets |
| `scripts/` | One-off maintenance scripts (seed birds, sync indexes, make thumbnails) |
| `docs/` | Documentation, including this file |
| `.github/workflows/` | CI/CD pipeline definition |
| `.env.example` | Names of required environment variables (no values) |
 
## 6. Major dependencies
 
| Package | Role |
|---|---|
| Node.js (ESM, `"type": "module"`) | Runtime. Pin version: `[FILL IN, e.g. 20.x or 22.x]` |
| `express` ^5 | Web server and REST API |
| `mongoose` ^9 | MongoDB models and queries |
| `express-session` + `connect-mongo` | Login sessions stored in MongoDB |
| `bcrypt` / `bcryptjs` | Password hashing (both are installed) |
| `dotenv` | Loads `.env` locally |
| `sharp` (dev) | Image resizing / thumbnail generation |
| `nodemon` | Auto-restart in development |
 
## 7. Required environment variables (names only, NO VALUES)
 
| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development` locally, `production` when deployed |
| `PORT` | Port the server listens on (3000 locally) |
| `MONGODB_URI` | MongoDB connection string |
| `MONGODB_USERNAME` | MongoDB database user |
| `MONGODB_PASSWORD` | MongoDB database password |
| `SESSION_SECRET` | Signs session cookies; must be long and random in production |
 
Where these are set: **local** `.env` (git-ignored); **production** `[GCP service]`; **DEV** `[Render dashboard environment tab]`.
 
## 8. Local setup
 
Prerequisites: Node.js `[version]`, npm, and access to a MongoDB database (Atlas or local).
 
```bash
git clone https://github.com/edmullins/Birdwatching-Simulator.git
cd Birdwatching-Simulator
npm install
cp .env.example .env        # then fill in the values yourself
npm run dev                 # http://localhost:3000
```

Other commands: `npm start` runs the production server (`node server.js`). `npm test` is a placeholder; there are no automated tests yet.
 
## 9. Database and data
 
MongoDB, accessed through Mongoose. Collections from the design doc:
 
| Collection | Holds |
|---|---|
| `users` | username, email, password hash, `isAdmin`, stats (`maxLevelReached`, `highScore`) |
| `birds` | name, species, scale range, rarity, visibility, pet care stats |
| `runs` | user, level reached, timestamps per level, birds found, `status` (`valid` / `flagged`) |
| `sessions` | Login sessions (created by `connect-mongo`) |
 
- **Seed data:** `npm run seed:birds`.
- **Indexes:** `npm run sync:indexes` (run after schema changes).
- **Personal data:** the `users` collection contains password hashes. Handle exports accordingly.
## 10. Deployment
 
**Release pathway**
 
`DEV tested` → `reviewed` → `MAIN` → `GitHub Actions` → `GCP production` → `verify` → `tag/release`
 
| Environment | URL | Deploys from | Notes |
|---|---|---|---|
| DEV | https://birdwatching-simulator.onrender.com/ | `[DEV]` | Render; free tier may cold-start |
| Production | https://ethan.barrycumbie.com | `main` via GitHub Actions | N/A |
 
- **Workflow file:** `.github/workflows/main.yml`
- **Post-deploy verification checklist:**
  - [ ] Home page loads over HTTPS
  - [ ] Register and log in
  - [ ] Play a level; desktop spacebar zoom works
  - [ ] Mobile press-and-hold zoom works on iOS Safari and Android Chrome
  - [ ] Typing a bird name scores points
  - [ ] Run submission updates the leaderboard
  - [ ] No errors in the server logs
**Rollback:** revert the bad commit on `main` (or redeploy the previous good commit/tag) and let Actions redeploy.
 
## 11. Integrations
 
| Integration | Used for |
|---|---|
| GitHub (repo + Actions) | Source control, CI/CD, releases|
| GCP | Production hosting|
| MongoDB `[Atlas]` | Database |
| Render | DEV hosting |
| Course subdomain (`ethan.barrycumbie.com`) | Public production URL |
 
No third-party APIs.
 
## 12. What changed after JULIETT
 
| Change | Why |
|---|---|
| **Mobile press-and-hold zoom.** Pressing and holding a finger on the scene now activates the same binocular zoom that Spacebar provides on desktop. The mask follows the finger; releasing exits zoom. | The game was effectively unplayable on phones because zoom required a keyboard |
 
## 13. Known issues and limitations
 
Being honest here is deliberate: a diagnosed limitation is better than hidden broken behavior.
 
| Issue | Impact | Suggested fix |
|---|---|---|
| No automated tests (`npm test` is a placeholder) | Regressions are caught only by manual play | Add tests for run validation and scoring first |
| `bcrypt` and `bcryptjs` are both dependencies | Redundant; extra install weight | Keep one, update imports |
| `sharp` is a dev dependency | If uploads resize images at runtime, a production install that skips dev deps would fail | Confirm usage; move to `dependencies` if used at runtime |
| README still says "Status: development" and lists open questions (upload bounds, occlusion limits, moderation approach, REST spec) | Misleading for a new maintainer | Update README to link to this file; resolve or re-file the open questions |
| Render DEV may cold-start slowly (free tier) | First load can take a while | Expected; document for demos |
 
## 14. Next steps
 
Suggested order for the next team:
 
1. Add automated tests for server-side run validation, scoring, and auth.
2. Clean up dependencies (see Known Issues) and pin the Node version in `package.json` (`engines`).
3. Update the README and resolve the open design questions.
5. Finish any post-MVP features.
6. If a permanent public deployment is wanted, migrate to a domain and hosting you control (course subdomains are temporary).
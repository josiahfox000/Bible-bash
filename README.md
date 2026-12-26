# Bible Bash

An over-the-top 16-bit brawler for 1 to 12 people, plus CPU fighters. The TV shows the fight, and everyone's phone is their controller. Last disciple standing wins.

## Playing
1. Open the game website on a laptop, cast that tab to the TV (or use HDMI), and click to start.
2. Everyone scans the QR code, types a name, picks a disciple and hits READY.
   Tap **- / +** next to CPUS to add computer fighters. They give up their spot, or their disciple, if a person wants it.
3. Vote for a map. Then fight.

**All vs Goliath** (switch it on the pick screen): everyone on one team, no hurting each other. Three waves of Philistines, then Goliath. Knocked-out players come back with one life after each wave. One person can play it alone.

Controls: joystick to move (pull down to drop through a platform), JUMP (tap again in the air to double jump), FIGHT to hit or to grab the weapon you're standing on.

Host: move the mouse for the buttons. **Space** starts early, **+ / -** adds or removes a CPU, **G** switches mode, **M** music, **F** full screen.

## Developer notes
- `npm run build` builds into `dist/`. `npm test` runs the rules. `npm run e2e` plays a full game with a TV and phones.
- `?net=local` runs without Firebase, with every phone as a tab in the same browser.
- `src/core` is the rules (no drawing), `src/tv` is the screen, `src/phone` is the controller, `src/net` is the connection. Weapon numbers are at the top of `src/core/sim.js`; map layouts are in `src/core/stages.js`; the waves and Goliath are in `src/core/waves.js`.
- All art is drawn by code (`src/tv/rig.js`, `stageart.js`). Audio is pre-rendered by `tools/make_*.py`; the announcer uses the Kokoro voice model (Apache 2.0).
- Shares Deep Spot's Firebase project and its published rules (`database.rules.json` is a copy). Rooms are prefixed `BB-`. Controls go over a direct phone-to-TV link when possible, and through Firebase when not.

## Joining late and specials
The QR code and room code stay on the TV the whole time. Anyone who joins mid-match picks a disciple and is in the next round.

Every disciple has a special. The blue bar fills by staying alive and by doing damage (dying halves it). When it is full, a SPECIAL button shows up on that phone. The rules are in `src/core/specials.js`, the drawing in `src/tv/specials.js`.

## Maps
Twelve of them. Layouts are in `src/core/stages.js`, hazards in `src/core/hazards.js` (the first three are in `sim.js`), art in `src/tv/stageart*.js`. Leviathan is the odd one out: its floor is eaten, tilts, sinks and is replaced by another ship (`devour` in `hazards.js`, `sim.ship`, art in `stageart4.js`; `dev/leviathan.js` draws the whole attack). In the Garden of Eden, ripe fruit on the trees gives 15 health back when you touch it.

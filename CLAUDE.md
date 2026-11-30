# Tavern Table (repo: party-sheets): rules for Claude sessions

Shown to players as **Tavern Table** (Guy, 2026-11-25; formerly Party Sheets). Code, storage keys, the Worker and the
repo keep the old `party-sheets` names (changing them would break saves, links and Face ID). Phone character sheets for Guy's D&D group (one table, not a public product). UI in English. Guy writes in Hebrew:
answer in Hebrew. GitHub Pages serves `main` (repo root, no CI build). The PRD is a Claude doc: "Party Sheets — PRD".

- Edit `src/`, then `npm run build`: `app.js` and `dice3d.js` are committed and must match `src/` (a test checks).
  The build sets `VERSION` in `sw.js` from the files' content. New files the page needs go in `FILES` in `sw.js`.
- Rules are data in `src/content/`, applied by `src/engine/engine.js` (pure, no DOM). A character stores only its
  choices and state; never store a derived number. Every derived number keeps its `sources`.
- Content: the SRD 5.2 (CC-BY-4.0) plus, by Guy's decision (2026-11-23, a private app for his groups), the 2024
  Player's Handbook subclasses, feats and backgrounds (all 16, `src/content/backgrounds.js`) as **mechanics in our own words** (`source: 'PHB 2024'`, shown with a PHB
  tag), and every official expansion subclass (`src/content/ext-subclasses-*.js`, `expansion: true`, tagged with its
  book; older ones follow the 2024 rule: features below level 3 arrive at 3). Never paste book text or flavor text;
  summaries say what it does, with the numbers.
- Homebrew (Guy's table, 2026-11-30): 4 backgrounds from "Plane Themes Backgrounds" (Scientist, Wayfarer Guildmember,
  Horizon Walker, Multiversal Envoy) in `src/content/backgrounds.js`, `source: 'Homebrew: Plane Themes'`, shown with a
  Homebrew tag, open to everyone. New homebrew gets a `Homebrew: …` source and a SHORT entry in `src/ui/common.jsx`.
- Look (release 1 of the plan in the Claude doc "Tavern Table — next update plan", Guy approved 2026-11-25): a tavern
  at night palette, fonts Cinzel (titles) / Atkinson Hyperlegible (text) / JetBrains Mono (numbers) from Google Fonts
  (the service worker keeps them for offline). Names in an adventurous fantasy tone, not high English: the Tavern
  (home), Tables (groups), The Fight (initiative), Your turn, Catch your breath / Sleep it off (rests), Tavern settings
  (this phone's settings). On phones the sheet's tabs sit at the bottom.
- Avatars (`src/engine/avatar.js` pure, `src/content/avatars.js` our layers, UI `src/ui/avatar.jsx`): DiceBear
  "Adventurer" (Lisa Wischofsky, CC BY 4.0, credited on the home page) + our class mark (hat, hood, horns…), species
  marks and the class color. A character stores only `avatar: { seed, hair, hairColor, skin, eyes, mouth, glasses,
  layer }`; with none, the look comes from its id (same on every phone). A photo or emoji (`portrait`) still wins when
  chosen. "Your look" in the wizard's first step and in the character settings. After drawing layers: `node
  scripts/avatars.mjs` → screenshots/avatars.png, check it by eye.
- Living avatar (release 2; `src/engine/avatar-state.js` pure + tests, UI `src/ui/live-avatar.jsx`): the ring is the
  HP (green → gold at half → red at a quarter → grey at 0, death-save pips), badges for concentration, Rage, spells
  on them and conditions; one-time effects with words (−7, +5, Your turn!, Critical!, Bless ends, Level 6!) from
  `avatarEvents(prev, next)`. Only the phone's own sheet (`live`) plays sounds and listens for `tt-fx` (criticals and
  natural 1s from app.jsx roll()). Sounds are Web Audio tones (`src/ui/fx.js`, no files), on by default, with a
  short buzz on Android; Tavern settings turns both off. Reduce motion: no movement, the words stay. The sheet opens
  with the hero strip (avatar, how hurt in a word, concentration/Rage/conditions chips); the avatar also shows in the
  fight order, the runner's list and the DM cards.
- Icons: game-icons.net (CC BY 3.0, credited on the home page). `node scripts/pick-icons.mjs` copies the ones in use
  into `src/content/icons-data.js` (the page carries only those; no CDN). Use `<GameIcon id="w.longsword" />`.
- Saves: IndexedDB `party-sheets` (localStorage fallback). The character shape has `v: 1`; a change to it must read
  older characters too. Backups must keep importing.
- Dice thrown on screen take their result from the physics (`readTop`), never a separate random number.
- A new class or rule needs a sample character in `tests/engine.test.mjs` with numbers checked against the SRD.
- Campaign checks: `tests/campaign.test.mjs` levels one character per class 1→20 against an oracle typed from the
  SRD tables (scores, HP, AC, saves, attacks, slots, resources, rests, fights); `npm run campaign` does a Cleric and a
  Fighter 1→20 through the real Level up sheet with a fight at 5. Run both after any rules change.
- Before pushing: `npm test`, `npm run smoke`, `npm run smoke:rooms` and `npm run a11y` (and `npm run campaign` after rules changes), and look at screenshots/ after UI changes. After a
  release: `node scripts/live.cjs` (the real site, iPhone 13 Pro, SE and an Android Pixel 7; it also checks the bottom
  tabs and a sheet's last button are on screen).
- Level-up UX (`src/engine/levelup.js` `levelDiff` + `headlines`, UI `src/ui/levelup.jsx`): the card after "Become
  level N" and the next-level preview on the sheet both come from `levelDiff`, so they agree; `state.leveledAt` shows a
  "What's new" link for a day. The plan for the next UX steps is the Claude doc "Party Sheets — Level-up UX plan".
- Play style and advice (`src/content/builds.js` 37 paths, `src/engine/advice.js`): after picking a class the player
  answers "How do you want to play?" (`ch.build`, a choice). `recommend` / `recommendAsi` / `recommendSpells` tag up to
  3 options per choice with a reason in real numbers; no path → the class's first path. A path's expansion subclass
  falls back to a core one when the group hasn't allowed expansions.
- Term cards (`src/content/glossary.js` ~118 terms in our own words, `src/engine/explain.js` "For you" lines that call
  `derive()` with the item swapped in, UI `src/ui/glossary.jsx`): ⓘ on armor and conditions, weapon properties as
  links, "What it is" in the how-it's-made sheets, a searchable Rules glossary (📖 on the sheet, Table settings).
- Landing page (`src/ui/landing.jsx`, release 3): a first visit with no characters and no account sees it: the 12
  class avatars, Start / Sign in, "Try a turn" (a demo rogue against a goblin with the real engine and dice, nothing
  saved), 5 points, 8 screens with a line each (`landing/*.jpg`), Share, credits. Shown once (`ps.seenLanding`), never
  on invite, DM or restore links; "About Tavern Table" in Tavern settings reopens it. The screens come from the test
  runs: `npm run smoke` and `npm run smoke:rooms`, then `node scripts/shots.cjs` (re-run after UI changes). Link
  previews: `node scripts/og.cjs` (with avatars) and the og: tags in the .html pages. Test scripts set
  `ps.seenLanding` except smoke, which checks the landing page.
- Print / PDF (release 3; `src/engine/print.js` pure + tests/print.test.mjs, UI `src/ui/print.jsx`): from the
  character settings, a paper sheet in our own design (no official frames or logo), A4 or Letter: page 1 numbers,
  skills, attacks, resources with tick circles; page 2 features, gear, notes; page 3 spells with slot circles. All
  numbers from derive(). smoke prints a real PDF and counts its pages.
- Feat spells (`src/content/feat-spells.js`, `featSpellsOf` in `src/engine/spells.js`): Magic Initiate, Fey/Shadow
  Touched, Ritual Caster, Telepathic, Telekinetic pick real spells (choices of kind `spell`; options read the feature's
  own picks via `c.own(key)`, a background's `featChoice` fixes Magic Initiate's list). `d.featSpells` carry their own
  ability, DC, attack and free-cast resource; the Spells tab shows them under "From feats" (also for non-casters).
- Changing scores and skills after the hero is made (Guy, 2026-11-30; `src/ui/edit-stats.jsx`): ✎ Change on the Checks
  tab (and "Change scores" in an ability's math sheet). Stored as choices: base `ch.scores`, `ch.scoreBonus` { STR: n }
  (shown as "Your change", total 1–30) and `ch.skillEdits` { id: 'none' | 'prof' | 'expertise' }, which win over class,
  background and feats in `derive()` (an added skill's source is "Added by you"). "Undo my changes" clears skillEdits.
- Advantage is tracked per character (`state.edge`: + advantage, − disadvantage, the sheet's tracker). While it isn't
  0, every d20 roll first asks whether it applies (app.jsx `askEdge`); there is no global Advantage switch.
- "Start my turn" (`src/ui/turn.jsx`): move → pick an attack or cantrip → roll to hit → Hit/Miss (crit/NAT 1 handled)
  → damage → next attack (Extra Attack) → bonus action → done. Same roll() as the sheet. 3D dice are on by default
  wherever WebGL works (Reduce motion doesn't turn them off; the tray can).
- **The turn** (`src/ui/turnstate.js`, pure + tests/turn.test.mjs; `TurnBar` on My Turn and Spells): `state.turn` =
  { action, bonus, reaction, slot, moved, dash, spent }. New turn when the fight reaches you, on "Start my turn", or
  "New turn". Casting takes its part of the turn by casting time (`timeKind`) and, with a slot, the turn's one slot
  (2024: one spell slot a turn; cantrips and feat free casts don't count); features take theirs by `kind`; the turn
  guide's attack takes the action (Extra Attack inside it); Action Surge gives the action back. Using something already
  used asks first (`allowed`, confirm: the DM may allow it). One damage/healing roll per casting, then "who gets it"
  (`Deliver`: heal yourself at once, others/enemies as claims). After a slot spell, features with `onCast` are offered
  (`AfterCast`: Glamour's Beguiling Magic after Enchantment/Illusion, paid with its use or `alt` Bardic Inspiration,
  the condition sent as a claim). Claims carry `heal` / `condition`; those never apply automatically.
  Once-per-turn features (`perTurn`: set by the content, else read from "once per turn" in the summary) lock in
  `turn.once` until the next turn. Damage while concentrating rolls the CON save first (`concentrationDC`: 10 or half
  the damage, ≤ 30) and ends the spell on a fail; at 0 HP it simply ends.
- **Spells on friends** (`src/engine/buffs.js` pure, `buff` on spells in `src/content/spells.js`, checked against the
  SRD 5.2.1): a buff lives on the target, `state.buffs` [{ id, spell, name, from (caster's char id), fromName, conc,
  effects, note, until, after }]; effects are resolved numbers (`on`: ac, acMin, acBase, speed, hpMax, tempHp, attack,
  save, check, damage, resist), so `derive()` never needs the caster's sheet; every number keeps its source ("Shield of
  Faith (from Mira)"). Dice buffs (Bless, Bane) ride on d20 rolls as `dice` (`rollD20With` in src/dice.js). Casting
  picks targets (`BuffTargets` in spells.jsx): you at once, a party member through `POST /rooms/:id/characters/:t/buffs`
  (only for your own caster, X-Owner; cleaned by `cleanBuff`, ≤ 12 per character, ≤ 4 KB), an enemy as a claim with a
  condition (Bane, Reduce). Concentration ending anywhere (new concentration spell, failed CON save, 0 HP, Rage, long
  rest, End) goes through the sheet's `setState` → `endConcentration`: own buffs go at once, the others queue in
  `state.concEnds` and are DELETEd (`?from=<caster>&conc=1`) with retries. Haste leaves its lethargy (`after`); Shield
  and Parry last `until: 'turn'`; `turnStartPatch` runs at each new turn (Heroism's temp HP). Rage is a buff on yourself.
- **Rules triggers** (`src/content/triggers.js`, applied by `src/engine/riders.js`, tests in tests/rules-audit.test.mjs):
  ON_HIT (offered right after "Hit" in the turn guide: Sneak Attack, Divine Strike, GWM, Hunter's Mark/Hex while
  concentrating, smite spells with `afterHit` and a slot…; cost, bonus action and once-per-turn enforced), ON_HURT (the
  HP sheet's "You were hit": Shield, Uncanny Dodge, Deflect, Parry…), AT_ZERO, ON_CAST, DAMAGE_REDUCTION (Heavy Armor
  Master). Damage taken: reductions → halving → resistance → vulnerability (`finalDamage`). `spellDamage` effects add a
  modifier to a spell's damage (Potent Spellcasting, Empowered Evocation, Agonizing Blast, Elemental Affinity); `adv`
  effects give advantage (Danger Sense, Feral Instinct). A new feature that fires on a hit, when hit or after casting
  gets a line in triggers.js and a test.
- Heights on phones: never size by `vh` alone (it slides under Safari's and Chrome's toolbars): every vh has a `dvh`
  twin after it (tests/layout.test.mjs checks style.css).
- Phones (≤ 599 px): the sheet's top is a sticky app bar (`.char-top`; the tabs stick under it at `--bar-h`, measured
  by a ResizeObserver), tighter spacing, and each attack folds its math/properties/mastery behind ⓘ (`.attack.open`).
  Design for the iPhone 13 Pro (390 px, Guy); live.cjs also checks the SE so nothing breaks there.
- Wizard: the Next button is never `disabled` (`aria-disabled` instead). Whatever a step still needs carries
  `data-need="true"` + `data-key`; Next too early adds `.show-missing` (red outline + "Needed to continue") and scrolls
  there; answering one scrolls to the next open one. Scroll with `scrollToEl` (vertical only).
- Spellcasting: class data in `src/content/casters.js`, spells in `src/content/spells.js` (SRD only, own words),
  the math in `src/engine/spells.js` (`spellcastingOf`, `spellRoll`). A character stores `spells: { cantrips, prepared }`
  and `state.concentration`; slots are resources `slot-N` / `pact-slots` in `state.used`.
- Accuracy: rules were audited against the SRD 5.2 PDF on 2026-11-23. When adding content, check the PDF, not memory.

## Groups (rooms) — server in `server/`

- Cloudflare Worker `party-sheets-sync` (https://party-sheets-sync.guyyyy15-web.workers.dev) + D1 `party-sheets`
  (WEUR). Never touch other Workers/D1/R2 on the account (nekamot-sync, chatzer-sync, squad-journal…).
  Deploy: `cd server && npm run deploy` (remote migrations, then wrangler deploy). Schema changes go in a new
  `server/migrations/NNNN_name.sql`; never edit an applied one.
- Not encrypted (Guy's call): characters are plain JSON. The server keeps only SHA-256 hashes of the invite key,
  the DM key and each phone's owner key. Never log request bodies.
- **Every character is saved on the server** (Guy, 2026-11-23), in a group or not: `PUT/GET/DELETE /me/characters/:id`
  with the owner key (`X-Owner`), `GET /me/characters` to restore. The phone's copy is a cache for offline use. The
  sheet shows Saved / Saving… / Not saved with **Save now**; the home screen warns when something isn't saved.
  The cloud key link `#/restore/<ownerKey>` (Table settings) brings every character back on a new phone; a restored
  character keeps its key in `ch.ownerKey` (local only). Deleting a character deletes it on the server; leaving a
  group (or the admin deleting the group) keeps it saved, with no group. Limit: 50 characters per owner.
- **Accounts** (`src/ui/account.js`, like Chatzer's saved duckling): a vault = { owner key, username, groups with
  their keys, the sign-in methods }, AES-GCM encrypted on the phone. Its id + key come from Face ID (passkey, WebAuthn
  PRF, salt `party-sheets-vault-v1`, rpId = location.hostname) or username + password (PBKDF2 600k on the phone).
  Server: `vaults` (ciphertext + owner_hash) and `usernames` (hash → vault) for unique names; it never sees the
  password or the contents. Signing in sets the owner key, restores the groups and `/me/characters`, and opens the
  latest character. The vault is re-saved when the groups change (`ps-rooms` event). Sign out clears this phone only.
  Passkeys are tied to the host `guyyyy15-web.github.io` (moving domains needs Related Origin Requests).
- Links: `#/join/<room>.<playerKey>` and `#/dm/<room>.<dmKey>`; the app clears them from the address bar.
  One room per character (`ch.roomId`, local only). Players see the party list; the DM sees every full sheet.
- DM quick actions (PATCH) may change only `hp`, `temp`, `conditions`, `inspiration`, `exhaustion`, `deathSaves`.
  Never choices or level.
- Sync (`src/ui/sync.js`, pure parts in `src/sync-core.js`): one request per sync. Send `diff(local, base)` (PUT,
  merged by field; `state` one level deeper) or fetch the server copy. Every 10 s and 0.8 s after a change; the DM
  screen refreshes every 5 s. The same `mergePatch` runs on both sides.
- **Initiative** (`src/encounter-core.js` pure + tested, UI `src/ui/initiative.jsx`, migration 0005): a third link per
  group, `#/init/<room>.<initKey>`, made (or remade) by the DM in Links (`POST /rooms/:id/init-link`, only its hash
  kept). Role `init` sees sheets without gold, items or notes (`privateless`) and may PATCH HP/conditions like the DM.
  One fight per room (`encounters`: JSON + rev; `PUT` with the last seen rev, 409 → re-apply). Players' rolls arrive by
  themselves (`POST …/encounter/initiative`, own character only) from the sheet's fight banner or the Init stat; every
  number can be typed by hand (real dice). Enemies by kind × count, no HP: `dmg` counts damage taken from 0 (healing
  down), the DM says when one falls (`dead`, skipped in the order). Players see the order, enemies' damage and
  conditions. Poll: runner 3 s, players 5 s.
  No enemy AC (Guy, 2026-11-25): each enemy has a look instead, `icon` (one of ENEMY_ICONS), `color` (ENEMY_COLORS) and
  a short `note` everyone sees, set when added and editable later (`setLook`, alone or for its whole kind). Players'
  rows are blue, enemies' red unless colored. A player's order sheet (`PartyOrder`) loads the party's sheets
  (`GET /rooms/:id?sheets=1`, `partySheet`: no notes, gold, item text, gifts or photo) every 5 s while open: HP,
  conditions, concentration → on whom (`state.concTargets`), spells on them; tap a hero for a read-only sheet.
  Attacks in a fight: when the turn reaches a player while their sheet is open, the turn guide opens by itself
  ("Who are you attacking?" → to hit → damage). The damage is POSTed to `…/encounter/claim`: with `enc.auto` it is added
  to the enemy at once, else it waits in `enc.claims` for the runner (✓ with the amount editable, or ✕). Players never
  get the claims list. The runner can take anyone out of the fight (tap their number → Remove).
- **SRD creatures** (Guy, 2026-11-26; `src/content/monsters.js`, 331 from the SRD 5.2, generated by `node scripts/monsters.mjs
  <open5e pages dir>` from Open5e's srd-2024 JSON, CC BY 4.0, then checked against the SRD 5.2.1 PDF: its `FIX` map holds
  the corrections; tests/monsters.test.mjs is the PDF oracle). Each has a picture from game-icons (`icon: 'g.…'`, picked by
  name, else by type; pick-icons.mjs copies them all). Add enemies: a search box (`findCreatures` in bestiary.js) → pick → count, HP
  average or rolled per creature. `npc.monster` (SRD id, a book's `tob2.…` or the table's `my.…`) + `npc.hp`: the runner alone sees HP and the stat block (AC, speed,
  attack buttons that roll to hit and damage, saves with DC/recharge, "Hits <hero>" → claim on that PC); `hideEnemies`
  never sends `hp`. At 0 HP the row asks "fell?" (the DM still decides).
- **The DM's creatures** (Guy, 2026-11-30; `src/ui/creatures.jsx`, `src/creature-core.js` pure + tests/creatures.test.mjs,
  `src/ui/bestiary.js`): "+ Creatures" searches the SRD (in the app), the open books in `bestiary.json` (≈2100, loaded on
  the first search, kept by the service worker; built by `node scripts/books.mjs <dir of Open5e pages per book>`:
  Black Flag SRD CC BY 4.0; Tome of Beasts 1 (2023) and 2, Creature Codex, Monstrous Menagerie under the OGL 1.0a, whose
  text and section 15 are in `ogl.html`; ToB3 left out, Open5e's copy lacks its actions) and the table's own. Not the
  official non-SRD books (Monster Manual etc.): the DM types those into their own creatures. ✎ copies any creature into
  the builder (every number, attacks, special moves with DC, resist, notes, picture; quick changes Elite / Tougher /
  Weaker / Minion via `applyTemplate`). The table's own: D1 `creatures` (migration 0006), `GET/PUT/DELETE
  /rooms/:id/creatures[/my.<id>]`, DM or Initiative link only, `cleanCreature`, ≤ 200 per room, ≤ 6 KB each.
  In a fight: `npc.side: 'ally'` fights with the party (green, players see its HP, its attacks hit enemies, the recap
  counts it as a hero); `npc.pic` is the picture (players' phones need no bestiary); `npc.mods` { ac, hit, dmg } changes
  one creature only ("Adjust this one", `setMods`/`setSide`, applied by `withMods`), never sent to players.
- **Fight log and recap**: `enc.log` (≤ LOG_MAX 300: dmg, heal, fell, hit-pc; crits marked) is written by applyClaim,
  hurt, setDead and the stat block; End fight (`endFight`) keeps the log, `recap(enc)` sums it (most damage, biggest
  hit, healer, tank, crits, who felled what). `src/ui/recap.jsx`: the card on the runner's screen and for players
  (the fight banner says "The fight is over · see the recap" for 6 h), Share → a 1080-wide PNG (navigator.share files,
  else a download; smoke:rooms saves it as screenshots/rooms-9b-recap-image.png).
- The DM deletes a group in Links (`DELETE /rooms/:id`: characters stay saved in no group, the fight goes); others
  can remove it from their phone; a group that answers 404 is forgotten. The wizard's 🗑 deletes a half-made hero.
- **Items** (`src/content/items.js` `cleanItem`/`itemLine`, UI `src/ui/items.jsx`, engine in `derive()`): a character's
  `items` [{ id, name, kind weapon|armor|shield|wondrous|potion|gear, base, bonus 0–3, ac, save, attune, attuned,
  equipped, qty, potion, desc, from dm|custom }]. Equipped weapons join the attacks (+bonus to hit and damage, with a
  source), worn armor/shield set AC (+bonus), wondrous items add AC/saves; an item that needs attunement works only when
  attuned (3 at most). Potions: Drink rolls the SRD healing dice and takes one off. The DM gives items from the DM
  screen (🎁 → `state.gifts`, a DM PATCH key, ≤ 10, ≤ 8 KB); the player's sheet shows each gift: Hold/Wear it, Into my
  bag, or Decline. Players add their own (tagged custom). Gear tab: items first.
- Logo: the d20 from game-icons (`ui.d20`; icons/icon.svg → `node scripts/icons.cjs`; og.png → `node scripts/og.cjs`).
  Links sheet: each link has Copy and Share (share text is a short sentence + the URL).
- Link previews: each kind of link opens through its own page (`join.html`, `dm.html`, `initiative.html`) with its own
  og: title, description and image (`og-join.png`, `og-dm.png`, `og-init.png`; all made by `node scripts/og.cjs`),
  which forwards to `./` + the hash at once (the key after # never reaches a server). Old `#/join/…` links still work.
- Group settings (`rooms.settings`, DM only): `expansions` = subclasses from the expansion books (`expansion: true`,
  tagged with their book). A character in no group follows the phone's Table setting.
- Admin screen (`#/admin`, `src/ui/admin.jsx`, `GET /admin/stats`): the first password set becomes the admin's
  (`settings.admin_hash`, salted SHA-256), then it's locked. To reset: delete that row in D1 `party-sheets`.
  Usage counts writes only (`usage` table: groups made, characters joined, player changes, DM actions), never content.
- Limits: 256 KB per character, 12 per room, 10 new rooms per client per hour, 5000 rooms in total.
- Tests never call production: `smoke`, `a11y` and `live.cjs` point the API at a closed local port (offline); `npm run test:server` (API, local wrangler dev) and `npm run smoke:rooms` (two phones
  and a DM through a local Worker, with axe). The app reads the API address from localStorage `ps.api` (tests only).

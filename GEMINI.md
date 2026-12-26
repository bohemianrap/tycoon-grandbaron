# TYCOON — Grand Baron Edition (Project Context & Rules)

## 1. Project Identity & Workflow
- **What this is:** An offline-first, ad-free, Persona 5 Royal–style 4-player **Tycoon (Daifugō)** card game built as a passion project for enthusiasts, targeting Android (fullscreen PWA first, eventual Google Play `.aab` release).
- **Development cadence:** Incremental ~15-minute daily sessions (often via Remote Agents). Prioritize stability, zero regressions, and clean diffs over sweeping rewrites.
- **Tech stack:** Vanilla HTML5, CSS3, and native ES Modules (`<script type="module">`). **No React, no TypeScript build pipeline, no npm bundlers** unless explicitly requested.

## 2. Current Baseline ("Golden Master")
The current `index.html` is a verified, bug-free single-file build actively play-tested offline on Android. All existing features MUST be preserved during refactors:
- **Core Game:** Exact 54-card P5R Tycoon ruleset with 1, 3, or 5-round matches.
- **UI & Visuals:** 6 Parlour themes, 6 independent Table Felts, 6 SVG card backs, optional Special Card Art (8-Stop, 3♠ Snipe, rainbow 2s, gold 3♦), directional plus-sign (`+`) trick arena, no-scroll responsive player hand with split `+1/-1` selection, and true-count dynamic AI card fans (1 to 14 cards, no 4-card cap).
- **Audio Engine:** Procedural Web Audio API SFX + low-key, warm SPC700/SNES-style 4-track BGM (`ParlourMusicEngine`) with dynamics compressor, parallel echo bus, synced Title/Modal volume slider, and clean background pause/resume on `visibilitychange`, `pagehide`, `beforeunload`, and `freeze`.
- **AI Engine:** 5 difficulty tiers (`easy`, `medium`, `hard`, `super`, `expert`). `super` and `expert` include win-chain lookahead, smart card exchanges, Bankruptcy hunting, and card counting (`expert` unlocks at Level 10 or via the `DEV: Unlock Expert` button).
- **Progression & Modes:**
  - Persistent XP/Leveling and Grand Baron Ledger stored in `localStorage` (`tycoon_gb_settings_v2`).
  - **Diamond-Themed Perfect Game Banner:** Sweeping Tycoon in all rounds of a 3-round or 5-round match (disabled on 1-round matches) awards a `1.25x` XP multiplier and increments the Ledger's Perfect Games counter.
  - **10-Tier Ladder + Secret Tier 11** ("Apex Card Sharks") with 33 unique 16x16 inline-SVG pixel-art avatars.
  - Safe suspend/resume (`tycoon_gb_live_v2`), including quitting cleanly between rounds or during Card Exchange.

## 3. Non-Negotiable Rules & Constraints
1. **100% Pure, Honest RNG:** NEVER rig, weight, or add "mercy" / bad-luck protection to card shuffles or deals. Enthusiasm and trust depend on a mathematically uniform shuffle.
2. **Exact 54-Card P5R Ruleset (Default Mode):**
   - 52 cards + 2 wild Jokers, dealt 14/14/13/13.
   - Round 1 lead must include `3♦`; Round 2+ led by Beggar after mandatory exchange (Beggar→Tycoon 2 best, Poor→Rich 1 best; Tycoon/Rich choose returns).
   - Legal combos: 1–4 of a kind only (Jokers wild).
   - `3♠` beats Single Joker ONLY and clears the pile; Double Joker is unbeatable.
   - Effective rank `8` triggers 8-Stop (clears pile immediately).
   - Any 4-of-a-kind triggers Revolution (flips rank order; Quad 8 triggers both Revolution and 8-Stop).
   - Bankruptcy (Round 2+): If anyone finishes before the defending Tycoon, the defending Tycoon immediately drops to Beggar (0 pts).
   - Scoring: Tycoon +30, Rich +20, Poor +10, Beggar 0. Final match standings rank by Total Score.
3. **Play Store & Keyword Hygiene:** Avoid gambling/betting keywords like `"casino"` in UI labels, track names, and code IDs (e.g., rename `Neon Casino` and `Gold Dust Casino`) to prevent automated Play Store / APK-wrapper false positives.
4. **UI Stability Guardrail:** Never break Home screen interactivity. All `.lux-modal` overlays must default to `display: none; pointer-events: none;` when closed, and startup initializers must stay isolated. After any UI/JS change, verify the app loads in a browser with zero console errors and that Home screen buttons, themes, and New Match all respond to clicks.
5. **Preserve LocalStorage Compatibility:** Keep existing `tycoon_gb_settings_v2` and `tycoon_gb_live_v2` data compatible via safe migration so player XP, Ladder progress, and Ledger stats are never wiped on update.

## 4. Prioritized Roadmap
### Phase 1: Modular Refactor & Offline PWA
- Split `index.html` into native ES modules with zero functional regressions:
  - `css/themes.css`, `css/main.css`
  - `js/config.js`, `js/state.js`, `js/audio.js`, `js/rules.js`, `js/ai.js`, `js/ui.js`, `js/main.js`
- Add `manifest.json` (`"display": "standalone"`) and `sw.js` for GitHub Pages offline fullscreen PWA install.
- Scrub `"casino"` strings (`Neon Casino` -> `Neon Parlour` / `funk`, `Gold Dust Casino` -> `Gold Dust Hall`).

### Phase 2: Ladder, XP & Anti-Frustration Overhaul (Without Touching RNG)
- **Ladder Pacing & Scoring:** Scale tier lengths (Tiers 1–3 shorter, mid tiers best-of-3, top tiers/Secret Tier 11 full gauntlet). Replace binary Win/Loss Ladder progression with a points race (e.g., 1st = +2, 2nd = +1, 3rd/4th = 0) and let 2nd place protect streaks. Give tiers distinct table identities/gimmicks and tangible cosmetic unlocks.
- **Progression Split:** Separate always-increasing **Prestige Level** (unlocking themes, felts, card backs, BGM, and an Award Wall + date-seeded offline daily challenges) from optional competitive rating. Add "Underdog Upset" XP bonuses (Beggar→Tycoon comeback, causing Bankruptcy).
- **Enthusiast Ledger Stats:** Track **Average Placement** (2.50 baseline) and **Top-2 Rate**, plus a seeded **"Replay Same Deal"** option so players can retry brutal hands on the exact same shuffle.

### Phase 3: AI Personalities & Optional House Rules
- Differentiate the 3 AI seats with distinct readable playstyles (e.g., aggressive tempo burner, Revolution hunter, conservative card-counter) instead of 3 identical clones.
- Add toggleable Daifugō house rules (OFF by default to preserve pure P5R): **Foul Finish**, **11-Back**, and **Suit Lock**.

### Phase 4: Multiplayer & Google Play Release
- Add Firebase multiplayer lobbies and match sync (`js/multiplayer.js`).
- Keep core gameplay 100% free and ad-free; optional cosmetic-only Supporter Pack / tip jar later.
- Package as an Android `.aab` for Google Play closed testing and release.
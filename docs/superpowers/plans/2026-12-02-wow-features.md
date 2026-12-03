# Wow Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Particle initials in the hero, decoding headings, tilting cards with hover previews, and a hidden "Bug Hunt" game.

**Architecture:**
- `hero-canvas.js` is reworked: particles get letter targets sampled from an offscreen render of "SC".
- `main.js` gains the decode effect, since headings exist on every page.
- A new `cards.js` (loaded only by projects.html) handles tilt, sheen and preview.
- A new `bug-hunt.js` (loaded only by index.html) runs the game in a full-screen overlay canvas. It sends `bughunt:start` / `bughunt:end` events on `document`, which the hero listens to so it can pause.

**Tech Stack:** Vanilla JS (ES5 style, IIFEs), Canvas 2D, CSS. No dependencies.

**Spec:** `docs/superpowers/specs/2026-12-02-wow-features-design.md`

## Global Constraints

- No libraries or build step. Colours come from `--accent` (`#7cc0aa`) and the other `:root` tokens.
- `prefers-reduced-motion: reduce` turns off the swarm, decode, tilt and preview cycling. A game the user starts on purpose still runs.
- Only `pointerType === 'mouse'` drives hover effects. Touch never leaves an effect stuck on screen.
- Headings keep their real text for assistive tech, through `aria-label` while decoding. The `<h1>` stays crisp text.
- Excluded: cursor trails, custom cursors, scroll-jacking.

## Review Focus

1. **Typing "debug" inside a form field or with modifier keys:** this must not start the game. Ignore keys when `e.target` is an input or textarea, or when ctrl, meta or alt is held. (Task 5 check.)
2. **Leaving a game mid-round:** Esc or the close button restores scrolling, focus and the hero loop, and removes the overlay. (Task 5 check.)
3. **Headings with markup inside** (for example `&amp;` is fine, but `<span>` is not): the decode skips any heading that has element children, so markup is never flattened. (Task 2 check.)
4. **Resizing while particles are formed:** the letter targets are recomputed, so the initials stay sharp and in place. (Task 1 check.)
5. **Hovering a card back and forth quickly:** preview timers are cleared, so no interval stacking and no stuck tilt. (Tasks 3 and 4 checks.)

---

### Task 1: Particles form the initials, with a gravity well

**Files:** Modify `assets/js/hero-canvas.js`.

**Produces:**
- Listens for `bughunt:start` (pauses) and `bughunt:end` (resumes) on `document`.
- Exposes `canvas.dataset.formed = "true"` once the swarm has settled, used by the checks.

- [ ] **Step 1: Failing check** on `/`, after 2.5s: `document.querySelector('.hero-canvas').dataset.formed === 'true'` → currently `undefined`.
- [ ] **Step 2: Implement.**
  - **Letter targets:** draw "SC" (IBM Plex Sans, weight 600) on an offscreen canvas, with height = `min(hero height × 0.8, 340px)` on desktop. Right-align it in the hero (right edge at container right − 0; vertically centred). On ≤760px, use `hero height × 0.7`, centred, at reduced alpha (see below). Sample the filled pixels on a grid with step 6px (desktop) / 5px (mobile). Each sample is a target.
  - **Particles:** one per target (cap 420), plus 40 loose ones (20 on mobile). They start at random positions.
  - **Letter particle:** spring to its target (`acc = (target − pos) × 0.012`, damping 0.9). Within a cursor radius of 90px, it gets pushed away (`force 1.6 × (1 − d/90)`). Dot 1.8px, alpha 0.75 (mobile 0.35).
  - **Loose particle:** drifts as before. Within 220px of the cursor it is pulled in (`0.06 × (1 − d/220)`) plus a tangential push (`0.04`), so it orbits. Dot 1.6px, alpha 0.5.
  - **Links:** only between loose particles, and between loose and letter particles within 90px (alpha up to 0.16). Never letter to letter, which would be too dense.
  - **Settled:** `formed` becomes true when the mean distance of letter particles to their targets is under 1.5px, or after 3s.
  - **Reduced motion:** place letter particles on their targets and draw one static frame.
  - **Resize:** recompute the targets and keep particle–target pairing by index (extra particles are dropped, new ones spawn randomly).
  - **Keep:** time-based steps, the DPR cap, and pausing via IntersectionObserver, visibility and `bughunt` events.
- [ ] **Step 3: Checks.**
  - `formed === 'true'` within 3s.
  - Moving the mouse over the initials empties the area around the cursor, and the particles return within 2s of leaving.
  - At 375px the initials sit behind the text at low alpha, and the name is readable (screenshot).
  - Reduced-motion harness: formed with 0 rAF calls.
  - Resize from 1400 to 375 and back: the initials re-centre.
- [ ] **Step 4: Commit** "Make hero particles form initials with a cursor gravity well".

### Task 2: Decoding headings

**Files:** Modify `assets/js/main.js`.

- [ ] **Step 1: Failing check** on `/skills.html` at load + 50ms: some `h1, .section h2, .section-grid > h2, .page-head h1` has `aria-label` equal to its original text while its `textContent` differs. Currently false.
- [ ] **Step 2: Implement** `decode(el)`:
  - Glyph set: `ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/`.
  - Duration 700ms; character i locks in at `i / len × 700ms`. Spaces stay spaces. Unlocked characters re-roll every 40ms.
  - Before starting, set `aria-label` to the original text. Afterwards, restore `textContent` exactly and remove `aria-label`.
  - Run it once per element, when it enters the viewport (its own IntersectionObserver, threshold 0).
  - Skip headings that have element children, and skip everything under reduced motion.
  - Uses `requestAnimationFrame`.
- [ ] **Step 3: Checks.**
  - The step 1 check passes.
  - After 1.5s every heading's text equals its original, and no `aria-label` is left.
  - A heading containing a `<span>` (harness) is untouched.
  - Reduced-motion harness: no change.
- [ ] **Step 4: Commit** "Decode headings into place as they appear".

### Task 3: 3D tilt and sheen on project cards

**Files:** Create `assets/js/cards.js`. Modify `projects.html` (add `<script src="assets/js/cards.js" defer></script>`) and `style.css`.

- [ ] **Step 1: Failing check** on `/projects.html`: after a mouse `pointermove` over the right edge of the first card, `getComputedStyle(card).transform` is not `none`, and the rotation is around Y. Currently it's `none` or a plain translate.
- [ ] **Step 2: Implement.**
  - Mouse `pointermove` on `a.card` sets an inline `transform: perspective(900px) rotateX(${-dy*6}deg) rotateY(${dx*6}deg) translateY(-3px)`, where dx and dy run from −0.5 to 0.5 from the card centre. Throttle with rAF.
  - Also set `--sx` to the pointer x as a percentage.
  - `pointerleave` clears the inline transform.
  - Add class `tilt` to the cards. CSS: `.tilt { transition: transform .15s ease-out, border-color .2s; transform-style: preserve-3d; will-change: transform; }`.
  - Sheen: `.tilt::before { content:""; position:absolute; inset:0; z-index:2; pointer-events:none; opacity:0; transition: opacity .3s; background: linear-gradient(105deg, transparent calc(var(--sx,50%) - 25%), rgba(255,255,255,.07) var(--sx,50%), transparent calc(var(--sx,50%) + 25%)); }` and `.tilt:hover::before { opacity:1 }`. Inside `@media (hover:hover) and (pointer:fine)` only.
  - Skip everything under reduced motion. The card already has `position: relative` from `.glow`.
- [ ] **Step 3: Checks.**
  - The step 1 check passes.
  - After `pointerleave`, the inline transform is empty.
  - Mobile emulation: no `tilt` behaviour on tap.
  - Text stays readable (screenshot).
- [ ] **Step 4: Commit** "Tilt project cards toward the cursor with a light sheen".

### Task 4: Gameplay preview on card hover

**Files:** Modify `assets/js/cards.js`, `projects.html` and `style.css`.

- [ ] **Step 1: Failing check** on `/projects.html`: the second card's `.card-media` has `data-preview` listing 3 images. Ten ms after hovering it, its `.card-media` has class `is-previewing`; after 1.5s the visible frame index is 1. Currently there is no `data-preview`.
- [ ] **Step 2: Implement.**
  - Add `data-preview` attributes:
    - head-over-heels: `assets/img/head-over-heels.png` (1 image)
    - coffee-shop-hub: `-1,-2,-3`
    - dice-game: `-1,-2,-3`
  - On first hover or focus, build stacked `<img class="preview-frame" alt="" loading="lazy">` layers inside `.card-media`, after the original `<img>`.
  - While hovered or focused, add `is-previewing`. Every 1400ms, advance `data-frame` and toggle `.is-active` on the frames, which crossfade over .5s.
  - Every active frame runs a CSS slow pan: `@keyframes preview-pan { from { transform: scale(1.05) translate(0,0) } to { transform: scale(1.15) translate(-3%, -2%) } }` over 6s, linear, alternate. A single-image card just pans, which is the Ken Burns effect for Head Over Heels.
  - Show small progress dots: a `.preview-dots` span with one `<i>` per frame, only when there are 2+ frames.
  - Leaving clears the interval and resets to frame 0.
  - If the card has `data-preview-video`, use a muted, looping, inline `<video>` instead.
  - Skip cycling and the pan under reduced motion.
- [ ] **Step 3: Checks.**
  - The step 1 check passes.
  - Hover in and out 10 times quickly: only 1 interval is active (counted by patching `setInterval`/`clearInterval`).
  - Keyboard focus on a card starts the preview, and blur stops it.
  - No console errors.
- [ ] **Step 4: Commit** "Play through project screenshots on card hover".

### Task 5: Hidden "Bug Hunt" mini-game

**Files:** Create `assets/js/bug-hunt.js`. Modify `index.html` (script tag and footer hint) and `style.css`.

**Game:**
- A fixed, full-screen overlay (`.bughunt`, `role="dialog"`, `aria-modal="true"`, `aria-label="Bug Hunt mini-game"`) with a canvas and a HUD: `Bugs fixed: N`, a time-left counter, and a close button ("Esc to quit").
- Bugs are original drawings: an oval body in `#e5866b` with 6 short legs, crawling in wavering directions. They spawn from the edges, first every 900ms, getting faster down to 350ms. Speed rises from 1.2 to 3 px/frame-at-60fps.
- Click or tap on a bug (hit radius 22px) squashes it: +1, plus a burst of 10 teal particles.
- A round lasts 30s. Bugs that escape off screen don't count against you, because the game stays friendly for HR.
- **End card:** "You fixed N bugs." with a short rating line:
  - N < 10: "Junior dev energy. Try again?"
  - 10 to 24: "Solid sprint."
  - 25+: "Ship it. 🚀"
  - It also shows the best score (localStorage key `bughunt-best`, wrapped in try/catch) and two buttons, "Play again" and "Back to portfolio".
- **Start:** typing `d-e-b-u-g` (case-insensitive, within 1.5s of each key) while not in a field and without ctrl/meta/alt. Or loading `index.html#debug`. Or clicking the footer hint button.
- **Stop:** Esc, the close button, or "Back to portfolio". These restore body scroll (`overflow: hidden` is removed) and return focus to the element focused before, then dispatch `bughunt:end`.
- **Footer hint** (homepage only), added as a `<p class="game-hint">` in the footer: `Psst, developers: type <kbd>debug</kbd>.` It is followed by a `<button type="button" class="game-hint-btn">or tap here</button>`, which is shown only on `(hover: none)` devices.

- [ ] **Step 1: Failing check** on `/`: dispatch keydown events for `d e b u g` on `document`. `document.querySelector('.bughunt')` should exist and `document.body.style.overflow === 'hidden'`. Currently null.
- [ ] **Step 2: Implement** as above. It uses the time-based step and the DPR cap, as the hero does.
- [ ] **Step 3: Checks.**
  - The step 1 check passes.
  - Clicking a bug's position (from `window.__bughunt.bugs[0]`, a debug handle exposed only while running) raises the score by 1.
  - Esc removes the overlay, restores the body overflow, puts focus back, and the hero loop resumes (rAF count > 0).
  - Typing `debug` inside an `<input>` (harness) does nothing.
  - Loading `/#debug` starts the game.
  - The end card shows after the round. To test this, the harness sets `window.__bughuntRoundMs = 2000`.
  - At 375px a tap squashes a bug (synthetic pointerdown with pointerType touch).
- [ ] **Step 4: Commit** "Add hidden Bug Hunt mini-game to the homepage".

### Task 6: Whole-site pass

- [ ] **README:** list `cards.js` and `bug-hunt.js`. All 9 pages at 1400 and 375: no errors, no element left hidden, no horizontal scroll. Hero at ~60fps or better.
- [ ] **Commit** "Document new scripts".

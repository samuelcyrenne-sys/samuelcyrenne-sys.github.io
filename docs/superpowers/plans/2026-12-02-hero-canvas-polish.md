# Interactive Hero and Site Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a subtle, cursor-reactive particle canvas behind the homepage hero, plus scroll fade-ins and cursor-following card glows across the site.

**Architecture:** A new `assets/js/hero-canvas.js` (loaded only by `index.html`) draws particles on a `<canvas>` absolutely positioned inside `.hero`. The existing `assets/js/main.js` gains two small, site-wide features: an IntersectionObserver scroll reveal and a pointer-tracking glow on cards. All styling goes in `assets/css/style.css`, using the existing `:root` tokens.

**Tech Stack:** Plain HTML, CSS, ES5-style vanilla JS (matching `main.js`), Canvas 2D API. No build step and no dependencies. GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-02-hero-canvas-polish-design.md`

## Global Constraints

- No libraries, no build step. Files are served as-is.
- Colours come from CSS tokens. The particle colour is read at runtime from `--accent` (`#7cc0aa`).
- `prefers-reduced-motion: reduce` means no particle motion, no reveal animation and no glow motion. The existing reduced-motion block in `style.css` stays.
- The narrow breakpoint is `max-width: 760px` (the site's existing one).
- Content must be fully visible if JS doesn't run: reveal-hiding only applies under `html.js`.
- Keep `main.js` in its existing style: a single IIFE, `var`, no modules.

## Review Focus

1. **JS disabled or failing:** all content stays visible, and the hero shows with no canvas. (Task 2: reveal CSS is gated on `html.js`. Task 1: the canvas is created by JS, never in the HTML.)
2. **Window resize or phone rotation:** the canvas re-fits with no stretching or blurring. Particles stay inside the bounds. (Task 1 verification.)
3. **High-DPI screens:** lines stay crisp. The backing store is scaled by `devicePixelRatio`, capped at 2. (Task 1.)
4. **Hero scrolled away or tab hidden:** the animation loop stops (no `requestAnimationFrame` calls). (Task 1 verification.)
5. **Touch devices:** no hover-only glow gets stuck, and the canvas doesn't block taps on the hero buttons (`pointer-events: none` on the canvas, mouse tracked on `.hero`). (Task 1 and Task 3.)

## Verification setup (used by every task)

There's no test framework. Each task is verified in a real browser against a local server:

Run: `npx serve . -l 5173` (from the repo root, in the background)
Open: `http://localhost:5173/`

Checks use the browser console (or the built-in browser's JS tool). Reduced motion is emulated through DevTools > Rendering > "Emulate CSS prefers-reduced-motion", or the OS setting.

---

### Task 1: Particle canvas in the homepage hero

**Files:**
- Create: `.gitignore`
- Create: `assets/js/hero-canvas.js`
- Modify: `index.html` (the `<head>` script tags, and the `.hero` section)
- Modify: `assets/css/style.css` (the "Page heads" section)
- Add: `docs/superpowers/specs/…`, `docs/superpowers/plans/…` (commit with this task)

**Interfaces:**
- Consumes: the `.hero` element in `index.html`, and the `--accent` CSS variable.
- Produces: `.hero` gets `position: relative; overflow: hidden; isolation: isolate`. The script inserts `<canvas class="hero-canvas" aria-hidden="true">` as `.hero`'s first child. `.hero > .container` sits above it (`position: relative; z-index: 1`).

- [ ] **Step 1: Write the failing check.** On `http://localhost:5173/`, run in the console:

```js
const c = document.querySelector('.hero > canvas.hero-canvas');
[!!c, c && getComputedStyle(c).pointerEvents, c && c.getAttribute('aria-hidden')]
// expected after implementation: [true, "none", "true"]
```

- [ ] **Step 2: Run it.** Expected now: `[false, null, null]`.

- [ ] **Step 3: Create `.gitignore`** containing the single line `.superpowers/`.

- [ ] **Step 4: Implement `assets/js/hero-canvas.js`** as one IIFE that exits early when `.hero` is missing or `canvas.getContext` is unavailable.
  - **Count:** 55 particles; 26 when `matchMedia('(max-width: 760px)')` matches (re-evaluated on resize).
  - **Colour:** `getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()`, converted to RGB once.
  - **Dots:** 1.6px squares at alpha `0.55`.
  - **Links:** lines between particles closer than `110` CSS px, alpha `(1 - d/110) * 0.18`, `lineWidth` 1.
  - **Drift:** initial velocity uniform in ±0.25 px/frame, damping `0.97` per frame, random jitter ±0.015. Particles wrap at edges.
  - **Cursor:** listen to `pointermove`/`pointerleave` on `.hero` (pointerType `mouse` only). Within radius `120`, push away with force `0.25 * (1 - d/120)`.
  - **Sizing:** `ResizeObserver` on `.hero` sets the canvas CSS size to the hero's box, and the backing store to that × `Math.min(devicePixelRatio, 2)` with `ctx.setTransform(dpr,0,0,dpr,0,0)`. Particle positions are rescaled proportionally on resize.
  - **Running:** the loop runs only while `IntersectionObserver` reports `.hero` intersecting AND `document.visibilityState === 'visible'`. Otherwise cancel the frame. Resume on change.
  - **Reduced motion:** when `matchMedia('(prefers-reduced-motion: reduce)')` matches, draw a single static frame and never start the loop. Listen for changes.
  - **Fade-in:** add class `is-ready` to the canvas after the first frame.

- [ ] **Step 5: Wire it up.** In `index.html` `<head>`, after the `main.js` tag, add `<script src="assets/js/hero-canvas.js" defer></script>`. No other HTML changes.

- [ ] **Step 6: CSS in the "Page heads" section of `style.css`:**
  - `.hero { position: relative; overflow: hidden; isolation: isolate; }`
  - `.hero > .container { position: relative; z-index: 1; }`
  - `.hero-canvas { position: absolute; inset: 0; z-index: 0; pointer-events: none; opacity: 0; transition: opacity 1.2s ease; -webkit-mask-image: radial-gradient(ellipse 80% 90% at 60% 40%, #000 40%, transparent 100%); mask-image: (same); }`
  - `.hero-canvas.is-ready { opacity: 1; }`
  - Increase `.hero` padding to `136px 0 104px` (mobile stays `56px 0 40px` → change to `72px 0 56px`) so the canvas has room.

- [ ] **Step 7: Run the Step 1 check.** Expected: `[true, "none", "true"]`.

- [ ] **Step 8: Check behaviour.**
  - Move the mouse over the hero: particles part around the cursor. The name and buttons stay fully readable and clickable.
  - Scroll the hero out of view. Patch `let f = 0; const r = requestAnimationFrame; window.requestAnimationFrame = cb => (f++, r(cb));` then wait 1s and read `f`. Expected: `0` while scrolled away; increments again when scrolled back. Reload afterwards.
  - Resize the window from 1400px to 375px wide. The canvas fills the hero with no stretching, and in the console `document.querySelectorAll('.hero-canvas').length === 1`.
  - Emulate reduced motion and reload: dots are visible but don't move.
  - Load `skills.html`: no console errors, no canvas.

- [ ] **Step 9: Commit**

```bash
git add .gitignore assets/js/hero-canvas.js index.html assets/css/style.css docs/superpowers
git commit -m "Add interactive particle canvas to homepage hero"
```

---

### Task 2: Scroll reveal across the site

**Files:**
- Modify: `assets/js/main.js` (append inside the existing IIFE)
- Modify: `assets/css/style.css` (new "Motion" section before "Responsive"; extend the reduced-motion block)

**Interfaces:**
- Consumes: the existing classes `.section`, `.card`, `.skill-group`, `.timeline > li`, `.skill-evidence > li`, `.resume`, `.contact-list > li`, `.gallery figure`, `.meta-list`, `.hero .container > div`.
- Produces: `html.js` class (set first thing in `main.js`). Elements matching the selector list get `.reveal`, then `.is-visible` once they enter the viewport. Siblings inside the same parent get `style="--reveal-delay: Nms"` (index × 70ms, capped at 350ms).

- [ ] **Step 1: Write the failing check.** On `http://localhost:5173/projects.html`:

```js
[document.documentElement.classList.contains('js'),
 document.querySelectorAll('.reveal').length > 0,
 [...document.querySelectorAll('.reveal')].filter(e => e.getBoundingClientRect().top < innerHeight)
   .every(e => e.classList.contains('is-visible'))]
// expected after implementation: [true, true, true]
```

- [ ] **Step 2: Run it.** Expected now: `[false, false, true]`.

- [ ] **Step 3: Implement in `main.js`.** Add `document.documentElement.classList.add('js')` at the top of the IIFE. Then add a reveal block: query the selector list, add `.reveal` and the stagger delay, and observe each with `IntersectionObserver({ rootMargin: '0px 0px -8% 0px', threshold: 0.1 })`. On intersect, add `.is-visible` and `unobserve`. If `IntersectionObserver` is missing, add `.is-visible` to all at once.

- [ ] **Step 4: CSS.**
  - `html.js .reveal { opacity: 0; transform: translateY(14px); transition: opacity .7s cubic-bezier(.2,.7,.2,1), transform .7s cubic-bezier(.2,.7,.2,1); transition-delay: var(--reveal-delay, 0ms); }`
  - `html.js .reveal.is-visible { opacity: 1; transform: none; }`
  - In the existing `prefers-reduced-motion` block: `html.js .reveal { opacity: 1; transform: none; }`
  - Make sure `a.card:hover` `translateY(-2px)` still works after reveal. Reveal sets `transform: none` only via `.is-visible`, and the hover rule must win: change it to `a.card.reveal.is-visible:hover, a.card:hover { transform: translateY(-2px); }`.

- [ ] **Step 5: Run the Step 1 check.** Expected: `[true, true, true]`.

- [ ] **Step 6: Check behaviour.**
  - On each page (index, skills, projects, one project page, resume, contact, 404), scroll top to bottom. Every block fades up once, and nothing stays invisible at the bottom of the page. Projects cards stagger left to right.
  - Disable JavaScript in DevTools and reload `projects.html`: all content is visible.
  - Reduced motion: content appears with no movement.

- [ ] **Step 7: Commit**

```bash
git add assets/js/main.js assets/css/style.css
git commit -m "Fade content in as it scrolls into view"
```

---

### Task 3: Cursor-following glow on cards

**Files:**
- Modify: `assets/js/main.js` (append inside the IIFE)
- Modify: `assets/css/style.css` (the "Motion" section from Task 2)

**Interfaces:**
- Consumes: `.card`, `.skill-group`, `.contact-list a`, `.meta-list`, `.resume`.
- Produces: these elements get class `.glow`. On `pointermove` (pointerType `mouse` only), JS sets `--mx` and `--my` (px, relative to the element) on the element.

- [ ] **Step 1: Write the failing check.** On `projects.html`, hover a card, then run:

```js
const c = document.querySelector('.card');
[c.classList.contains('glow'), c.style.getPropertyValue('--mx') !== '']
// expected after implementation (after hovering it): [true, true]
```

- [ ] **Step 2: Run it.** Expected now: `[false, false]`.

- [ ] **Step 3: Implement in `main.js`.** Add `.glow` to the selector list. Use one delegated `pointermove` listener on `document`: find `e.target.closest('.glow')`, and if found and `e.pointerType === 'mouse'`, set `--mx`/`--my` from `getBoundingClientRect()`. Throttle with `requestAnimationFrame`, so there's at most one style write per frame.

- [ ] **Step 4: CSS.**
  - `.glow { position: relative; isolation: isolate; }`
  - `.glow::after { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; pointer-events: none; opacity: 0; transition: opacity .3s ease; background: radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), rgba(124, 192, 170, .09), transparent 60%); }`
  - `.glow:hover::after { opacity: 1; }`
  - `.glow:hover { border-color: var(--border-strong); }` (cards already set this; contact links keep their accent border)
  - `@media (hover: none) { .glow::after { display: none; } }`
  - In the reduced-motion block: `.glow::after { transition: none; }` (the glow may still show on hover; it just doesn't animate in).
  - Check that `.card`'s `overflow: hidden` still clips the image, and that `z-index: -1` on `::after` sits above the card background but below the content. If the glow ends up hidden behind `.card-media`, give `.card-body` `position: relative`.

- [ ] **Step 5: Run the Step 1 check.** Expected: `[true, true]`.

- [ ] **Step 6: Check behaviour.**
  - A soft teal light follows the cursor across project cards, skill groups and contact links. Text contrast stays unchanged.
  - In mobile emulation (375px, touch), tap a card: no stuck glow, and the link navigates.

- [ ] **Step 7: Commit**

```bash
git add assets/js/main.js assets/css/style.css
git commit -m "Add cursor-following glow to cards"
```

---

### Task 4: Whole-site pass and README

**Files:**
- Modify: `README.md` (the Structure block)

- [ ] **Step 1: Update README.** In the Structure block, add `assets/js/hero-canvas.js      Homepage particle background`, and change the `main.js` line to `Mobile menu, footer year, scroll reveal, card glow`.

- [ ] **Step 2: Full pass.** At 1400px and 375px widths, load all 9 pages. Expected: no console errors, no horizontal scroll (`document.documentElement.scrollWidth <= innerWidth`), the mobile menu still opens and closes, and the hero name stays readable over the particles.

- [ ] **Step 3: Performance check.** On the homepage, record 5s in DevTools Performance while moving the mouse over the hero. Expected: steady ~60fps, with scripting under 4ms per frame.

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "Document new homepage and motion scripts"
```

# Interactive hero and site polish: design

## Intent

Recruiters and employers hiring for software development should leave the site impressed. The site already has its content. This change makes it look and feel like the work of someone who can build things.

## Goals

- **Homepage hero:** a live particle canvas behind the name that reacts to the cursor (direction "C" from the mockups), kept professional: fewer, dimmer particles in the site's existing teal accent (`--accent`, `#7cc0aa`).
- **Rest of the site:** polish in the style of direction "A". Content fades and rises in as it scrolls into view, and cards get a subtle glow that follows the cursor.

## Non-goals

- No new pages or content changes.
- No colour scheme or font change. The dark theme, teal accent and IBM Plex fonts stay.
- No canvas on any page other than the homepage.

## Anti-goals (failure even if it works)

- The animation competes with the name or makes text harder to read.
- It feels laggy, drains a phone battery, or keeps running when nobody can see it.
- It looks like a gimmick instead of craft.
- Content is invisible if JavaScript fails to load.

## Constraints

- Plain HTML, CSS and JavaScript. No build step, no libraries, served as-is by GitHub Pages.
- Respects `prefers-reduced-motion: reduce`: no moving particles, no reveal animation, no glow motion.
- Pauses when the hero is scrolled out of view or the tab is hidden.
- Fewer particles on narrow screens (≤ 760px, the site's existing breakpoint).
- `.superpowers/` (brainstorm mockups) goes in `.gitignore`.

## Approaches considered

- **A. Polished product** (drifting colour glow, shimmering name): professional, but looks like many other portfolios.
- **B. Developer terminal** (typed name, code colours): reads as "developer" at once, but it's a well-worn idea.
- **C. Interactive canvas**: proves real coding ability and fits the user's game-dev background, but is the most work and must stay subtle.
- **D. Bold editorial**: memorable, but a full repaint instead of an upgrade.

**Chosen:** C, "but professional", with A's polish across the other pages. Claude recommended this blend and the user picked it.

## Decided by the user

- Direction C for the hero, kept professional.

## Claude's calls (open to correction)

- Particles use the existing teal, not the mockup's gold.
- Canvas only on the homepage. The other pages get scroll reveals and card glows.
- Particle canvas code lives in its own file, loaded only by `index.html`.

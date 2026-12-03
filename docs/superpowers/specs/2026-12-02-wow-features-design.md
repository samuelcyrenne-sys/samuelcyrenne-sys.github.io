# Wow features: design

## Intent

The first pass (particle hero, fade-ins, card glow) was polished, but it didn't wow anyone. The user wants a site that a team of HR people and software developers would enjoy. It should say "this person builds interactive things" and never get in the way of reading.

## Goals (the user asked for all of these)

1. **Particles form the name.** On load, hero particles swarm into large initials ("SC", matching the favicon). The mouse scatters the letter particles, which spring back. Loose particles are pulled toward the cursor and orbit it (the gravity-well feel).
2. **Gameplay on hover.** Hovering or focusing a project card plays through that project's real screenshots, with crossfades and a slow pan. No videos exist yet. A card can opt into a video later with `data-preview-video`.
3. **3D tilt with a light sheen** on project cards.
4. **Decoding headings.** The hero name and section headings decode into place once, as they first appear.
5. **Hidden playable mini-game.** An original game, "Bug Hunt": squash bugs that crawl across the screen for 30 seconds. Typing `debug` on the homepage starts it. A discreet footer hint on the homepage helps people find it, and on a phone the hint is tappable.

## Anti-goals

- Cursor trails, custom cursors, scroll-jacking (the user excluded these).
- Anything that delays reading. The name stays crisp, real text, readable from the first frame.
- A copy of an existing game.
- Lag or battery drain. Content must not be lost when JS or motion is off.

## Constraints

- Plain HTML/CSS/vanilla JS, no build step, no libraries. Served by GitHub Pages.
- Reduced motion turns off the swarm, decode, tilt and preview cycling. The game still works if started on purpose.
- Touch: no hover-only effects stuck on screen, and the game is playable by tapping.
- Keep the earlier rules: pause when off screen, cap the device-pixel ratio at 2, `html.js` gating, print shows everything.

## Claude's calls

- The particles form the initials "SC", large and to the right behind the hero, instead of re-drawing the full name over the `<h1>`. A dotted name would be harder for HR to read, and the initials echo the favicon.
- The hover preview uses screenshots, because no gameplay video exists.
- The game is triggered by typing "debug", which fits a developer audience, plus a footer hint, so non-developers can find it too.

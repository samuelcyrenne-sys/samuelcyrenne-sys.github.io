# Samuel Cyrenne – Portfolio

Personal portfolio site, live at **https://samuelcyrenne-sys.github.io**.

Built with plain HTML, CSS and a small amount of JavaScript. There is no build step, and GitHub Pages serves the files directly from the `main` branch.

## Structure

```
index.html                     About (home page)
skills.html                    Skills & Experience
projects.html                  Project list
projects/head-over-heels.html  Head Over Heels
projects/coffee-shop-hub.html  Coffee Shop Hub
projects/dice-game.html        Dice Game Website
resume.html                    Resume, with PDF download
contact.html                   Contact links
404.html                       Shown for missing pages
assets/css/style.css           Stylesheet
assets/js/main.js              Mobile menu, footer year, scroll reveal, decoding headings, card glow
assets/js/hero-canvas.js       Homepage particles that form the "SC" initials
assets/js/cards.js             Projects page: card tilt and screenshot preview on hover
assets/js/bug-hunt.js          Hidden homepage mini-game (type "debug")
assets/img/                    Screenshots and icons
assets/resume.pdf              Downloadable resume
```

## Run locally

Open `index.html` in a browser, or serve the folder with any static file server, for example:

```
npx serve .
```

## Deploy

Pushing to `main` publishes the site. GitHub Pages is set to deploy from the `main` branch, root folder.

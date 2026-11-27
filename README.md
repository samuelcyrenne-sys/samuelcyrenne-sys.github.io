# Portfolio site

Plain HTML/CSS, no build step. Hosted on GitHub Pages at
`https://samuelcyrenne-sys.github.io`.

## Structure

```
index.html              About (home page)
skills.html             Skills & Experience
projects.html           Project list (cards)
projects/game-jam.html  Project case study 1
projects/project-two.html
projects/project-three.html
resume.html             Resume viewer + download
contact.html            Contact links
404.html                Shown by GitHub Pages for missing URLs
assets/css/style.css    The only stylesheet (colours are in :root at the top)
assets/js/main.js       Mobile menu toggle + footer year
assets/img/             Screenshots, cover images, optional profile photo
assets/resume.pdf       <- add your resume here (exact name)
```

## Filling in content

Every placeholder is marked `TODO` and shows up **orange and italic** in the browser,
so anything orange still needs filling in.

1. Replace the `TODO: ...` text with your own writing.
2. Delete `class="todo"` from that element (or remove `todo` from the class list,
   e.g. `class="lead todo"` becomes `class="lead"`).
3. When done, search the project for `TODO` and `todo` to make sure nothing is left.

### Find-and-replace across all pages

| Placeholder | Replace with |
|---|---|
| `you@example.com` | your email |
| `https://www.linkedin.com/in/your-profile` / `linkedin.com/in/your-profile` | your LinkedIn URL |
| `https://YOUR-NAME.itch.io/YOUR-GAME` | your itch.io game page |
| `samuelcyrenne-sys/YOUR-REPO` | your game jam repo name |

Phone number: optional, commented out in `contact.html`. The site is public, so only add it
if you're comfortable with that.

### Images

- Save screenshots in `assets/img/` (PNG or JPG, ideally around 1600px wide or smaller).
- In each page, replace the `<div class="img-placeholder">…</div>` with the `<img>` tag
  shown in the comment right above it. From a page inside `projects/` the path starts with `../`.
- Always write a meaningful `alt` text describing the image.
- Filenames are case-sensitive on GitHub Pages: `Shot.PNG` and `shot.png` are different files.

### Renaming projects

If you rename `project-two.html`, update the link in `projects.html` and the
previous/next links at the bottom of the neighbouring project pages.

### Adding a 4th project

Copy `projects/project-three.html`, copy a `<a class="card">` block in `projects.html`,
and fix the previous/next links.

## Preview locally

Open `index.html` in a browser, or run a local server from this folder:

```
python -m http.server 8000
```

then visit http://localhost:8000. (The 404 page only works properly once deployed.)

## Deploy to GitHub Pages

1. On GitHub, create a **public** repository named exactly `samuelcyrenne-sys.github.io`.
2. From this folder:
   ```
   git add .
   git commit -m "Portfolio site"
   git remote add origin https://github.com/samuelcyrenne-sys/samuelcyrenne-sys.github.io.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   branch `main`, folder `/ (root)`, Save.
4. Wait a minute or two, then visit https://samuelcyrenne-sys.github.io.
5. Click every link, on desktop **and** on your phone, before submitting.

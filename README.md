# DevTwitter — 3D Coming Soon

A single-page, Persian "coming soon" site with an interactive Three.js scene. The logo floats on a rotating neon gear surrounded by orbit rings, shards, a particle galaxy, and a wireframe shell.

Several on-page elements are draggable. When you drop them inside the 3D stage at the top, they turn into real 3D objects (extruded pills and volumetric text); drag them back out and they become normal 2D elements again.

> فعلا خبری نیست، شاید بعدا خبری شد

## Features

- 3D logo coin + procedural neon gear, orbit rings, shards, starfield, and spiral galaxy
- Mouse parallax and a dolly-in intro animation
- Draggable brand badge, "به زودی" pill, and both headline lines
- 2D ↔ 3D switching based on whether the element is inside the 3D stage
- Responsive layout, RTL Persian typography (Vazirmatn)
- Self-contained: Three.js is vendored locally, no build step

## Getting started

The site uses ES modules and loads the logo as a texture, so it must be served over HTTP (opening `index.html` directly will not work).

```bash
# from the project root
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

Any static server works, for example:

```bash
npx serve .
# or
php -S localhost:8000
```

## Project structure

```
.
├── index.html            # Markup, RTL content, social links, import map
├── styles.css            # Theme, layout, responsive + draggable styles
├── app.js                # Three.js scene and 2D <-> 3D drag logic
├── dt-logo.webp          # Logo used in the favicon and on the 3D coin
└── vendor/
    └── three.module.js   # Vendored Three.js (r160)
```

## Customization

- **Text / links:** edit `index.html`
- **Colors, spacing, typography:** edit the CSS variables in `:root` at the top of `styles.css`
- **3D scene:** tweak lighting, gear, particles, and drag behavior in `app.js`

## Links

- Telegram: [@DevTwitter](https://t.me/DevTwitter)
- GitHub: [github.com/DevTwitter](https://github.com/DevTwitter)
- X: [x.com/devtwittir](https://x.com/devtwittir)

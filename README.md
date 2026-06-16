# My Travel Story — Interactive Travel Map & Timeline

An interactive world map where you click countries you've visited, add the year and a one-sentence memory, and watch your personal travel timeline build up below. No backend, no login — everything saves in your browser.

## What it does

- **Click a country** on the map → it highlights blue
- **Add a year and note** ("Hiked in the Himalayas, monsoon season")
- **Timeline** below builds chronologically — your trip story, oldest to newest
- **Live stats** update: countries visited, continents, % of world explored
- **Persists on refresh** — data saved in localStorage

## Built with

- HTML, CSS, vanilla JavaScript
- [D3.js](https://d3js.org/) — map rendering and SVG projection
- [TopoJSON](https://github.com/topojson/topojson) — world map data format
- [world-atlas](https://github.com/topojson/world-atlas) — the actual map data (loaded from CDN)
- No frameworks, no build step

## Run locally

```
# Just open the file — no server needed for most browsers
# If you see a CORS error, serve it with:
npx serve .
# or
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Deploy to GitHub Pages

1. Create a repo named `travel-story` (or any name)
2. Push `index.html`, `style.css`, `script.js`
3. Settings → Pages → main branch → root
4. Live at `https://yourusername.github.io/travel-story`

## What I learned building this

- How SVG maps work — each country is a `<path>` with a numeric ISO id
- D3.js projections — converting lat/lng coordinates to flat screen coordinates
- TopoJSON format — a compact way to store geographic boundary data
- localStorage — persisting data in the browser without a backend
- XSS prevention — always escape user input before writing to the DOM
- Accessible forms — keyboard navigation, ARIA attributes, Escape to close

## Interview explanation

> "I built an interactive travel tracker in pure HTML, CSS, and JavaScript. The map uses D3.js to project geographic data onto an SVG — each country is a clickable path. When you click one, a form appears to add the year and a note. The timeline below sorts your visits chronologically. Everything persists in localStorage, so no backend is needed. It was a weekend project to learn D3 and practice DOM manipulation."

## File structure

```
travel-map/
├── index.html   ← structure: map, form, timeline
├── style.css    ← all visual design, responsive layout
├── script.js    ← map rendering, click logic, storage, timeline
└── README.md    ← this file
```

## Customisation

- **Change accent color**: edit `--accent` and `--visited` in `style.css`
- **Add a country name**: edit the `COUNTRY_NAMES` object in `script.js`
- **Change the map projection**: replace `d3.geoNaturalEarth1()` with any D3 projection (e.g. `d3.geoMercator()`)

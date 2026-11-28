# Vision Mushroom

Vision Mushroom is a single-page **visionary animation** that visualizes expansion on a world map. On first load you enter your **company name**, **company color**, preferred **expansion speed**, and an optional **target continent** (the whole world by default). Target regions start as “unreached” (red) and **light up in your brand color** as branches are established. The **latest country** where a branch was just established is called out in the UI, along with target-based **coverage**. A configuration button stops the animation and returns to the setup screen without losing the entered values.

Full requirements are documented in the [Software Requirements Specification](docs/SRS.md).

## Implementation

| Layer | Choice |
| --- | --- |
| Tooling | [Vite](https://vitejs.dev/) 6 |
| Language | TypeScript |
| UI | Vanilla DOM (`index.html` + `src/main.ts` + `src/style.css`) |
| Map | [world-atlas](https://github.com/topojson/world-atlas) `countries-110m.json` (Natural Earth, TopoJSON) |
| Projection / paths | [d3-geo](https://github.com/d3/d3-geo) `geoNaturalEarth1` + `geoPath` |
| Topology | [topojson-client](https://github.com/topojson/topojson-client) `feature` |
| Africa for weighting | [i18n-iso-countries](https://github.com/michaelwittig/node-i18n-iso-countries) `numericToAlpha2` + [countries-list](https://github.com/annexare/Countries) `continent === 'AF'` |
| Animation | CSS `transition` on path `fill` and `stroke` |

**Coverage / totals** are based on the regions in the selected target. With “Whole world” selected, all regions drawn from the 110m countries layer are counted. Countries outside a selected continent remain visible but dimmed. **Uganda** is the first region reached for the whole-world and Africa targets, keyed by ISO 3166-1 numeric `800`; other continent targets begin within their selected continent. **Somaliland** (no numeric `id` in this dataset) is treated as African.

Tuning: in `src/main.ts`, adjust `SPEED_OPTIONS` (the seven user-selectable animation speeds, from 10 seconds to 0.2 seconds) and `AFRICA_SELECTION_WEIGHT` (higher = stronger Africa preference after Uganda in whole-world mode).

## Prerequisites

- **Node.js** 18 or newer (LTS recommended; Vite 6 may warn below its preferred range)
- **npm** (bundled with Node) or another package manager compatible with Vite

## How to run

| Command | Description |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Typecheck + production build to `dist/` |
| `npm run preview` | Serve the production build locally |

Open the URL shown in the terminal (usually `http://localhost:5173`).

## Project layout

```
├── docs/
│   └── SRS.md
├── index.html
├── package.json
├── src/
│   ├── main.ts
│   ├── style.css
│   └── vite-env.d.ts
├── vite.config.ts
└── README.md
```

## Deployment

`npm run build` outputs static files under `dist/`. Deploy to any static host (GitHub Pages, Netlify, Cloudflare Pages, S3 + CDN, etc.). No database or server runtime is required.

## License

Specify your license here once the project is published.

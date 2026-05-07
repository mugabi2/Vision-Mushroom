# Vision Mushroom

Vision Mushroom is a single-page **visionary animation** that visualizes global expansion on a world map. On first load you enter your **company name** and **company color**; regions start as “unreached” (red) and **light up in your brand color** as branches are established, beginning with **Uganda** and then random expansion biased toward **Africa**. The **latest country** where a branch was just established is called out in the UI, along with **coverage** (count and percentage of map regions reached).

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

**Coverage / totals** are based on the number of regions actually drawn from the 110m countries layer (currently 177, including a few breakaway or disputed areas that have no ISO numeric `id` in the atlas; those use a stable `name:…` key and are still part of the count). **Uganda** is the first region reached, keyed by ISO 3166-1 numeric `800` (the `id` on the world-atlas feature). **Somaliland** (no numeric `id` in this dataset) is treated as African for selection weighting only.

Tuning: in `src/main.ts`, adjust `STEP_MS` (time between new regions) and `AFRICA_SELECTION_WEIGHT` (higher = stronger Africa preference after Uganda).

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

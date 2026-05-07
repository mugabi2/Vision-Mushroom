# Software Requirements Specification

## Vision Mushroom

| Field | Value |
| --- | --- |
| Document | Software Requirements Specification (SRS) |
| Product | Vision Mushroom |
| Version | 1.0 |
| Status | Draft |
| Technology baseline | Section 2.5 |

---

## 1. Introduction

### 1.1 Purpose

This document specifies the requirements for **Vision Mushroom**, a single-page web visualization that represents global organizational expansion: countries appear as “not yet reached” on a world map and transition to “branch established” over time. The experience is intentionally simple and deployable as static content without a database or backend.

**Technology stack:** The recommended implementation (build tooling, language, map format, rendering, and hosting) is specified in **Section 2.5 — Recommended technology stack**, aligned with the project README.

### 1.2 Definitions

| Term | Definition |
| --- | --- |
| **Country** | A discrete geographic entity represented in the chosen map dataset, identified by a stable code (e.g. ISO 3166-1 alpha-2 or alpha-3) attached to each rendered region. |
| **Branch established** | A country that the product treats as having an active presence; its region is shown in the “reached” color (green). |
| **Coverage** | The proportion of countries in the dataset that are marked as branch established, expressed as a count and a percentage. |
| **Africa bias** | Non-uniform random selection that assigns higher probability to countries classified as part of Africa when choosing the next country to light up after the seed country. |

### 1.3 References

- ISO 3166-1 (country codes).
- Natural Earth or equivalent open geographic datasets distributed as GeoJSON or TopoJSON.
- **Vite** (build tool and dev server) and **TypeScript** (implementation language), as described in Section 2.5.

---

## 2. Overall Description

### 2.1 Product Perspective

Vision Mushroom is a standalone client-side web application. It does not integrate with external CRM, ERP, or branch-management systems in version 1.0.

### 2.2 User Classes and Characteristics

| User class | Description |
| --- | --- |
| **Viewer** | Internal or public stakeholder who opens the page to see expansion progress and coverage metrics. No login or role distinction is required for v1.0. |

### 2.3 Operating Environment

- Modern evergreen desktop and mobile browsers (current versions of Chrome, Firefox, Safari, Edge).
- Delivered over HTTPS when hosted; may be opened from `file:` during local development depending on bundler and asset loading strategy.

### 2.4 Design and Implementation Constraints

- No server-side persistence or database for v1.0.
- State for “reached” countries is held in browser memory during the session.
- Country boundaries and counts must come from a single chosen dataset so coverage is consistent.

### 2.5 Recommended technology stack

The following baseline is the intended implementation for v1.0. It satisfies the functional and non-functional requirements (choropleth SVG, gradual fills, static deploy, no backend). Teams MAY substitute an equivalent layer if behavior and constraints in this SRS are preserved; significant changes SHOULD be documented in the project README.

| Layer | Technology | Role |
| --- | --- | --- |
| Build / dev server | **Vite** | Fast local development, ES modules, optimized production bundle output to static files (supports NFR-003). |
| Language | **TypeScript** | Typed country identifiers, configuration (e.g. Africa bias weights), and safer refactors. |
| UI structure | **HTML + CSS + vanilla DOM** (via Vite **vanilla-ts** template) | Single-page layout for map and statistics (FR-008, FR-009); minimal dependencies. |
| UI alternative | **React** + Vite (optional) | Acceptable when the team prefers a component model; same map and animation rules apply. |
| Geographic data | **GeoJSON** or **TopoJSON** (e.g. boundaries derived from **Natural Earth** or equivalent open data) | One authoritative feature set for drawing regions and for total count / percentage (FR-007, Section 8.2). |
| Map rendering | **SVG** paths (or equivalent vector primitives), one per country feature | Per-region styling and CSS-driven transitions (FR-001–FR-003). |
| Color transitions | **CSS** `transition` on `fill` (and optionally `opacity`) | Gradual “light up” without custom animation frameworks (FR-003, NFR-001). |
| Package manager | **npm** (or compatible) | Standard install and scripts: `dev`, `build`, `preview`. |
| Production artifact | Static HTML, JS, CSS, and assets under `dist/` (or host-specific output) | Deployable to any static host (NFR-003). |

**Development-only dependency:** **Node.js** LTS (minimum major version as stated in the repository README, e.g. 18+). Node is not required in production; end users need only a browser.

**Out of scope for this stack (v1.0):** server runtime, database drivers, WebGL/Three.js globe (see Section 3.2 unless explicitly expanded later).

---

## 3. Scope

### 3.1 In Scope (v1.0)

- World map showing all countries from the dataset with a default “unreached” appearance.
- Visual transition from unreached to reached (e.g. color interpolation or CSS transition on fill), giving a gradual “light up” effect.
- **Mandatory first step:** Uganda must become reached before any other country.
- After Uganda, additional countries become reached according to **random** selection with **strong preference for African** countries (configurable weighting factor in implementation).
- Display of **coverage:** number of reached countries, total countries in the dataset, and percentage reached.
- Simple, readable layout: map plus statistics (and optional legend).
- Basic responsiveness so the page remains usable on common viewport sizes.

### 3.2 Out of Scope (v1.0)

- User authentication and authorization.
- Database or server APIs.
- Real-time sync with actual branch-opening systems.
- Per-country metadata editing from the UI (names, dates, addresses).
- 3D globe rendering (unless explicitly added later).

### 3.3 Future Enhancements (Non-binding)

- Persist reached set across reloads (e.g. `localStorage` or import/export of JSON).
- Manual controls: pause, step, reset, replay animation.
- Adjustable animation interval and Africa bias from the UI.
- Deep linking or embed mode for presentations.

---

## 4. Use Cases

### UC-1 View global expansion animation

**Primary actor:** Viewer  
**Preconditions:** Page loaded; map data available.  
**Main success scenario:**

1. System renders all countries in the unreached state (e.g. red fill).
2. System marks Uganda as reached and animates its region toward the reached color (e.g. green).
3. System repeatedly selects another unreached country using random selection with Africa bias until all countries are reached or the viewer leaves the page.
4. System updates coverage statistics after each new country is reached.

**Postconditions:** Coverage reflects the current set of reached countries.

### UC-2 Read coverage at a glance

**Primary actor:** Viewer  
**Preconditions:** Page loaded.  
**Main success scenario:**

1. Viewer reads the displayed count of reached countries and total countries (from dataset).
2. Viewer reads the percentage coverage.

---

## 5. Functional Requirements

| ID | Requirement |
| --- | --- |
| FR-001 | The system SHALL render a world map where each country in the dataset is individually styled (e.g. SVG path or equivalent per region). |
| FR-002 | Initially, every country SHALL appear in the unreached visual style (default: red fill). |
| FR-003 | When a country becomes reached, its fill SHALL transition smoothly toward the reached style (default: green), using a gradual change perceptible to the user (e.g. CSS transition on fill over a defined duration). |
| FR-004 | Uganda SHALL be the first country marked reached on initial load or animation start; no other country may become reached before Uganda. |
| FR-005 | After Uganda, each subsequent reached country SHALL be chosen at random from the set of not-yet-reached countries, with selection probability weighted so that African countries are preferred over non-African countries. The weighting SHALL be implementable as a configurable ratio (e.g. Africa vs rest). |
| FR-006 | The system SHALL display the count of reached countries, the total number of countries in the dataset, and the percentage `reached / total * 100`, updated as countries become reached. |
| FR-007 | Percentage and counts SHALL be derived from the same dataset used to draw the map (see assumptions in Section 8). |
| FR-008 | The interface SHALL include a clear page title or product name identifying Vision Mushroom. |
| FR-009 | The layout SHALL keep the map and coverage information visible together on a typical desktop viewport without mandatory scrolling; on small screens, vertical stacking is acceptable. |

---

## 6. Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-001 | Map rendering and color transitions SHALL remain smooth on typical hardware (target: solid 60fps where the browser allows; no blocking main-thread work proportional to total animation duration beyond reasonable DOM/CSS updates). |
| NFR-002 | The application SHALL run entirely in the browser for v1.0 with no required backend service. |
| NFR-003 | The production build SHALL consist of static assets suitable for hosting on any static file host (e.g. object storage, GitHub Pages, Netlify). |
| NFR-004 | Color choices for unreached and reached states SHALL maintain sufficient contrast with optional labels or UI chrome for readability (WCAG contrast SHOULD be considered for text; map fills may use semantic red/green with care for color-vision deficiency in future iterations). |
| NFR-005 | The implementation SHOULD avoid unnecessary network requests after initial load (map data may be bundled or loaded once). |

---

## 7. External Interface Requirements

### 7.1 User Interface

- **Map region:** Primary focal area; interactive highlighting is optional for v1.0.
- **Statistics panel:** Shows reached count, total count, and percentage coverage.
- **Legend (recommended):** Explains unreached vs reached colors.

### 7.2 Software Interfaces

- None required for v1.0 beyond browser APIs and optional fetch of a local or CDN-hosted GeoJSON/TopoJSON file at build or runtime.

---

## 8. Data Model and Persistence

### 8.1 Version 1.0

- **Reached set:** In-memory collection of country identifiers (codes matching the dataset).
- **No database** and no mandatory `localStorage`.

### 8.2 Dataset Assumption

- **Total country count** and **coverage percentage** are defined relative to the **map dataset** (e.g. if the dataset includes 177 sovereign units and several territories, “100%” means all features in that dataset are reached—not necessarily the United Nations member count). The UI SHOULD label totals in a way that avoids misleading users (e.g. “countries on map” or “regions” if the dataset mixes types).

---

## 9. Africa Classification

The implementation SHALL use an explicit allowlist or region property from the geographic source (e.g. continent tag on each feature, or a maintained list of ISO codes for African states) to implement FR-005. The SRS does not mandate a specific third-party list; the chosen list SHALL be documented in the implementation or README for traceability.

---

## 10. Acceptance Criteria Summary

- Uganda lights first with a visible transition to green.
- Subsequent countries light in random order with observable bias toward Africa over many iterations.
- Red/green (or configured) semantics are consistent for unreached/reached.
- Coverage numbers and percentage update correctly and match the dataset feature count.
- Application runs via static hosting after build, with no server dependency for core behavior.

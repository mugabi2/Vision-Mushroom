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

- World map showing all countries from the dataset; target regions use the “unreached” appearance while out-of-target regions are dimmed.
- Visual transition from unreached to reached (e.g. color interpolation or CSS transition on fill), giving a gradual “light up” effect.
- Target selector with the whole world as the default and individual continent options.
- Uganda is the first reached country for whole-world and Africa targets; other continent targets begin inside the selected continent.
- Additional countries become reached at random inside the target. Whole-world mode applies a **strong preference for African** countries.
- User-selectable animation delays from 0.2 to 10 seconds.
- Display of **target coverage:** reached target regions, total target regions, and percentage reached.
- A control that stops the animation and returns to configuration.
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
- Manual controls: pause, step, and replay animation.
- Adjustable Africa bias from the UI.
- Deep linking or embed mode for presentations.

---

## 4. Use Cases

### UC-1 View global expansion animation

**Primary actor:** Viewer  
**Preconditions:** Page loaded; map data available.  
**Main success scenario:**

1. System renders target countries in the unreached state and dims countries outside the target.
2. Viewer optionally selects a target continent; the default target is the whole world.
3. System starts with Uganda for the whole-world or Africa target, or a country within the selected non-African target.
4. System repeatedly selects another unreached country within the target until all target countries are reached or the viewer leaves the page.
5. System updates target coverage statistics after each new country is reached.

**Postconditions:** Coverage reflects the current set of reached countries.

### UC-2 Read coverage at a glance

**Primary actor:** Viewer  
**Preconditions:** Page loaded.  
**Main success scenario:**

1. Viewer reads the displayed count of reached target regions and total target regions.
2. Viewer reads the percentage coverage.

---

## 5. Functional Requirements

| ID | Requirement |
| --- | --- |
| FR-001 | The system SHALL render a world map where each country in the dataset is individually styled (e.g. SVG path or equivalent per region). |
| FR-002 | Initially, every target country SHALL appear in the unreached visual style (default: red fill); countries outside a continent target SHALL remain visible but visually dimmed. |
| FR-003 | When a country becomes reached, its fill SHALL transition smoothly toward the reached style (default: green), using a gradual change perceptible to the user (e.g. CSS transition on fill over a defined duration). |
| FR-004 | The configuration SHALL allow a target continent to be selected, defaulting to the whole world. Uganda SHALL be first for the whole-world and Africa targets; other targets SHALL begin within the selected continent. |
| FR-005 | Each subsequent reached country SHALL be chosen at random from the target's not-yet-reached countries. Whole-world selection SHALL retain a configurable preference for African countries. |
| FR-006 | The system SHALL display the count of reached target regions, total target regions, and percentage `reached / target total * 100`, updated as countries become reached. |
| FR-007 | Percentage and counts SHALL be derived from the same dataset used to draw the map (see assumptions in Section 8). |
| FR-008 | The interface SHALL include a clear page title or product name identifying Vision Mushroom. |
| FR-009 | The layout SHALL keep the map and coverage information visible together on a typical desktop viewport without mandatory scrolling; on small screens, vertical stacking is acceptable. |
| FR-010 | The viewer SHALL be able to choose delays from 0.2 seconds through 10 seconds between newly reached regions. |
| FR-011 | The viewer SHALL be able to stop the current animation and return to the configuration screen. |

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

- **Target region count** and **coverage percentage** are defined relative to the selected target within the map dataset. In whole-world mode, “100%” means all features in the dataset are reached; for a continent, it means all features classified within that continent are reached. The UI SHALL label the value as target regions to avoid implying a UN member count.

---

## 9. Africa Classification

The implementation SHALL use an explicit allowlist or region property from the geographic source (e.g. continent tag on each feature, or a maintained list of ISO codes for African states) to implement FR-005. The SRS does not mandate a specific third-party list; the chosen list SHALL be documented in the implementation or README for traceability.

---

## 10. Acceptance Criteria Summary

- Whole-world is selected by default; the viewer can instead select a continent.
- Uganda lights first in whole-world and Africa modes; other targets begin within the selected continent.
- Subsequent countries light in random order within the target, with observable Africa bias in whole-world mode over many iterations.
- The selectable delay reaches 10 seconds and the configuration return control stops the active animation.
- Red/green (or configured) semantics are consistent for unreached/reached.
- Coverage numbers and percentage update correctly and match the selected target's feature count.
- Application runs via static hosting after build, with no server dependency for core behavior.

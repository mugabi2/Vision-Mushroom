import { geoNaturalEarth1, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, GeoJsonProperties, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import { countries } from "countries-list";
import { numericToAlpha2 } from "i18n-iso-countries";
import countriesTopology from "world-atlas/countries-110m.json";
import "./style.css";

/** ISO 3166-1 numeric id used by world-atlas for Uganda */
const SEED_NUMERIC_ID = "800";

/** Milliseconds between lighting each new region after the seed */
const STEP_MS = 700;

/**
 * Relative selection weight for African regions vs non-African when choosing randomly.
 * Higher = stronger preference for Africa after Uganda.
 */
const AFRICA_SELECTION_WEIGHT = 5;

const svgNs = "http://www.w3.org/2000/svg";

type CountryFeature = Feature<Geometry, GeoJsonProperties> & { id?: string | number };

function regionKey(f: CountryFeature): string {
  if (f.id != null && f.id !== "") return String(f.id);
  const name = f.properties?.name;
  if (typeof name === "string" && name.length > 0) {
    return `name:${name}`;
  }
  return "unknown";
}

function displayNameForFeature(f: CountryFeature): string {
  const n = f.properties?.name;
  return typeof n === "string" && n.length > 0 ? n : "Unknown region";
}

function isAfricaRegion(f: CountryFeature): boolean {
  const id = f.id;
  if (id != null && id !== "") {
    const a2 = numericToAlpha2(String(id));
    if (a2 && countries[a2 as keyof typeof countries]) {
      return countries[a2 as keyof typeof countries].continent === "AF";
    }
    return false;
  }
  const name = f.properties?.name;
  if (name === "Somaliland") return true;
  return false;
}

function pickWeightedRandom(pool: CountryFeature[]): CountryFeature {
  const weights = pool.map((f) => (isAfricaRegion(f) ? AFRICA_SELECTION_WEIGHT : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

function normalizeHex(input: string): string | null {
  const t = input.trim();
  if (/^#[0-9a-f]{6}$/i.test(t)) return t.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(t)) {
    const h = t.slice(1);
    return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`.toLowerCase();
  }
  return null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const h = normalizeHex(hex.startsWith("#") ? hex : `#${hex}`);
  if (!h) return null;
  const n = parseInt(h.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** Readable button label color on top of company fill */
function contrastButtonLabel(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return "#fff";
  const y = (0.2126 * rgb.r) / 255 + (0.7152 * rgb.g) / 255 + (0.0722 * rgb.b) / 255;
  return y > 0.62 ? "#0d1118" : "#fff";
}

function applyCompanyColor(hex: string): boolean {
  const normalized = normalizeHex(hex);
  const rgb = hexToRgb(hex);
  if (!normalized || !rgb) return false;

  const root = document.documentElement;
  const stroke = `rgb(${Math.round(rgb.r * 0.5)}, ${Math.round(rgb.g * 0.5)}, ${Math.round(rgb.b * 0.5)})`;
  root.style.setProperty("--reached", normalized);
  root.style.setProperty("--reached-stroke", stroke);
  root.style.setProperty("--glow", `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.38)`);
  return true;
}

function updateStats(reached: number, total: number): void {
  const pct = total > 0 ? ((100 * reached) / total).toFixed(1) : "0";
  const elTotal = document.getElementById("stat-total");
  const elReached = document.getElementById("stat-reached");
  const elPercent = document.getElementById("stat-percent");
  if (elTotal) elTotal.textContent = String(total);
  if (elReached) elReached.textContent = String(reached);
  if (elPercent) elPercent.textContent = `${pct}%`;
}

function setLatestBranchName(name: string): void {
  const el = document.getElementById("latest-branch-name");
  if (el) el.textContent = name;
}

function startVisualization(companyName: string): void {
  const svg = document.querySelector<SVGSVGElement>("#map");
  if (!svg) return;

  svg.setAttribute(
    "aria-label",
    `World map for ${companyName}; established regions use your company color`,
  );

  const topology = countriesTopology as unknown as Topology;
  const fc = feature(topology, topology.objects.countries) as FeatureCollection<
    Geometry,
    GeoJsonProperties
  >;
  const features = fc.features as CountryFeature[];

  const width = 960;
  const height = 480;
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

  const projection = geoNaturalEarth1().fitExtent(
    [
      [2, 2],
      [width - 2, height - 2],
    ],
    fc as FeatureCollection,
  );
  const pathFn = geoPath(projection);

  const pathByKey = new Map<string, SVGPathElement>();
  const nameByKey = new Map<string, string>();

  for (const f of features) {
    const d = pathFn(f);
    if (!d) continue;

    const key = regionKey(f);
    nameByKey.set(key, displayNameForFeature(f));

    const pathEl = document.createElementNS(svgNs, "path");
    pathEl.setAttribute("d", d);
    pathEl.setAttribute("class", "country");
    pathEl.dataset.regionKey = key;

    const label = f.properties?.name;
    if (typeof label === "string") pathEl.setAttribute("aria-label", label);

    svg.appendChild(pathEl);
    pathByKey.set(key, pathEl);
  }

  const totalRegions = pathByKey.size;
  const seedKey =
    [...pathByKey.keys()].find((k) => k === SEED_NUMERIC_ID) ??
    [...pathByKey.entries()].find(([, el]) => el.getAttribute("aria-label") === "Uganda")?.[0];

  if (!seedKey) {
    console.error("Uganda (seed) not found in map data.");
    updateStats(0, totalRegions);
    return;
  }

  const reachedKeys = new Set<string>();

  function lightRegion(key: string): void {
    const el = pathByKey.get(key);
    if (!el) return;
    reachedKeys.add(key);
    el.classList.add("is-reached");
    updateStats(reachedKeys.size, totalRegions);
    const regionName = nameByKey.get(key) ?? el.getAttribute("aria-label") ?? "Unknown region";
    setLatestBranchName(regionName);
  }

  updateStats(0, totalRegions);
  lightRegion(seedKey);

  const timer = window.setInterval(() => {
    const remaining = [...pathByKey.keys()].filter((k) => !reachedKeys.has(k));
    if (remaining.length === 0) {
      window.clearInterval(timer);
      return;
    }
    const pool = remaining
      .map((k) => features.find((f) => regionKey(f) === k))
      .filter((f): f is CountryFeature => f != null);
    const next = pickWeightedRandom(pool);
    lightRegion(regionKey(next));
  }, STEP_MS);
}

function wireSetupForm(): void {
  const form = document.getElementById("setup-form");
  const nameInput = document.getElementById("company-name") as HTMLInputElement | null;
  const colorInput = document.getElementById("company-color") as HTMLInputElement | null;
  const hexLabel = document.getElementById("company-color-hex");
  const setupScreen = document.getElementById("setup-screen");
  const appEl = document.getElementById("app");
  const tagline = document.getElementById("company-tagline");
  const submitBtn = form?.querySelector<HTMLButtonElement>('button[type="submit"]');

  if (!form || !nameInput || !colorInput || !setupScreen || !appEl) return;

  const colorPicker = colorInput;

  function syncHexLabel(): void {
    const h = normalizeHex(colorPicker.value);
    if (hexLabel && h) hexLabel.textContent = h;
  }

  colorPicker.addEventListener("input", syncHexLabel);
  syncHexLabel();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const companyName = nameInput.value.trim();
    if (!companyName) {
      nameInput.focus();
      return;
    }

    if (!applyCompanyColor(colorPicker.value)) return;

    if (submitBtn) submitBtn.style.color = contrastButtonLabel(colorPicker.value);

    document.title = `${companyName} – Vision Mushroom`;
    if (tagline) {
      tagline.textContent = `${companyName} — branch expansion across the map`;
    }

    setupScreen.classList.add("is-hidden");
    appEl.classList.remove("is-hidden");
    appEl.removeAttribute("hidden");

    startVisualization(companyName);
  });
}

wireSetupForm();

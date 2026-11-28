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

const SPEED_OPTIONS = {
  1: { label: "Very slow", stepMs: 10000 },
  2: { label: "Slower", stepMs: 5000 },
  3: { label: "Slow", stepMs: 3000 },
  4: { label: "Relaxed", stepMs: 1500 },
  5: { label: "Normal", stepMs: 700 },
  6: { label: "Fast", stepMs: 400 },
  7: { label: "Very fast", stepMs: 200 },
} as const;

type SpeedLevel = keyof typeof SPEED_OPTIONS;
type TargetContinent = "world" | "AF" | "AS" | "EU" | "NA" | "SA" | "OC";

const CONTINENT_NAMES: Record<TargetContinent, string> = {
  world: "the world",
  AF: "Africa",
  AS: "Asia",
  EU: "Europe",
  NA: "North America",
  SA: "South America",
  OC: "Oceania",
};

/**
 * Relative selection weight for African regions vs non-African when choosing randomly.
 * Higher = stronger preference for Africa after Uganda.
 */
const AFRICA_SELECTION_WEIGHT = 5;

const svgNs = "http://www.w3.org/2000/svg";

type CountryFeature = Feature<Geometry, GeoJsonProperties> & { id?: string | number };

let activeTimer: number | null = null;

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

function continentForRegion(f: CountryFeature): string | null {
  const id = f.id;
  if (id != null && id !== "") {
    const a2 = numericToAlpha2(String(id));
    if (a2 && countries[a2 as keyof typeof countries]) {
      return countries[a2 as keyof typeof countries].continent;
    }
    return null;
  }
  const name = f.properties?.name;
  if (name === "Somaliland") return "AF";
  return null;
}

function isAfricaRegion(f: CountryFeature): boolean {
  return continentForRegion(f) === "AF";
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

function stopVisualization(): void {
  if (activeTimer != null) {
    window.clearInterval(activeTimer);
    activeTimer = null;
  }
}

function startVisualization(
  companyName: string,
  stepMs: number,
  targetContinent: TargetContinent,
): void {
  const svg = document.querySelector<SVGSVGElement>("#map");
  if (!svg) return;

  stopVisualization();
  svg.replaceChildren();

  svg.setAttribute(
    "aria-label",
    `World map for ${companyName}; target is ${CONTINENT_NAMES[targetContinent]} and established regions use your company color`,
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
  const featureByKey = new Map<string, CountryFeature>();
  const eligibleKeys = new Set<string>();

  for (const f of features) {
    const d = pathFn(f);
    if (!d) continue;

    const key = regionKey(f);
    nameByKey.set(key, displayNameForFeature(f));
    featureByKey.set(key, f);

    const pathEl = document.createElementNS(svgNs, "path");
    pathEl.setAttribute("d", d);
    const isEligible = targetContinent === "world" || continentForRegion(f) === targetContinent;
    pathEl.setAttribute("class", isEligible ? "country" : "country is-out-of-scope");
    if (isEligible) eligibleKeys.add(key);
    pathEl.dataset.regionKey = key;

    const label = f.properties?.name;
    if (typeof label === "string") pathEl.setAttribute("aria-label", label);

    svg.appendChild(pathEl);
    pathByKey.set(key, pathEl);
  }

  const totalRegions = eligibleKeys.size;
  const ugandaKey =
    [...eligibleKeys].find((k) => k === SEED_NUMERIC_ID) ??
    [...eligibleKeys].find((k) => pathByKey.get(k)?.getAttribute("aria-label") === "Uganda");
  const seedKey = ugandaKey ?? [...eligibleKeys][Math.floor(Math.random() * eligibleKeys.size)];

  if (!seedKey) {
    console.error("No regions were found for the selected target.");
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

  activeTimer = window.setInterval(() => {
    const remaining = [...eligibleKeys].filter((k) => !reachedKeys.has(k));
    if (remaining.length === 0) {
      stopVisualization();
      return;
    }
    const pool = remaining
      .map((k) => featureByKey.get(k))
      .filter((f): f is CountryFeature => f != null);
    const next = pickWeightedRandom(pool);
    lightRegion(regionKey(next));
  }, stepMs);
}

function wireSetupForm(): void {
  const form = document.getElementById("setup-form");
  const nameInput = document.getElementById("company-name") as HTMLInputElement | null;
  const colorInput = document.getElementById("company-color") as HTMLInputElement | null;
  const speedInput = document.getElementById("company-speed") as HTMLInputElement | null;
  const continentInput = document.getElementById("target-continent") as HTMLSelectElement | null;
  const speedValue = document.getElementById("company-speed-value") as HTMLOutputElement | null;
  const hexLabel = document.getElementById("company-color-hex");
  const setupScreen = document.getElementById("setup-screen");
  const appEl = document.getElementById("app");
  const tagline = document.getElementById("company-tagline");
  const companyTitle = document.getElementById("company-name-title");
  const backButton = document.getElementById("back-to-setup") as HTMLButtonElement | null;
  const map = document.getElementById("map");
  const outsideLegend = document.getElementById("legend-outside");
  const submitBtn = form?.querySelector<HTMLButtonElement>('button[type="submit"]');

  if (
    !form ||
    !nameInput ||
    !colorInput ||
    !speedInput ||
    !continentInput ||
    !setupScreen ||
    !appEl
  ) return;

  const colorPicker = colorInput;

  function syncHexLabel(): void {
    const h = normalizeHex(colorPicker.value);
    if (hexLabel && h) hexLabel.textContent = h;
  }

  colorPicker.addEventListener("input", syncHexLabel);
  syncHexLabel();

  function selectedSpeed(): (typeof SPEED_OPTIONS)[SpeedLevel] {
    const level = Number(speedInput?.value ?? 5) as SpeedLevel;
    return SPEED_OPTIONS[level] ?? SPEED_OPTIONS[5];
  }

  function syncSpeedLabel(): void {
    const option = selectedSpeed();
    if (speedValue) {
      speedValue.textContent = `${option.label} · ${(option.stepMs / 1000).toFixed(1)} sec`;
    }
  }

  speedInput.addEventListener("input", syncSpeedLabel);
  syncSpeedLabel();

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
    if (companyTitle) companyTitle.textContent = companyName;
    const targetContinent = continentInput.value as TargetContinent;
    if (tagline) {
      tagline.textContent = `Branch expansion across ${CONTINENT_NAMES[targetContinent]}`;
    }
    outsideLegend?.classList.toggle("is-hidden", targetContinent === "world");

    setupScreen.classList.add("is-hidden");
    appEl.classList.remove("is-hidden");
    appEl.removeAttribute("hidden");

    startVisualization(companyName, selectedSpeed().stepMs, targetContinent);
  });

  backButton?.addEventListener("click", () => {
    stopVisualization();
    map?.replaceChildren();
    updateStats(0, 0);
    setLatestBranchName("—");
    appEl.classList.add("is-hidden");
    appEl.setAttribute("hidden", "");
    setupScreen.classList.remove("is-hidden");
    document.title = "Vision Mushroom – Global expansion";
    nameInput.focus();
  });
}

wireSetupForm();

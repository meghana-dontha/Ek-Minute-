/**
 * gen-state-paths.mjs
 * Reads india_states.geojson (from scratch dir), projects each state polygon
 * to SVG coords using Mercator, and writes app/data/india-states-svg.json
 *
 * Usage: node scripts/gen-state-paths.mjs
 * No external dependencies required.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// ── Mercator projection helpers ────────────────────────────────────────────
const DEG = Math.PI / 180;

/** Mercator Y for latitude in degrees */
function mercY(lat) {
  return Math.log(Math.tan(Math.PI / 4 + (lat * DEG) / 2));
}

/**
 * Build a projection function given the GeoJSON bounds and target SVG size.
 * Returns (lon, lat) → [svgX, svgY]
 */
function buildProjection(bounds, svgW, svgH, padPct = 0.04) {
  const [minLon, minLat, maxLon, maxLat] = bounds;
  const pad = padPct;
  const lonMinRad = minLon * DEG;
  const lonMaxRad = maxLon * DEG;
  const lonRange = lonMaxRad - lonMinRad;
  const mercMin = mercY(minLat);
  const mercMax = mercY(maxLat);
  const mercRange = mercMax - mercMin;

  const scaleX = (svgW * (1 - 2 * pad)) / lonRange;
  const scaleY = (svgH * (1 - 2 * pad)) / mercRange;
  const scale = Math.min(scaleX, scaleY);

  const projW = lonRange * scale;
  const projH = mercRange * scale;
  const offX = (svgW - projW) / 2;
  const offY = (svgH - projH) / 2;

  return (lon, lat) => {
    const x = offX + (lon * DEG - lonMinRad) * scale;
    const y = offY + (mercMax - mercY(lat)) * scale;
    return [x, y];
  };
}

/** Compute bounding box of all features */
function computeBounds(features) {
  let minLon = Infinity, minLat = Infinity, maxLon = -Infinity, maxLat = -Infinity;
  for (const f of features) {
    for (const [lon, lat] of allCoords(f.geometry)) {
      if (lon < minLon) minLon = lon;
      if (lat < minLat) minLat = lat;
      if (lon > maxLon) maxLon = lon;
      if (lat > maxLat) maxLat = lat;
    }
  }
  return [minLon, minLat, maxLon, maxLat];
}

/** Iterate all [lon, lat] coordinate pairs in a geometry */
function* allCoords(geom) {
  if (!geom) return;
  if (geom.type === "Point") yield geom.coordinates;
  else if (geom.type === "LineString") yield* geom.coordinates;
  else if (geom.type === "Polygon") for (const ring of geom.coordinates) yield* ring;
  else if (geom.type === "MultiPolygon") for (const poly of geom.coordinates) for (const ring of poly) yield* ring;
  else if (geom.type === "MultiLineString") for (const ls of geom.coordinates) yield* ls;
  else if (geom.type === "GeometryCollection") for (const g of geom.geometries) yield* allCoords(g);
}

/** Convert a ring (array of [lon,lat]) to an SVG path fragment */
function ringToPath(ring, project) {
  if (ring.length < 2) return "";
  const parts = [];
  for (let i = 0; i < ring.length; i++) {
    const [x, y] = project(ring[i][0], ring[i][1]);
    parts.push(`${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return parts.join(" ") + " Z";
}

/** Convert a Polygon or MultiPolygon geometry to an SVG path string */
function geomToPath(geom, project) {
  if (!geom) return "";
  if (geom.type === "Polygon") {
    return geom.coordinates.map(ring => ringToPath(ring, project)).join(" ");
  }
  if (geom.type === "MultiPolygon") {
    return geom.coordinates
      .map(poly => poly.map(ring => ringToPath(ring, project)).join(" "))
      .join(" ");
  }
  return "";
}

/** Compute centroid of a polygon ring */
function ringCentroid(ring) {
  let ax = 0, ay = 0, signedArea = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const x0 = ring[i][0], y0 = ring[i][1];
    const x1 = ring[i + 1][0], y1 = ring[i + 1][1];
    const a = x0 * y1 - x1 * y0;
    signedArea += a;
    ax += (x0 + x1) * a;
    ay += (y0 + y1) * a;
  }
  signedArea /= 2;
  if (Math.abs(signedArea) < 1e-10) {
    // fallback: average of ring points
    const pts = ring.slice(0, -1);
    return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  }
  return [ax / (6 * signedArea), ay / (6 * signedArea)];
}

/** Compute geographic centroid of a geometry (lon, lat) */
function geomCentroid(geom) {
  if (!geom) return [80, 22]; // fallback: center of India
  if (geom.type === "Polygon") return ringCentroid(geom.coordinates[0]);
  if (geom.type === "MultiPolygon") {
    // Use largest polygon by ring length
    let best = geom.coordinates[0];
    for (const poly of geom.coordinates) if (poly[0].length > best[0].length) best = poly;
    return ringCentroid(best[0]);
  }
  return [80, 22];
}

// ── State name normalisation map ───────────────────────────────────────────
// Which property holds the state name in this GeoJSON
const STATE_NAME_PROP = "st_nm"; // district-level file uses st_nm

const STATE_ID_MAP = {
  "Andaman and Nicobar Islands": "AN",
  "Andhra Pradesh": "AP",
  "Arunachal Pradesh": "AR",
  "Assam": "AS",
  "Bihar": "BR",
  "Chandigarh": "CH",
  "Chhattisgarh": "CG",
  "Dadra and Nagar Haveli and Daman and Diu": "DD",
  "Dadra and Nagar Haveli": "DN",
  "Daman and Diu": "DD",
  "Delhi": "DL",
  "NCT of Delhi": "DL",
  "Goa": "GA",
  "Gujarat": "GJ",
  "Haryana": "HR",
  "Himachal Pradesh": "HP",
  "Jammu and Kashmir": "JK",
  "Jharkhand": "JH",
  "Karnataka": "KA",
  "Kerala": "KL",
  "Ladakh": "LA",
  "Lakshadweep": "LD",
  "Madhya Pradesh": "MP",
  "Maharashtra": "MH",
  "Manipur": "MN",
  "Meghalaya": "ML",
  "Mizoram": "MZ",
  "Nagaland": "NL",
  "Odisha": "OD",
  "Orissa": "OD",
  "Puducherry": "PY",
  "Pondicherry": "PY",
  "Punjab": "PB",
  "Rajasthan": "RJ",
  "Sikkim": "SK",
  "Tamil Nadu": "TN",
  "Telangana": "TS",
  "Tripura": "TR",
  "Uttar Pradesh": "UP",
  "Uttarakhand": "UK",
  "Uttaranchal": "UK",
  "West Bengal": "WB",
};

// ── Main ───────────────────────────────────────────────────────────────────
const GEOJSON_PATH = path.join(
  ROOT, "..", ".gemini", "antigravity", "brain",
  "d143d874-2b57-4516-b334-f756d3fbb15b", "scratch", "india_states.geojson"
);
const OUT_PATH = path.join(ROOT, "app", "data", "india-states-svg.json");

const SVG_W = 500;
const SVG_H = 580;

console.log("Reading GeoJSON…");
const raw = fs.readFileSync(GEOJSON_PATH, "utf8");
const geojson = JSON.parse(raw);
const features = geojson.features || [];
console.log(`Found ${features.length} features`);

console.log("Computing bounds…");
const bounds = computeBounds(features);
console.log(`Bounds: lon [${bounds[0].toFixed(2)}, ${bounds[2].toFixed(2)}], lat [${bounds[1].toFixed(2)}, ${bounds[3].toFixed(2)}]`);

const project = buildProjection(bounds, SVG_W, SVG_H);

console.log("Grouping districts by state and projecting…");

// Group features by state name
const byState = new Map();
for (const f of features) {
  const props = f.properties || {};
  // Support district-level (st_nm) or state-level (NAME_1, ST_NM, name, etc.)
  const rawName = props[STATE_NAME_PROP]
    || props.NAME_1 || props.ST_NM || props.state || props.NAME || props.name || "Unknown";
  if (!byState.has(rawName)) byState.set(rawName, { features: [] });
  byState.get(rawName).features.push(f);
}

const states = [];

for (const [rawName, group] of byState) {
  const id = STATE_ID_MAP[rawName] || rawName.slice(0, 2).toUpperCase();

  // Merge all district paths into one combined SVG path string
  const svgPath = group.features
    .map(f => geomToPath(f.geometry, project))
    .filter(Boolean)
    .join(" ");
  if (!svgPath) continue;

  // Centroid: use the centroid of the state's geographic centroid (average of district centroids weighted by ring length)
  let sumLon = 0, sumLat = 0, totalWeight = 0;
  for (const f of group.features) {
    const [cLon, cLat] = geomCentroid(f.geometry);
    const weight = [...allCoords(f.geometry)].length || 1;
    sumLon += cLon * weight;
    sumLat += cLat * weight;
    totalWeight += weight;
  }
  const geoLon = totalWeight > 0 ? sumLon / totalWeight : 80;
  const geoLat = totalWeight > 0 ? sumLat / totalWeight : 22;
  const [cx, cy] = project(geoLon, geoLat);

  states.push({ id, name: rawName, path: svgPath, cx: +cx.toFixed(1), cy: +cy.toFixed(1) });
}

console.log(`Grouped into ${states.length} states`);

// Sort by name for readability
states.sort((a, b) => a.name.localeCompare(b.name));

fs.writeFileSync(OUT_PATH, JSON.stringify(states, null, 2), "utf8");
const size = fs.statSync(OUT_PATH).size;
console.log(`Written ${OUT_PATH} (${(size / 1024).toFixed(1)} KB)`);
console.log("Done!");

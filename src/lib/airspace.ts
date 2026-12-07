// Airspace data for India. Andhra Pradesh is the launch state, so most sample NOTAMs are there.
//
// Airports are real (OurAirports, see airportsIndia.ts). Red zones and NOTAMs are SAMPLE data shaped
// like the real thing: official zones come from the DGCA airspace map (DigitalSky) and temporary
// restrictions from AAI NOTAMs. Until a data agreement with DGCA/AAI exists, Nav must say so on
// every screen that shows this data.

export type LngLat = [number, number];

export type Airport = { code: string; name: string; at: LngLat; size: "large" | "medium" | "small"; state: string };

import { AIRPORTS } from "./airportsIndia";
export { AIRPORTS };

/**
 * Drone Rules 2021 (as amended), simplified for the prototype:
 * - within 8 km of an airport perimeter: yellow, needs ATC permission;
 * - 8–12 km: up to 200 ft without permission, higher needs permission;
 * - elsewhere green: up to 400 ft without permission;
 * - red zones: only with central government permission.
 * The airport perimeter is approximated as a 2 km circle around the reference point.
 */
export const RULES = {
  perimeterKm: 2,
  yellowInnerKm: 8,
  yellowOuterKm: 12,
  yellowOuterMaxFt: 200,
  greenMaxFt: 400,
};

export type RedZone = { id: string; name: string; at: LngLat; radiusKm: number; reason: string };

/** Sample red zones (illustrative positions and sizes, not the official designations). */
export const RED_ZONES: RedZone[] = [
  { id: "R-CV", name: "Central Vista, New Delhi", at: [77.2066, 28.6143], radiusKm: 4, reason: "Government complex" },
  { id: "R-BARC", name: "BARC Trombay, Mumbai", at: [72.9197, 19.0205], radiusKm: 3, reason: "Nuclear installation" },
  { id: "R-TAPS", name: "Tarapur atomic power station", at: [72.6614, 19.8317], radiusKm: 5, reason: "Nuclear installation" },
  { id: "R-MAPS", name: "Kalpakkam nuclear complex", at: [80.1744, 12.5583], radiusKm: 5, reason: "Nuclear installation" },
  { id: "R-KKNPP", name: "Kudankulam nuclear plant", at: [77.7128, 8.1683], radiusKm: 5, reason: "Nuclear installation" },
  { id: "R-VSSC", name: "Vikram Sarabhai Space Centre, Thumba", at: [76.8697, 8.5336], radiusKm: 3, reason: "Strategic installation" },
  { id: "R-SHAR", name: "Sriharikota launch centre", at: [80.2304, 13.7199], radiusKm: 12, reason: "Strategic installation" },
  { id: "R-ENC", name: "Visakhapatnam naval area", at: [83.2837, 17.6868], radiusKm: 4, reason: "Defence area" },
  { id: "R-AMV", name: "Amaravati secretariat", at: [80.5101, 16.5087], radiusKm: 2, reason: "Government complex" },
];

export type Notam = {
  id: string;
  title: string;
  at: LngLat;
  radiusKm: number;
  maxFt: number | null; // null = surface to unlimited, i.e. no drones at all
  from: string; // ISO
  to: string; // ISO
  text: string;
};

/** Sample NOTAMs, dated around today so the prototype always has something active. */
export function sampleNotams(now = new Date()): Notam[] {
  const day = (d: number, h: number) => {
    const t = new Date(now);
    t.setDate(t.getDate() + d);
    t.setHours(h, 0, 0, 0);
    return t.toISOString();
  };
  return [
    {
      id: "N-SAMPLE-01",
      title: "VIP movement, Tirupati",
      at: [79.4192, 13.6288],
      radiusKm: 5,
      maxFt: null,
      from: day(0, 6),
      to: day(1, 20),
      text: "Temporary no-drone area for a VIP visit. All unmanned aircraft operations prohibited.",
    },
    {
      id: "N-SAMPLE-02",
      title: "Air display, RK Beach Visakhapatnam",
      at: [83.3245, 17.7144],
      radiusKm: 3,
      maxFt: null,
      from: day(2, 9),
      to: day(2, 18),
      text: "Aerobatic display. Drone operations prohibited during the display window.",
    },
    {
      id: "N-SAMPLE-04",
      title: "Ceremonial rehearsal, New Delhi",
      at: [77.2295, 28.6129],
      radiusKm: 6,
      maxFt: null,
      from: day(0, 8),
      to: day(3, 13),
      text: "Parade rehearsals along Kartavya Path. All unmanned aircraft operations prohibited.",
    },
    {
      id: "N-SAMPLE-03",
      title: "Drone City test window, Orvakal",
      at: [78.135, 15.69],
      radiusKm: 4,
      maxFt: 400,
      from: day(-1, 7),
      to: day(5, 19),
      text: "Temporary segregated area for drone testing. Only flights coordinated with APDC up to 400 ft AGL.",
    },
  ];
}

export const DRONE_CITY: { name: string; at: LngLat } = { name: "Drone City, Orvakal", at: [78.135, 15.69] };

/** India, west-south to east-north, for framing the map. */
export const INDIA_BOUNDS: [LngLat, LngLat] = [[68.1, 6.7], [97.4, 35.6]];

/** Andhra Pradesh, the launch state, where the simulated fleet flies. */
export const AP_BOUNDS: [LngLat, LngLat] = [[76.8, 12.6], [84.8, 19.15]];

/** Great-circle distance in km. */
export function distanceKm([lng1, lat1]: LngLat, [lng2, lat2]: LngLat): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

/** A circle as a GeoJSON ring (good enough at these sizes). */
export function circle([lng, lat]: LngLat, radiusKm: number, steps = 64): LngLat[] {
  const ring: LngLat[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    const dLat = (radiusKm / 111.32) * Math.sin(a);
    const dLng = (radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180))) * Math.cos(a);
    ring.push([lng + dLng, lat + dLat]);
  }
  return ring;
}

/** All zones as GeoJSON for the map: green is the default, so only yellow and red are drawn. */
export function zonesGeoJSON(notams: Notam[]) {
  const features: GeoJSON.Feature[] = [];
  for (const a of AIRPORTS) {
    features.push({
      type: "Feature",
      properties: { kind: "yellow-outer", label: `${a.name}: up to ${RULES.yellowOuterMaxFt} ft without permission` },
      geometry: { type: "Polygon", coordinates: [circle(a.at, RULES.perimeterKm + RULES.yellowOuterKm), circle(a.at, RULES.perimeterKm + RULES.yellowInnerKm).reverse()] },
    });
    features.push({
      type: "Feature",
      properties: { kind: "yellow", label: `${a.name}: ATC permission required` },
      geometry: { type: "Polygon", coordinates: [circle(a.at, RULES.perimeterKm + RULES.yellowInnerKm)] },
    });
  }
  for (const r of RED_ZONES) {
    features.push({ type: "Feature", properties: { kind: "red", label: `${r.name} (sample red zone)` }, geometry: { type: "Polygon", coordinates: [circle(r.at, r.radiusKm)] } });
  }
  for (const n of notams) {
    features.push({ type: "Feature", properties: { kind: "notam", label: `${n.id}: ${n.title}` }, geometry: { type: "Polygon", coordinates: [circle(n.at, n.radiusKm)] } });
  }
  return { type: "FeatureCollection", features } as GeoJSON.FeatureCollection;
}

export function airportsGeoJSON() {
  return {
    type: "FeatureCollection",
    features: AIRPORTS.map((a) => ({ type: "Feature", properties: { label: `${a.code} · ${a.name}`, size: a.size }, geometry: { type: "Point", coordinates: a.at } })),
  } as GeoJSON.FeatureCollection;
}

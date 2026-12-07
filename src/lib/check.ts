import { AIRPORTS, RED_ZONES, RULES, distanceKm, type LngLat, type Notam } from "./airspace";

export type Category = "nano" | "micro" | "small" | "medium";
export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "nano", label: "Nano (up to 250 g)" },
  { id: "micro", label: "Micro (250 g – 2 kg)" },
  { id: "small", label: "Small (2 – 25 kg)" },
  { id: "medium", label: "Medium (25 – 150 kg)" },
];

export type Flight = {
  at: LngLat;
  altitudeFt: number;
  start: Date;
  end: Date;
  category: Category;
  uin: boolean; // drone registered (UIN)
  rpc: boolean; // pilot certificate valid
  insurance: boolean;
};

export type Weather = { windMs: number; gustMs: number; rainMm: number; isDay: boolean; source: "open-meteo" };

export type Status = "pass" | "warn" | "fail";
export type CheckItem = { id: string; label: string; status: Status; detail: string };
export type Verdict = "go" | "permission" | "no-fly";
export type CheckResult = { verdict: Verdict; items: CheckItem[] };

/** Weather at the spot for the flight's start hour, from Open-Meteo (free, no key). */
export async function fetchWeather(at: LngLat, when: Date): Promise<Weather | null> {
  const [lng, lat] = at;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&hourly=wind_speed_10m,wind_gusts_10m,precipitation,is_day&wind_speed_unit=ms&timezone=Asia%2FKolkata&forecast_days=16`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const times: string[] = data.hourly.time;
    // Open-Meteo hours are local "YYYY-MM-DDTHH:00"; match the flight's local hour in India.
    const local = new Date(when.getTime() + 5.5 * 3600_000).toISOString().slice(0, 13);
    const i = times.findIndex((t) => t.startsWith(local));
    if (i < 0) return null;
    return {
      windMs: data.hourly.wind_speed_10m[i],
      gustMs: data.hourly.wind_gusts_10m[i],
      rainMm: data.hourly.precipitation[i],
      isDay: data.hourly.is_day[i] === 1,
      source: "open-meteo",
    };
  } catch {
    return null;
  }
}

const overlaps = (aFrom: Date, aTo: Date, bFrom: Date, bTo: Date) => aFrom < bTo && bFrom < aTo;

/**
 * The pre-flight check. Advisory only: it mirrors the published rules so the operator can see
 * problems early, but permission itself always comes from DigitalSky.
 * `extra` items (such as airworthiness from the registry) count towards the verdict like the rest.
 */
export function checkFlight(f: Flight, notams: Notam[], weather: Weather | null, extra: CheckItem[] = []): CheckResult {
  const items: CheckItem[] = [];

  // Red zones
  const red = RED_ZONES.find((r) => distanceKm(f.at, r.at) <= r.radiusKm);
  items.push(
    red
      ? { id: "red", label: "Red zone", status: "fail", detail: `Inside ${red.name} (${red.reason}). Only possible with central government permission.` }
      : { id: "red", label: "Red zone", status: "pass", detail: "Not inside a red zone." },
  );

  // Temporary restrictions
  const active = notams.filter((n) => distanceKm(f.at, n.at) <= n.radiusKm && overlaps(f.start, f.end, new Date(n.from), new Date(n.to)));
  const blocking = active.filter((n) => n.maxFt === null || f.altitudeFt > n.maxFt);
  items.push(
    blocking.length
      ? { id: "notam", label: "NOTAMs", status: "fail", detail: blocking.map((n) => `${n.id}: ${n.title}`).join("; ") }
      : active.length
        ? { id: "notam", label: "NOTAMs", status: "warn", detail: `${active.map((n) => n.id).join(", ")} applies. ${active[0].text}` }
        : { id: "notam", label: "NOTAMs", status: "pass", detail: "No active NOTAM for this place and time." },
  );

  // Zone by distance to the nearest airport
  const nearest = AIRPORTS.map((a) => ({ a, km: Math.max(0, distanceKm(f.at, a.at) - RULES.perimeterKm) })).sort((x, y) => x.km - y.km)[0];
  let zone: CheckItem;
  if (nearest.km < RULES.yellowInnerKm) {
    zone = { id: "zone", label: "Airspace zone", status: "warn", detail: `Yellow zone: ${nearest.km.toFixed(1)} km from ${nearest.a.name} (${nearest.a.code}). Needs ATC permission through DigitalSky.` };
  } else if (nearest.km < RULES.yellowOuterKm) {
    zone =
      f.altitudeFt <= RULES.yellowOuterMaxFt
        ? { id: "zone", label: "Airspace zone", status: "pass", detail: `${nearest.km.toFixed(1)} km from ${nearest.a.name}: up to ${RULES.yellowOuterMaxFt} ft is allowed without permission.` }
        : { id: "zone", label: "Airspace zone", status: "warn", detail: `${nearest.km.toFixed(1)} km from ${nearest.a.name}: above ${RULES.yellowOuterMaxFt} ft needs permission.` };
  } else {
    zone =
      f.altitudeFt <= RULES.greenMaxFt
        ? { id: "zone", label: "Airspace zone", status: "pass", detail: `Green zone, up to ${RULES.greenMaxFt} ft without permission.` }
        : { id: "zone", label: "Airspace zone", status: "warn", detail: `Above ${RULES.greenMaxFt} ft is yellow airspace and needs permission.` };
  }
  items.push(zone);

  // Paperwork
  items.push(
    f.uin || f.category === "nano"
      ? { id: "uin", label: "Drone registration (UIN)", status: "pass", detail: f.category === "nano" && !f.uin ? "Nano drones for non-commercial use are exempt." : "Registered." }
      : { id: "uin", label: "Drone registration (UIN)", status: "fail", detail: "The drone needs a UIN on DigitalSky before it can fly." },
  );
  items.push(
    f.rpc || f.category === "nano"
      ? { id: "rpc", label: "Remote pilot certificate", status: "pass", detail: f.category === "nano" && !f.rpc ? "Not needed for nano drones flown non-commercially." : "Valid." }
      : { id: "rpc", label: "Remote pilot certificate", status: "fail", detail: "The pilot needs a valid RPC for this drone category." },
  );
  items.push(
    f.insurance
      ? { id: "ins", label: "Third-party insurance", status: "pass", detail: "In place." }
      : { id: "ins", label: "Third-party insurance", status: "warn", detail: "Third-party insurance is required for commercial operations." },
  );

  // Weather
  if (!weather) {
    items.push({ id: "wx", label: "Weather", status: "warn", detail: "No forecast available for this time. Check conditions on site." });
  } else {
    const wx: CheckItem =
      weather.gustMs > 12
        ? { id: "wx", label: "Weather", status: "fail", detail: `Gusts ${weather.gustMs.toFixed(0)} m/s: too strong for most drones.` }
        : weather.windMs > 8 || weather.rainMm > 0.3
          ? { id: "wx", label: "Weather", status: "warn", detail: `Wind ${weather.windMs.toFixed(0)} m/s, gusts ${weather.gustMs.toFixed(0)} m/s, rain ${weather.rainMm.toFixed(1)} mm/h.` }
          : { id: "wx", label: "Weather", status: "pass", detail: `Wind ${weather.windMs.toFixed(0)} m/s, gusts ${weather.gustMs.toFixed(0)} m/s, no significant rain.` };
    items.push(wx);
    items.push(
      weather.isDay
        ? { id: "day", label: "Daylight", status: "pass", detail: "Daytime operation." }
        : { id: "day", label: "Daylight", status: "warn", detail: "Night operation: check that your permission covers flying at night." },
    );
  }

  items.push(...extra);

  const verdict: Verdict = items.some((i) => i.status === "fail")
    ? "no-fly"
    : items.some((i) => i.id === "zone" && i.status === "warn")
      ? "permission"
      : "go";
  return { verdict, items };
}

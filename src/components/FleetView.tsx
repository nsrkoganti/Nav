"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { MapView } from "@/components/MapView";
import { AIRPORTS, AP_BOUNDS, RED_ZONES, RULES, distanceKm, sampleNotams, type LngLat } from "@/lib/airspace";
import { addAirspace } from "@/lib/mapLayers";

// Simulated fleet in the launch state, Andhra Pradesh: real kinds of work, invented operators and routes.
type Drone = { id: string; operator: string; mission: string; altitudeFt: number; route: LngLat[]; kmh: number };

const DRONES: Drone[] = [
  { id: "APD-101", operator: "Godavari Agri Services", mission: "Crop spraying", altitudeFt: 30, kmh: 18, route: [[81.74, 16.95], [81.8, 16.95], [81.8, 16.985], [81.74, 16.985]] },
  { id: "APD-204", operator: "Kurnool Survey Co.", mission: "Land survey", altitudeFt: 120, kmh: 36, route: [[78.09, 15.655], [78.17, 15.715]] },
  { id: "APD-205", operator: "Drone City test range", mission: "Test flight", altitudeFt: 150, kmh: 36, route: [[78.17, 15.655], [78.09, 15.715]] },
  { id: "APD-310", operator: "Krishna Medlink", mission: "Medical delivery", altitudeFt: 200, kmh: 60, route: [[80.62, 16.5], [80.47, 16.53]] },
  { id: "APD-412", operator: "Vizag Port Inspect", mission: "Port inspection", altitudeFt: 90, kmh: 24, route: [[83.33, 17.75], [83.37, 17.765]] },
];

type Live = { id: string; at: LngLat; altitudeFt: number; battery: number };
type Alert = { key: string; level: "conflict" | "geofence" | "caution"; text: string };

const SPEEDUP = 30; // simulated seconds per real second

function routeLength(r: LngLat[]) {
  let km = 0;
  for (let i = 1; i < r.length; i++) km += distanceKm(r[i - 1], r[i]);
  return km;
}

/** Position after travelling `km` along the route, going back and forth. */
function positionAt(r: LngLat[], km: number): LngLat {
  const total = routeLength(r);
  let d = km % (2 * total);
  if (d > total) d = 2 * total - d;
  for (let i = 1; i < r.length; i++) {
    const seg = distanceKm(r[i - 1], r[i]);
    if (d <= seg) {
      const t = seg ? d / seg : 0;
      return [r[i - 1][0] + (r[i][0] - r[i - 1][0]) * t, r[i - 1][1] + (r[i][1] - r[i - 1][1]) * t];
    }
    d -= seg;
  }
  return r[r.length - 1];
}

function alertsFor(live: Live[]): Alert[] {
  const now = new Date();
  const notams = sampleNotams(now).filter((n) => new Date(n.from) <= now && now <= new Date(n.to));
  const out: Alert[] = [];
  // Conflicts: closer than 500 m and within 100 ft of each other.
  for (let i = 0; i < live.length; i++)
    for (let j = i + 1; j < live.length; j++) {
      const km = distanceKm(live[i].at, live[j].at);
      if (km < 0.5 && Math.abs(live[i].altitudeFt - live[j].altitudeFt) < 100)
        out.push({ key: `c-${live[i].id}-${live[j].id}`, level: "conflict", text: `${live[i].id} and ${live[j].id} are ${Math.round(km * 1000)} m apart at similar height` });
    }
  for (const d of live) {
    const red = RED_ZONES.find((r) => distanceKm(d.at, r.at) <= r.radiusKm);
    if (red) out.push({ key: `r-${d.id}`, level: "geofence", text: `${d.id} entered ${red.name} (red zone)` });
    const notam = notams.find((n) => distanceKm(d.at, n.at) <= n.radiusKm && (n.maxFt === null || d.altitudeFt > n.maxFt));
    if (notam) out.push({ key: `n-${d.id}`, level: "geofence", text: `${d.id} inside ${notam.id}: ${notam.title}` });
    const airport = AIRPORTS.find((a) => distanceKm(d.at, a.at) - RULES.perimeterKm < RULES.yellowInnerKm);
    if (airport) out.push({ key: `y-${d.id}`, level: "caution", text: `${d.id} within 8 km of ${airport.name}: ATC permission must be on file` });
    if (d.battery < 25) out.push({ key: `b-${d.id}`, level: "caution", text: `${d.id} battery ${Math.round(d.battery)}%: return to base` });
  }
  return out;
}

const LEVEL = {
  conflict: { label: "CONFLICT", text: "text-nofly", bar: "bg-nofly" },
  geofence: { label: "GEOFENCE", text: "text-nofly", bar: "bg-nofly" },
  caution: { label: "CAUTION", text: "text-permit", bar: "bg-permit" },
};

export function FleetView() {
  const [live, setLive] = useState<Live[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markers = useRef(new Map<string, Marker>());
  const [ready, setReady] = useState(false);

  const onReady = (map: MapLibreMap, lib: typeof import("maplibre-gl")) => {
    mapRef.current = map;
    addAirspace(map, lib, sampleNotams());
    map.addSource("routes", {
      type: "geojson",
      data: { type: "FeatureCollection", features: DRONES.map((d) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: d.route } })) },
    });
    map.addLayer({ id: "routes", type: "line", source: "routes", paint: { "line-color": "#121212", "line-opacity": 0.55, "line-width": 1, "line-dasharray": [3, 3] } });
    for (const d of DRONES) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "flex items-center gap-1 bg-ink py-px pl-1 pr-1.5 font-mono text-[10.5px] font-medium text-paper";
      el.innerHTML = `<span class="h-2 w-2 bg-signal"></span>${d.id}`;
      el.onclick = () => setSelected(d.id);
      markers.current.set(d.id, new lib.Marker({ element: el }).setLngLat(d.route[0]).addTo(map));
    }
    setReady(true);
  };

  // Move the fleet: one simulated tick every half second.
  useEffect(() => {
    if (!ready) return;
    let started: number | null = null;
    const tick = () => {
      const t = performance.now();
      started ??= t;
      const secs = ((t - started) / 1000) * SPEEDUP;
      const next = DRONES.map((d, i) => ({
        id: d.id,
        at: positionAt(d.route, (d.kmh / 3600) * secs + i * 0.7),
        altitudeFt: d.altitudeFt,
        battery: Math.max(5, 96 - i * 9 - secs / 60),
      }));
      for (const n of next) markers.current.get(n.id)?.setLngLat(n.at);
      setLive(next);
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [ready]);

  const alerts = alertsFor(live);
  const flagged = new Set(alerts.filter((a) => a.level !== "caution").flatMap((a) => DRONES.filter((d) => a.text.includes(d.id)).map((d) => d.id)));

  // Colour each marker by its worst alert.
  useEffect(() => {
    for (const [id, m] of markers.current) {
      const dot = m.getElement().firstElementChild as HTMLElement | null;
      if (dot) dot.className = `h-2 w-2 ${flagged.has(id) ? "bg-nofly animate-pulse" : "bg-signal"}`;
    }
  });

  const focus = (id: string) => {
    setSelected(id);
    const d = live.find((l) => l.id === id);
    if (d) mapRef.current?.flyTo({ center: d.at, zoom: 12 });
  };

  return (
    <div className="grid flex-1 grid-rows-[55vh_auto] lg:h-[calc(100vh-3.5rem)] lg:grid-cols-[1fr_440px] lg:grid-rows-1">
      <div className="relative">
        <MapView onReady={onReady} bounds={AP_BOUNDS} />
        <p className="pointer-events-none absolute bottom-3 left-3 border border-hair bg-paper/95 px-2 py-1 font-mono text-[10.5px] text-muted">
          SIMULATED FLEET · {SPEEDUP}× · SAMPLE AIRSPACE
        </p>
      </div>

      <aside className="overflow-y-auto border-hair bg-bone px-5 py-6 lg:border-l">
        <p className="font-mono text-[10.5px] text-muted">04 / FLEET</p>
        <h1 className="wide mt-2 text-[1.9rem] font-semibold leading-none">Live fleet</h1>

        <section className="mt-8">
          <h2 className="flex items-baseline justify-between font-mono text-[10.5px] text-muted">
            <span>ALERTS</span>
            <span className={alerts.length ? "text-nofly" : "text-go"}>{alerts.length ? String(alerts.length).padStart(2, "0") : "ALL CLEAR"}</span>
          </h2>
          <ul className="mt-3 border-t border-hair" aria-live="polite">
            {alerts.map((a) => (
              <li key={a.key} className="grid grid-cols-[3px_1fr] gap-3 border-b border-hair py-3">
                <span className={LEVEL[a.level].bar} />
                <p className="text-[13px] leading-snug">
                  <span className={`mr-2 font-mono text-[10.5px] font-medium ${LEVEL[a.level].text}`}>{LEVEL[a.level].label}</span>
                  {a.text}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="flex items-baseline justify-between font-mono text-[10.5px] text-muted">
            <span>AIRCRAFT</span>
            <span className="text-ink">{String(DRONES.length).padStart(2, "0")}</span>
          </h2>
          <ul className="mt-3 border-t border-hair">
            {DRONES.map((d) => {
              const l = live.find((x) => x.id === d.id);
              return (
                <li key={d.id} className="border-b border-hair">
                  <button type="button" onClick={() => focus(d.id)} className={`group w-full py-3.5 text-left ${selected === d.id ? "bg-paper" : ""}`}>
                    <p className="flex items-baseline justify-between gap-2 px-1">
                      <span className="flex items-center gap-2 font-mono text-[13px] font-medium">
                        <span className={`h-2 w-2 ${flagged.has(d.id) ? "bg-nofly" : "bg-go"}`} />
                        {d.id}
                      </span>
                      <span className="text-[12px] text-muted group-hover:text-signal">{d.mission}</span>
                    </p>
                    <p className="mt-0.5 px-1 pl-5 text-[12.5px] text-muted">{d.operator}</p>
                    {l && (
                      <dl className="tabular mt-2.5 grid grid-cols-3 px-1 pl-5 font-mono text-[11px]">
                        <div>
                          <dt className="text-muted">ALT</dt>
                          <dd>{l.altitudeFt} FT</dd>
                        </div>
                        <div>
                          <dt className="text-muted">GS</dt>
                          <dd>{d.kmh} KM/H</dd>
                        </div>
                        <div>
                          <dt className="text-muted">BATT</dt>
                          <dd className={l.battery < 25 ? "text-permit" : ""}>{Math.round(l.battery)}%</dd>
                        </div>
                      </dl>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <p className="mt-10 border-l-2 border-signal pl-3 text-[12px] leading-relaxed text-muted">
          Prototype. Aircraft, operators and routes are simulated. In service, positions come from each drone&apos;s telemetry or the pilot&apos;s app, and alerts follow the official airspace data.
        </p>
      </aside>
    </div>
  );
}

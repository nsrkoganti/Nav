"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { MapView } from "@/components/MapView";
import { CheckList, DEFAULT_SETTINGS, SettingsFields, VERDICT, VerdictBadge, type Settings } from "@/components/CheckPanel";
import { sampleNotams, type LngLat } from "@/lib/airspace";
import { addAirspace, ZONE_COLORS } from "@/lib/mapLayers";
import { checkFlight, fetchWeather, type CheckResult, type Weather } from "@/lib/check";

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

export function AirspaceView() {
  const [notams] = useState(() => sampleNotams());
  const [point, setPoint] = useState<LngLat | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [weather, setWeather] = useState<Weather | null | "loading">(null);
  const marker = useRef<Marker | null>(null);
  const lib = useRef<typeof import("maplibre-gl") | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);

  const onReady = (map: MapLibreMap, l: typeof import("maplibre-gl")) => {
    mapRef.current = map;
    lib.current = l;
    addAirspace(map, l, notams);
    map.on("click", (e) => {
      setWeather("loading");
      setPoint([e.lngLat.lng, e.lngLat.lat]);
    });
  };

  // Move the pin and fetch the weather for the new spot.
  useEffect(() => {
    if (!point || !mapRef.current || !lib.current) return;
    if (!marker.current) {
      const el = document.createElement("div");
      el.className = "h-4 w-4 rounded-full bg-sky ring-4 ring-sky/30";
      marker.current = new lib.current.Marker({ element: el });
    }
    marker.current.setLngLat(point).addTo(mapRef.current);
    let active = true;
    fetchWeather(point, new Date()).then((w) => active && setWeather(w));
    return () => {
      active = false;
    };
  }, [point]);

  const now = new Date();
  const result: CheckResult | null =
    point && weather !== "loading"
      ? checkFlight({ at: point, start: now, end: new Date(now.getTime() + 3600_000), ...settings }, notams, weather)
      : null;

  const activeNotams = notams.filter((n) => new Date(n.to) > now);

  return (
    <div className="grid flex-1 grid-rows-[55vh_auto] lg:h-[calc(100vh-3.5rem)] lg:grid-cols-[1fr_420px] lg:grid-rows-1">
      <div className="relative">
        <MapView onReady={onReady} />
        <div className="pointer-events-none absolute bottom-3 left-3 hidden rounded-lg bg-panel/90 px-3 py-2 text-[12px] ring-1 ring-line sm:block">
          <p className="mb-1.5 font-semibold uppercase tracking-wider text-muted">Legend · sample data</p>
          {[
            ["Red zone", ZONE_COLORS.red],
            ["Yellow: ATC permission (0–8 km)", ZONE_COLORS.yellow],
            ["Yellow: up to 200 ft (8–12 km)", "#f5b30180"],
            ["NOTAM area", ZONE_COLORS.notam],
          ].map(([label, color]) => (
            <p key={label} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
              {label}
            </p>
          ))}
          <p className="mt-1 text-muted">Everywhere else: green up to 400 ft</p>
        </div>
      </div>

      <aside className="overflow-y-auto border-line bg-night p-5 lg:border-l">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky">Pre-flight check</p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight">Can I fly here?</h1>
        {/* Phones: the legend sits here instead of over the small map */}
        <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted sm:hidden">
          {[
            ["Red", ZONE_COLORS.red],
            ["Yellow", ZONE_COLORS.yellow],
            ["NOTAM", ZONE_COLORS.notam],
          ].map(([label, color]) => (
            <span key={label} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
              {label}
            </span>
          ))}
          <span>· sample data</span>
        </p>

        {!point ? (
          <p className="mt-2 text-sm text-muted">Click anywhere on the map of Andhra Pradesh. Nav checks zones, NOTAMs, your paperwork and the live weather for the next hour.</p>
        ) : (
          <div className="mt-4 space-y-4">
            <div className={`rounded-xl p-4 ring-1 ${result ? VERDICT[result.verdict].cls : "bg-panel ring-line"}`}>
              <div className="flex items-center justify-between gap-3">
                {result ? <VerdictBadge verdict={result.verdict} /> : <span className="text-sm text-muted">Checking…</span>}
                <span className="tabular font-mono text-xs text-muted">
                  {point[1].toFixed(4)}°N {point[0].toFixed(4)}°E
                </span>
              </div>
              {result && <p className="mt-2 text-sm text-text">{VERDICT[result.verdict].note}</p>}
            </div>
            {result && <CheckList result={result} />}
            <SettingsFields value={settings} onChange={setSettings} />
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/flights?lat=${point[1].toFixed(5)}&lng=${point[0].toFixed(5)}&alt=${settings.altitudeFt}`}
                className="rounded-lg bg-sky px-4 py-2 text-sm font-semibold text-night hover:brightness-110"
              >
                Plan this flight
              </Link>
              {result?.verdict === "permission" && (
                <a href="https://digitalsky.dgca.gov.in" target="_blank" rel="noopener noreferrer" className="rounded-lg px-4 py-2 text-sm font-semibold text-permit ring-1 ring-permit/50 hover:bg-permit/10">
                  Apply on DigitalSky ↗
                </a>
              )}
            </div>
          </div>
        )}

        <section className="mt-8">
          <h2 className="flex items-center justify-between text-sm font-semibold">
            Active NOTAMs in AP
            <span className="rounded-full bg-notam/15 px-2 py-0.5 text-[11px] text-notam">{activeNotams.length}</span>
          </h2>
          <ul className="mt-3 space-y-2">
            {activeNotams.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => {
                    mapRef.current?.flyTo({ center: n.at, zoom: 10 });
                    setWeather("loading");
                    setPoint(n.at);
                  }}
                  className="w-full rounded-lg bg-panel p-3 text-left ring-1 ring-line hover:ring-notam/60"
                >
                  <p className="flex items-center justify-between gap-2 text-sm font-medium">
                    {n.title}
                    <span className="font-mono text-[11px] text-notam">{n.id}</span>
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {fmt(n.from)} – {fmt(n.to)} · {n.radiusKm} km · {n.maxFt === null ? "no drones" : `up to ${n.maxFt} ft`}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-8 rounded-lg bg-permit/10 p-3 text-xs leading-relaxed text-permit ring-1 ring-permit/30">
          Prototype. Zones and NOTAMs here are sample data shaped like the real rules. Before any flight, check the official DGCA airspace map and AAI NOTAMs; permissions are granted only on DigitalSky. Weather: Open-Meteo.
        </p>
      </aside>
    </div>
  );
}

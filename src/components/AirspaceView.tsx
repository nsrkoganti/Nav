"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { MapView } from "@/components/MapView";
import { CheckList, DEFAULT_SETTINGS, SettingsFields, VerdictBlock, type Settings } from "@/components/CheckPanel";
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
      // A crosshair in signal orange
      el.className = "relative h-7 w-7 border-[1.5px] border-signal";
      el.innerHTML = '<span class="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 bg-signal"></span>';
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

  const coords = point ? `${point[1].toFixed(4)}°N ${point[0].toFixed(4)}°E` : "";

  return (
    <div className="grid flex-1 grid-rows-[55vh_auto] lg:h-[calc(100vh-3.5rem)] lg:grid-cols-[1fr_440px] lg:grid-rows-1">
      <div className="relative">
        <MapView onReady={onReady} />
        <div className="pointer-events-none absolute bottom-3 left-3 hidden border border-hair bg-paper/95 px-3 py-2.5 font-mono text-[10.5px] sm:block">
          <p className="mb-2 text-muted">LEGEND · SAMPLE DATA</p>
          {[
            ["Red zone", ZONE_COLORS.red],
            ["Yellow · ATC permission · 0–8 km", ZONE_COLORS.yellow],
            ["Yellow · up to 200 ft · 8–12 km", "#b8730066"],
            ["NOTAM area", ZONE_COLORS.notam],
          ].map(([label, color]) => (
            <p key={label} className="flex items-center gap-2 py-0.5">
              <span className="h-2 w-2" style={{ background: color }} />
              {label}
            </p>
          ))}
          <p className="mt-1.5 text-muted">Elsewhere green · up to 400 ft</p>
        </div>
      </div>

      <aside className="overflow-y-auto border-hair bg-bone px-5 py-6 lg:border-l">
        <p className="font-mono text-[10.5px] text-muted">02 / PRE-FLIGHT CHECK</p>
        <h1 className="wide mt-2 text-[1.9rem] font-semibold leading-none">Can I fly here?</h1>
        <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10.5px] sm:hidden">
          {[
            ["RED", ZONE_COLORS.red],
            ["YELLOW", ZONE_COLORS.yellow],
            ["NOTAM", ZONE_COLORS.notam],
          ].map(([label, color]) => (
            <span key={label} className="flex items-center gap-1.5">
              <span className="h-2 w-2" style={{ background: color }} />
              {label}
            </span>
          ))}
          <span className="text-muted">SAMPLE DATA</span>
        </p>

        {!point ? (
          <p className="mt-4 text-[15px] leading-relaxed text-graphite">
            Select a point on the map. Nav checks zones, NOTAMs, paperwork and the weather for the next hour.
          </p>
        ) : (
          <div className="mt-6 space-y-6">
            <VerdictBlock verdict={result?.verdict ?? null} coords={coords} />
            {result && <CheckList result={result} />}
            <SettingsFields value={settings} onChange={setSettings} />
            <div className="flex flex-wrap items-center gap-5">
              <Link
                href={`/flights?lat=${point[1].toFixed(5)}&lng=${point[0].toFixed(5)}&alt=${settings.altitudeFt}`}
                className="inline-flex h-11 items-center gap-3 bg-ink px-5 text-[14px] font-medium text-paper transition-colors hover:bg-signal"
              >
                Plan this flight <span aria-hidden>→</span>
              </Link>
              {result?.verdict === "permission" && (
                <a href="https://digitalsky.dgca.gov.in" target="_blank" rel="noopener noreferrer" className="border-b border-ink pb-0.5 text-[14px] font-medium hover:border-signal hover:text-signal">
                  Apply on DigitalSky ↗
                </a>
              )}
            </div>
          </div>
        )}

        <section className="mt-10">
          <h2 className="flex items-baseline justify-between font-mono text-[10.5px] text-muted">
            <span>ACTIVE NOTAMS · ANDHRA PRADESH</span>
            <span className="text-ink">{String(activeNotams.length).padStart(2, "0")}</span>
          </h2>
          <ul className="mt-3 border-t border-hair">
            {activeNotams.map((n) => (
              <li key={n.id} className="border-b border-hair">
                <button
                  type="button"
                  onClick={() => {
                    mapRef.current?.flyTo({ center: n.at, zoom: 10 });
                    setWeather("loading");
                    setPoint(n.at);
                  }}
                  className="group w-full py-3 text-left"
                >
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="text-[14px] font-medium group-hover:text-signal">{n.title}</span>
                    <span className="font-mono text-[10.5px] text-notam">{n.id}</span>
                  </p>
                  <p className="tabular mt-1 font-mono text-[10.5px] text-muted">
                    {fmt(n.from)} – {fmt(n.to)} · R {n.radiusKm} KM · {n.maxFt === null ? "NO UAS" : `≤ ${n.maxFt} FT`}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-10 border-l-2 border-signal pl-3 text-[12px] leading-relaxed text-muted">
          Prototype. Zones and NOTAMs are sample data shaped like the real rules. Check the official DGCA airspace map and AAI NOTAMs before any flight; permissions are granted only on DigitalSky. Weather: Open-Meteo.
        </p>
      </aside>
    </div>
  );
}

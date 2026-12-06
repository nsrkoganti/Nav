"use client";

import { useEffect, useRef } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { AP_BOUNDS } from "@/lib/airspace";

type MapLib = typeof import("maplibre-gl");

/** A quiet light basemap of Andhra Pradesh; onReady runs once the style has loaded. */
export function MapView({
  onReady,
  className = "",
  interactive = true,
}: {
  onReady: (map: MapLibreMap, lib: MapLib) => void;
  className?: string;
  interactive?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  const ready = useRef(onReady);

  useEffect(() => {
    let map: MapLibreMap | undefined;
    let cancelled = false;
    // MapLibre touches window, so it loads in the browser only.
    import("maplibre-gl").then((lib) => {
      if (cancelled || !el.current) return;
      // Bundlers move MapLibre's code, so point it at its worker copied into /public (see postinstall).
      lib.setWorkerUrl("/maplibre-gl-worker.mjs");
      map = new lib.Map({
        container: el.current,
        style: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
        bounds: AP_BOUNDS,
        fitBoundsOptions: { padding: 24 },
        attributionControl: { compact: true },
        interactive,
      });
      if (interactive) map.addControl(new lib.NavigationControl({ showCompass: false }), "top-right");
      map.on("load", () => ready.current(map!, lib));
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [interactive]);

  return <div ref={el} className={`h-full w-full ${className}`} />;
}

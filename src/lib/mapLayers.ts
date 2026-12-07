import type { Map as MapLibreMap } from "maplibre-gl";
import { AIRPORTS, DRONE_CITY, airportsGeoJSON, zonesGeoJSON, type Notam } from "./airspace";

type MapLib = typeof import("maplibre-gl");

export const ZONE_COLORS = { yellow: "#b87300", "yellow-outer": "#b87300", red: "#cc2a1f", notam: "#5a3fd1" } as const;

/** Yellow and red zones, NOTAM areas, and airport and Drone City markers. */
export function addAirspace(map: MapLibreMap, lib: MapLib, notams: Notam[]) {
  map.addSource("zones", { type: "geojson", data: zonesGeoJSON(notams) });
  map.addLayer({
    id: "zones-fill",
    type: "fill",
    source: "zones",
    paint: {
      "fill-color": ["match", ["get", "kind"], "red", ZONE_COLORS.red, "notam", ZONE_COLORS.notam, ZONE_COLORS.yellow],
      "fill-opacity": ["match", ["get", "kind"], "red", 0.16, "notam", 0.14, "yellow", 0.12, 0.05],
    },
  });
  map.addLayer({
    id: "zones-line",
    type: "line",
    source: "zones",
    paint: {
      "line-color": ["match", ["get", "kind"], "red", ZONE_COLORS.red, "notam", ZONE_COLORS.notam, ZONE_COLORS.yellow],
      "line-width": 1,
      "line-dasharray": ["match", ["get", "kind"], "notam", ["literal", [2, 2]], ["literal", [1, 0]]],
      "line-opacity": 0.9,
    },
  });

  // Labels as small HTML markers in mono (no font files or icons needed).
  const label = (code: string, cls: string) => {
    const el = document.createElement("div");
    el.className = `flex items-center gap-1 font-mono text-[10.5px] font-medium ${cls}`;
    el.innerHTML = `<span class="h-1.5 w-1.5 bg-current"></span>${code}`;
    return el;
  };
  // Every airport as a dot; only the large ones get a label, or the national view drowns in them.
  map.addSource("airports", { type: "geojson", data: airportsGeoJSON() });
  map.addLayer({ id: "airports", type: "circle", source: "airports", paint: { "circle-radius": 2.5, "circle-color": "#121212" } });
  for (const a of AIRPORTS.filter((x) => x.size === "large")) {
    new lib.Marker({ element: label(a.code, "bg-paper/95 px-1 py-px text-ink ring-1 ring-hair") })
      .setLngLat(a.at)
      .setPopup(new lib.Popup({ offset: 10 }).setText(`${a.code} · ${a.name}`))
      .addTo(map);
  }
  new lib.Marker({ element: label("DRONE CITY", "bg-ink px-1 py-px text-paper") })
    .setLngLat(DRONE_CITY.at)
    .setPopup(new lib.Popup({ offset: 10 }).setText(DRONE_CITY.name))
    .addTo(map);
}

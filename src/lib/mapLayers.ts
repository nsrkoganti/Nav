import type { Map as MapLibreMap } from "maplibre-gl";
import { AIRPORTS, DRONE_CITY, zonesGeoJSON, type Notam } from "./airspace";

type MapLib = typeof import("maplibre-gl");

export const ZONE_COLORS = { yellow: "#f5b301", "yellow-outer": "#f5b301", red: "#ff5a5f", notam: "#b07cff" } as const;

/** Yellow and red zones, NOTAM areas, and airport and Drone City markers. */
export function addAirspace(map: MapLibreMap, lib: MapLib, notams: Notam[]) {
  map.addSource("zones", { type: "geojson", data: zonesGeoJSON(notams) });
  map.addLayer({
    id: "zones-fill",
    type: "fill",
    source: "zones",
    paint: {
      "fill-color": ["match", ["get", "kind"], "red", ZONE_COLORS.red, "notam", ZONE_COLORS.notam, ZONE_COLORS.yellow],
      "fill-opacity": ["match", ["get", "kind"], "red", 0.28, "notam", 0.24, "yellow", 0.2, 0.08],
    },
  });
  map.addLayer({
    id: "zones-line",
    type: "line",
    source: "zones",
    paint: {
      "line-color": ["match", ["get", "kind"], "red", ZONE_COLORS.red, "notam", ZONE_COLORS.notam, ZONE_COLORS.yellow],
      "line-width": 1.2,
      "line-dasharray": ["match", ["get", "kind"], "notam", ["literal", [2, 2]], ["literal", [1, 0]]],
      "line-opacity": 0.8,
    },
  });

  // Labels as small HTML markers (no font files needed).
  const label = (text: string, cls: string) => {
    const el = document.createElement("div");
    el.className = cls;
    el.textContent = text;
    return el;
  };
  for (const a of AIRPORTS) {
    new lib.Marker({ element: label(`✈ ${a.code}`, "rounded bg-panel/90 px-1.5 py-0.5 text-[11px] font-semibold text-text ring-1 ring-line") })
      .setLngLat(a.at)
      .setPopup(new lib.Popup({ offset: 12 }).setText(`${a.name} airport`))
      .addTo(map);
  }
  new lib.Marker({ element: label("◆ Drone City", "rounded bg-sky/15 px-1.5 py-0.5 text-[11px] font-semibold text-sky ring-1 ring-sky/40") })
    .setLngLat(DRONE_CITY.at)
    .setPopup(new lib.Popup({ offset: 12 }).setText(DRONE_CITY.name))
    .addTo(map);
}

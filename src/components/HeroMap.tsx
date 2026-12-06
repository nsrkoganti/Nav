"use client";

import { MapView } from "@/components/MapView";
import { sampleNotams } from "@/lib/airspace";
import { addAirspace } from "@/lib/mapLayers";

/** The overview's map plate: the real airspace layers, not a mock-up. */
export function HeroMap() {
  return <MapView interactive={false} onReady={(map, lib) => addAirspace(map, lib, sampleNotams())} />;
}

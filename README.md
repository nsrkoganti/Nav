# Nav

Low-altitude operations for India, launching in Andhra Pradesh: a prototype of a pre-flight check, flight log and
fleet view for drone operators, built on top of the official Indian systems. Longer term, the same
airspace layer serves advanced air mobility: eVTOL air taxis carrying passengers.

## Roadmap

Full module plan (an airline-style operations suite like ARMS, for low altitude): [docs/PLATFORM.md](docs/PLATFORM.md).


1. **M0–M6 Pre-flight and compliance:** airspace, NOTAMs, the check, planning and the log.
2. **M6–M12 Fleet and separation:** shared flight intent, conflict and geofence alerts, a corridor with APDC.
3. **M12–M24 Traffic service provider:** licensed provider, connected to AAI and DigitalSky.
4. **M24+ Passenger air mobility:** vertiports, fixed air-taxi corridors, passenger flight planning, separation from drone traffic.

> **Prototype.** Airspace zones, NOTAMs and the fleet are **sample data** shaped like the real rules.
> Before any flight, check the official DGCA airspace map and AAI NOTAMs. Permissions are granted
> only on DigitalSky. Nav warns, guides and keeps records; it never grants permission.

## What's in it

| Page | What it does |
|---|---|
| `/` Overview | What Nav is, the official sources it builds on, the roadmap |
| `/airspace` | Map of India with 319 airports and airstrips, their yellow zones, sample red zones and NOTAM areas. Click a spot for a *Can I fly here?* check: zones, NOTAMs, UIN, pilot certificate, insurance, live weather, daylight |
| `/flights` | Plan a flight for a time and place, check it against the forecast for that hour, keep a logbook (stored in the browser), export CSV |
| `/fleet` | Simulated fleet of five drones on AP missions, with conflict, geofence, airport and battery alerts |
| `/registry` | Pilots (RPC, expiry, categories) and aircraft (UIN, insurance, hours, service, battery cycles). Flights pick a pilot and aircraft, and the check uses these records |
| `/techlog` | After each flight: record take-off, landing and battery cycles (added to the aircraft), report defects; a grounding defect fails the check until closed |
| `/documents` | Operations manual, SOPs, DigitalSky permissions, policies with versions and expiry; pilots acknowledge required reading, and the check flags anyone behind |
| `/missions` | Client jobs (survey, spraying, inspection, delivery) checked against the airspace, assigned to a pilot and aircraft that are legal and free at that time; recording the flight in the tech log closes the mission |
| `/ops` | Operations control: 48-hour timeline by aircraft, missions in progress or overdue, an alert queue (no crew, invalid crew, bad forecast, grounded aircraft, lapsing RPCs and documents), and delay or cancel actions |

## Rules modelled (simplified from the Drone Rules 2021, as amended)

- Within 8 km of an airport perimeter: yellow, needs ATC permission.
- 8–12 km: up to 200 ft without permission.
- Elsewhere: green up to 400 ft without permission; above that needs permission.
- Red zones: only with central government permission.
- UIN and remote pilot certificate required except for nano drones flown non-commercially.

The rules live in `src/lib/check.ts`; red zones and NOTAMs in `src/lib/airspace.ts`; airports in `src/lib/airportsIndia.ts` (generated, do not edit by hand).

## Run

```bash
npm install          # also copies MapLibre's worker into /public (postinstall)
npm run dev -- -p 3001
npx tsx scripts/selftest.ts   # checks the pre-flight verdicts on known spots
```

## Data sources

- Weather: [Open-Meteo](https://open-meteo.com) (free, no key).
- Basemap: © OpenStreetMap contributors, © CARTO.
- Airports: [OurAirports](https://ourairports.com/data/) (public domain), every open large, medium and small airport in India, extracted Dec 2026.
- Red zones and NOTAMs: sample data until a data agreement with DGCA (DigitalSky) and AAI exists.

## Next steps

1. Ask AAI's aeronautical information service whether a machine-readable NOTAM feed is available to partners.
2. Ask DGCA and APDC how approved partners connect to DigitalSky.
3. Talk to 15–20 drone operators in AP; run the prototype with 2–3 of them.
4. Propose a pilot corridor with APDC at Drone City, Orvakal.

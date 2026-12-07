# Nav platform: an operations suite for low-altitude aviation

Laminaar's ARMS gives airlines one system on one database for planning, flight operations, crew,
maintenance, safety, training and documents. Each module can run on its own or as part of the full
suite. Nav takes the same approach for the airspace below 1,000 ft: drone operators now, and
passenger eVTOL (air-taxi) operators and vertiports later.

Nav advises and keeps records. Permission to fly is always granted by DigitalSky, DGCA and AAI.

## Who uses it

| User | Needs |
|---|---|
| Drone pilot | Can I fly here, now? Checklist, logbook, certificates |
| Drone operator (survey, agri spraying, delivery, inspection) | Missions, fleet, pilots, maintenance, compliance, clients |
| eVTOL / air-taxi operator | Schedules, passengers, dispatch, crew rostering, airworthiness, safety management |
| Vertiport operator | Landing-pad slots, charging, ground handling, passenger flow |
| Regulator / APDC (AP Drones Corporation) | Corridor oversight, occurrence reports, audit trail |

## Modules (ARMS equivalent → Nav)

### 1. Network and mission planning *(ARMS: Commercial Planning)*
- Drone: mission requests from clients (survey area, spray plot, delivery route), quotes, scheduling.
- eVTOL: vertiport network, route and corridor design, timetable, demand by route, seat capacity.

### 2. Flight planning and dispatch *(ARMS: Flight Planning & Dispatch, Load & Trim)*
- Pre-flight airspace check: zones, NOTAMs, airports, daylight, weather *(built)*.
- Getting DigitalSky permission: assemble the application and track its status.
- Energy plan in place of a fuel plan: battery needed for the route, plus reserve and an alternate landing site.
- eVTOL weight and balance: passengers, bags, CG envelope, dispatch release signed by the pilot.

### 3. Operations control centre *(ARMS: Flight Operations / OCC)*
- Live map of every aircraft *(fleet view built, simulated)*.
- Conformance alerts: off route, off altitude, approaching a geofence, low battery *(partly built)*.
- Disruption handling: weather hold, diverting to an alternate vertiport, swapping in another aircraft.

### 4. Traffic management (UTM) *(not in ARMS; needed only at low altitude)*
- Operators share planned flight volumes, and conflicting plans are caught before take-off.
- Remote ID / live position feed, separation between drones and eVTOLs, priority for emergency flights.
- Phase 3: become a licensed traffic service provider (UTM provider) connected to AAI.

### 5. Aircraft assignment *(ARMS: Aircraft Routing, Tail Assignment)*
- Pick an aircraft for each mission by payload, range, battery state of charge and maintenance status.

### 6. Pilot and crew management *(ARMS: Crew Records, Pairing, Rostering, Leave)*
- Records: Remote Pilot Certificate (RPC), eVTOL licence and type rating, medicals, expiry alerts.
- Rostering, duty and rest limits, leave, a crew app with roster and notifications.

### 7. Training *(ARMS: Integrated Training Management)*
- Remote Pilot Training Organisation (RPTO) course records, recurrent training, currency (recent flights), simulator hours.

### 8. Airworthiness and maintenance *(ARMS: Maintenance & Engineering, Electronic Technical Log)*
- Aircraft records: UIN (drone registration), type certificate, insurance.
- Component life: motors, propellers, battery cycles and health.
- Tech log entries after each flight, defects, MEL (what can be broken and still fly), work orders, spares.

### 9. Energy analytics *(ARMS: Fuel Consumption Analysis)*
- Planned vs actual energy per flight, battery degradation, charger use at vertiports.

### 10. Safety and quality *(ARMS: SQMS)*
- Occurrence reporting (DGCA reportable events), hazard log, risk assessment, audits, corrective actions.

### 11. Documents *(ARMS: Document Management)*
- Operations manual, permissions, certificates, insurance policies; versioned and acknowledged by pilots.

### 12. Pilot app (tablet) *(ARMS on the TAB: EFB/ETL)*
- Electronic flight bag: checklist, flight plan, airspace check, tech log entry, works offline in the field.

### 13. Passenger services *(ARMS: In-flight Sales; eVTOL only)*
- Booking, check-in, weighing passengers and bags, manifest, boarding at the vertiport.

### 14. Vertiport management *(new)*
- Landing-pad slot booking, charging schedule, ground crew, turnaround times.

### 15. Integrations
DigitalSky and eGCA (permissions, UIN, RPC), AAI NOTAMs, IMD and Open-Meteo weather,
Remote ID / telemetry feeds, payments.

## Build order

| Phase | Modules |
|---|---|
| 1 Pre-flight and compliance (now) | 2 Flight planning (drone), 6 Pilot records, 8 Aircraft records, 11 Documents, 12 Pilot app |
| 2 Fleet and separation | 1 Missions, 3 Operations control centre, 4 Traffic deconfliction, 5 Assignment, 9 Energy, 10 Safety |
| 3 Traffic service provider | 4 Licensed UTM provider, 15 Full integrations, 7 Training |
| 4 Passenger air mobility | 1 eVTOL network, 2 Weight & balance, 6 Rostering, 13 Passengers, 14 Vertiports |

All modules share one database: aircraft, pilots, flights, documents and occurrences are each
stored once and used by every module, which is what makes the ARMS approach work.

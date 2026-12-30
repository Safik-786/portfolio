# Railway mechanical and locomotive finishing

The route coordinates, gauge, platform datum, all seat numbers and coach
clearances, speed/route choices, and bridge audio are unchanged.

- The quick rectangular rail segments are replaced by a continuous swept
  steel foot/web/polished crown, using one rail-set mesh (two draws per
  tile). Tile seam samples share exact route positions and normals, including
  the map-derived alternate and Nandankanan extension. The running crown is
  at the existing 0.4625 m game datum.
- Tapered solid concrete sleepers have the same 12-triangle geometry budget
  as their old rectangular proxies, with a separate 20-triangle steel
  fastening assembly shown only on nearby streamed tiles. Bridge expansion
  lines sit below the rail crowns, preserving uninterrupted rail and deck
  surfaces. Catenary uses aligned contact/messenger wire, dropper links,
  insulators and concrete bases. Pantograph contacts retain their original
  height. The visible non-active branch uses the same profile and avoids
  coincident rails, plus point-machine housing/stretcher bars. Train route
  selection continues to use the established safe common-throat interlock.
- Static station yards render the same rail profile while moving ride
  scenes use their continuous streamed rails instead of a duplicate yard
  rendering (Nandankanan retains its separate terminal track section).
- The Blue Sleeper locomotive has an original chamfered/lofted front fascia,
  finite clear cab aperture, tinted glazing, roof joins, layered white and
  red marker lamps, matching blue/ivory livery, polished frames, wiper,
  ventilation slats, buffers, mechanical bogies, rail-contact wheels,
  brake pipes and articulated couplers. The wider physical coach aisle,
  furniture and numbered berths are retained. Consistent coach identifiers
  (S1–S4/C1–C5) appear beside both coach doors.
- The existing passenger door controls remain setDoors(amount, side).
  New exact-door APIs are setPassengerDoor(amount, side, trainLocalZ) and
  passengerDoorAmount(side, trainLocalZ), with two leaves moving together
  at the chosen doorway only. The private locomotive now has independent
  setCabDoors(amount, side) and two actual sliding driver access doors,
  with a retractable level tread. Engine local Z is PRIVATE_CAB_DOOR_Z=7.9
  in car PRIVATE_CAB_CAR=4 (global train-local Z 51.9). A parked
  +PI/2 yaw locomotive has its platform approach at yard X 51.9 with the
  cabin door on train-local side -1. Ticket/proximity and walk-on validation
  belong to the boarding controller and are separately tested by that task.

Run node scripts/rail-detail-preview.mjs /tmp/rail-detail-preview.glb to export
an isolated actual locomotive/coach and track visual for inspection. Source
geometry is original game-specific railway styling, not a certified OEM or
surveyed railway CAD design.

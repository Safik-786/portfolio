# Player-following city and regional maps

- The persistent city minimap now follows the real world position in a fixed 640 × 480 metre viewport, with a centered directional marker, short CSS-only camera easing, and reduced-motion support. Near the gateway, a distinct NH316 marker identifies the actual drive-through gate. An edge indicator points toward the selected destination when it is off-screen.
- The expanded city map retains an all-city overview and adds a Follow / Overview toggle. Search and the shortcut include Bhubaneswar, the NH316 gateway and all implemented regional stops. Selecting a regional place plots the first leg to the physical Puri gateway. That destination carries into the regional map without having to search again.
- City routing uses a min-heap for the existing shortest drivable grid path and trims its previous path as the driver progresses; it replans after deviation rather than running A* at every small movement.
- Regional navigation chooses the shortest remaining route among the implemented directed roads and district connections. It draws the actual path segments and remaining distance immediately on selection, highlights the proper turnoff, handles an alternate Rasulgarh approach and does not invent a U-turn when a turnoff has been passed. Existing district stops and driving controls remain available. Regional maps follow the live car position and show the selected destination/arrival.
- Full route test, regional alternative-route test, map UI server-rendered markup checks, and production build are included. On-device appearance/gesture performance still requires a phone check.

Final combined release: 84 regression scripts passed. HUD and navigation tests were repeated after static-map line caching; production build passed.

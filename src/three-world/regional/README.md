# Explore Odisha — regional foundation
Phase 1 introduces a geographically aligned road and a bounded renderer. No public Puri entrance or unbuilt landmark is advertised yet.

- The corridor is a **61.524 km** continuous directed alignment from the southern Puri highway gateway to the Rasulgarh highway approach, not the exact door-to-door city-centre distance.
- 1,109 points are extracted from [OpenStreetMap relation 3281634](https://www.openstreetmap.org/relation/3281634); the import script retains only coordinates and OSM way IDs, not contributor details. The data file is licensed [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), separate from original authored game code. Display **© OpenStreetMap contributors** and link [copyright](https://www.openstreetmap.org/copyright) in all map/road previews and eventual production views. No Google Maps geometry, data or imagery is copied.
- The northbound carriageway source is offset toward a nominal game median. Its four lanes, shoulders, paint and flat field landscape are authored approximations; survey-accurate paired lanes, crossroads, bridges, terrain elevations, local roads and railway alignment remain future work.
- 121 chainage chunks of up to 512 m, a 7-chunk active window, material-batched road meshes and a floating origin keep regional coordinates and allocations bounded.
- Vehicle preview: run Vite and open `/scripts/regional-highway-preview.html`. W/S moves forward/brakes/reverses, A/D adjusts the northbound lanes, slider jumps along the corridor. It is an isolated development harness, **not** a connection from the existing /3d scene yet.
- `node scripts/test-regional-highway.mjs` validates distance, geometry normals, lane widths, tile boundaries, full-route streaming traversal, origin bounds and cleanup.

## Planned landmark sequence
1. Regional highway boundary gateways, bridges, rural access roads and a proper Puri city connection.
2. Sakhigopal Temple public precinct; Nirmala highway gate and Dasia Bauri Pitha at Baligaon (separate village access); Pipili Chandua Market.
3. Puri–Bhubaneswar regional railway with express and local service; game airport and helicopter connections. No real-world flight service is implied.
4. Bhubaneswar southern gateway: Dhauli, Lingaraj and Bindu Sagar, Ravi Talkies, Odisha State Museum/Kalpana, Bhubaneswar railway station, Rasulgarh.
5. Nexus Esplanade (Esplanade One) mall interior and a **fictional** metro station through its middle floor, lift and station-entry controls. Reuse existing station/coach systems. Connect all named metropolitan destinations by a fictional metro network, not claims about existing real service.
6. Khandagiri/Udayagiri, Baramunda ISBT, Infocity, Nandankanan and secondary landmarks (Mukteswar, Rajarani, Ekamra Haat, Ram Mandir, Kalinga Stadium). Add higher-detail buildings and traversal one at a time, after location and reference checks.

Sources: [Odisha Works Department NH listings](https://works.odisha.gov.in/en/about-us/about-department/NH/NH-in-odisha), [Odisha Tourism Pipili](https://odishatourism.gov.in/en/places/pipili), [Bhakta Dasia Pitha](https://bhaktadasia.org/contact.html), [Odisha Hindu Religious Endowment Commission Lingaraj](https://hinduendowments.odisha.gov.in/temples/lingraj-temple/).

# Geographic Puri and compact Odisha — road foundation

The new isolated `/3d/geography` preview protects the existing stable `/3d` world while testing the replacement road layout.

## Verified geography

* [Google Maps: Golden Beach to Jagannath Temple](https://www.google.com/maps/dir/Puri+Golden+Beach,+Puri,+Odisha/Shree+Jagannatha+Temple,+Puri,+Odisha/): the temple is northwest/inland of the Golden Beach reference. Google displayed approximately 2.3 km by two-wheeler and 2.7 km by car on the check date. A route recommendation can change with closures and traffic; game geometry is sourced independently from OpenStreetMap, not copied from Google Maps.
* [Odisha Works Department — Puri roads](https://works.odisha.gov.in/en/design-planning-and-investigation-roads-wing/khordha-circle/puri-r-b-division) lists the Baliguali–Malatipatpur bypass connection and links to the marine drive.
* [NHAI completed works](https://nhai.gov.in/nhai/sites/default/files/mix_file/Completed_PCC_MIS_01-06-2024.pdf) lists the four-lane Bhubaneswar–Puri section and Puri bypass work.
* [Odisha Coastal Zone Management Authority, meeting 33](https://www.sczmaodisha.org/pdf/AGENDA-33rd%20OCZMA%20Meeting.pdf#page=12) identifies the Mangala river mouth at Puri. OSM labels the river Dhaudia. Both the river centreline and coastal outline are imported; water width/terrain are authored approximations.
* [Puri district parking notice](https://puri.odisha.gov.in/sites/default/files/2025-06/Designated%20vehicle%20parking%20place.pdf), including permanent Digabareni and Yatrika public parking. Two mapped public parking polygons near western beach and Shree Setu are included with short preview entrance links; the polygons are not claimed to be those named facilities without verification.
* [Puri Jagannath Ballav parking tender](https://puri.odisha.gov.in/sites/default/files/2023-07/Tender%20Document_1.pdf) confirms the temple-side parking near Grand Road.
* Temple enclosure is anchored to OSM way 90630369. The existing detailed game temple is moved to that mapped precinct centre in this preview, with an east-facing entrance. The fictional Saffix Tower is a proposed massing near Swargadwar on the landward side, not a claim of real-world land ownership or the final tower relocation.

## Road and transport foundation

Imported OSM public road graph: 282 ways / 5,017 road nodes. Source bbox: `85.78,19.78,85.89,19.86`; source: https://api.openstreetmap.org/api/0.6/map?bbox=85.78,19.78,85.89,19.86. Data ODbL 1.0, © OpenStreetMap contributors. Only road topology, selected public geography, and routing tags are stored; no contributor or private contact metadata.

Real-way graph respects one-way roads and public access tags. It offers separate west Ring Road, east Chakra Tirtha/Marine Drive/NH316, and town VIP/Grand Road approaches. The eastern route reaches the northbound highway via mapped public streets; no missing direct highway segment is fabricated. Actual live closures, elevation, signal data, lane counts and turn restrictions are not surveyed in this preview.

The Puri local geometry remains at metre scale. Empty rural intervals between key regional landmarks are shortened, with consistent map coordinates for highway, branch roads and railway. The preview route from the beach through town to the Bhubaneswar gateway is about 32.5 virtual km versus the previous long geographic corridor; remaining urban streets are retained. Travel speed multiplier is explicitly a preview aid, not production speed or physical distance. Existing city, regional, villa, metro, rail and air systems are untouched on `/3d`.

The preview has batched asphalt, markings and shoulders, mapped coastline/river/parking, the existing temple, a proposed tower marker, and 777 nearby public building footprints rendered as low-cost massing in two batches, and 24 batched ambient traffic cars following directed closed routes. Select destinations and drive/brake along the route (guided steering). AI traffic is visual/ambient only at this stage; there is no junction collision/traffic-light simulator yet. Detailed building facades and interiors, free steering, full tower relocation, and integration of transport/passenger/land registration into the geographic world require further stages. Do not present this preview as a production-ready navigational replica, legal land registry, or live traffic map.

Tests: `node scripts/test-real-puri-geography.mjs` checks OSM topology and both NH316 approaches, projection, temple/beach relationship, mapped parking, river, traffic loops/3D instancing, bounded triangles, route sampling, scene cleanup.

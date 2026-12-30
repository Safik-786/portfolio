# Railway distance and private driving decisions

The Puri–Bhubaneswar rail world is intentionally compressed to approximately
16.16 game km so that it remains playable. The HUD displays **62.611 km real
route equivalent**, not the geometric game distance. The mapping uses the
official Puri (0 km), Sakhi Gopal (16.17 km), and Bhubaneswar (62.611 km) chainages
in the repository's `puri-bhubaneswar-rail.json` source dataset. Fictional
Pipili/Dhauli game platforms are linearly interpolated between those anchors.
The countdown, passenger progress, and station-decision trigger all use that
same mapping in either driving direction. Physical speed, track geometry,
manual power, and accelerated gameplay time are unchanged.

Nandankanan Park Access is a fictional game terminal, not a real railway
station. Its separate Bhubaneswar–Nandankanan leg displays game kilometres,
and intermediate geographic reference locations are not passenger stops. 
Station map markers distinguish them from the actual usable game platforms.

A private train Stop/Skip decision appears on the approach to an optional
passenger station once its displayed route-equivalent distance is 2 km or less.
The train supervises approach speed early enough to allow a smooth stop; a
selected Stop physically brakes to the platform and holds there until the
player releases and reapplies power. Skip continues uninterrupted. An
unanswered prompt expires shortly before the platform, allowing manual travel
to continue. Decisions are not repeated in the same leg. Puri, Bhubaneswar and
the fictional Nandankanan terminals remain mandatory safe stops.

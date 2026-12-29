# Recorded intercity railway sound effects

Four *real railway field recordings* are re-used as game sound effects.
These are not a claim of a recording of the exact fictional Odisha coach
or locomotive. No commercial music, extracted soundtrack or synthesized
horn is in these files.

| Game asset | Field recording | Author | Licence | Source excerpt |
|---|---|---|---|---|
| `wheel(s).ogg/.mp3` (file name `wheels`) | [Стук колёс поезда.ogg (Train wheels recorded inside a wagon)](https://commons.wikimedia.org/wiki/File:%D0%A1%D1%82%D1%83%D0%BA_%D0%BA%D0%BE%D0%BB%D1%91%D1%81_%D0%BF%D0%BE%D0%B5%D0%B7%D0%B4%D0%B0.ogg) | Ural-66 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 45–63 s |
| `electric.ogg/.mp3` | [OER 4000 sound.ogg](https://commons.wikimedia.org/wiki/File:OER_4000_sound.ogg), real Odakyu Electric Railway EMU 4000, Hadano–Shibusawa, Japan | Cassiopeia sweet | [Public-domain dedication](https://commons.wikimedia.org/wiki/File:OER_4000_sound.ogg#Licensing) | 83–99.6 s |
| `rolling.ogg/.mp3` | [Train horn and passing](https://freesound.org/people/sama66/sounds/539922/), Kota, Rajasthan, Indian railway | sama66 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 10.5–22 s of the site's publicly playable preview, filtered to the low-frequency rolling bed |
| `horn.ogg/.mp3` | [Train Horn](https://freesound.org/people/sama66/sounds/539919/), Kota, Rajasthan, Indian railway | sama66 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 2.38–6.20 s of the site's public preview, isolating the actual blast |

Changes: trimmed the identified sound intervals, mono downmix and
resampling to 32 kHz, DC removal, high-/low-pass filtering, level and peak
normalization. Loop assets include a crossfaded overlap; one-shot horn
has a short fade-in and fade-out. Every asset is distributed as a compact
Vorbis file plus MP3 compatibility fallback. The games may adjust the
loop rate/filter/gain based on train movement. The horn remains at the
recorded pitch. Original recorded sounds were selected using source
description, waveform energy and spectrogram inspection; actual audible
pronunciation/music review is not claimed.

Reproduce using `scripts/render-intercity-train-sfx.py` with NumPy/FFmpeg and
these publicly available original source URLs (no access bypass or login
required for those previews). Suggested local input names:

- electric.ogg — https://upload.wikimedia.org/wikipedia/commons/e/e7/OER_4000_sound.ogg
- wheel.ogg — https://upload.wikimedia.org/wikipedia/commons/3/36/%D0%A1%D1%82%D1%83%D0%BA_%D0%BA%D0%BE%D0%BB%D1%91%D1%81_%D0%BF%D0%BE%D0%B5%D0%B7%D0%B4%D0%B0.ogg
- passing-india.mp3 — https://cdn.freesound.org/previews/539/539922_8192401-hq.mp3
- horn-indian.mp3 — https://cdn.freesound.org/previews/539/539919_8192401-hq.mp3

`timing.json` records edited clip lengths, exact source interval, processing
parameters, measured RMS/peak and SHA-256 source file checksums. All sounds
are non-exclusive public-domain/CC0 recordings and may be redistributed
under those terms. Source file and author credit links are retained as
good practice.

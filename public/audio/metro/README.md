# Metro arrival announcements

Original station-announcement scripts (not sampled music or recordings of a
real metro system). Each MP3 is rendered from the three female read-speech
voices of **Indic Tiny TTS**, in the order Odia (or-IN), Indian English
(en-IN), Hindi (hi-IN), with short silences between languages. The three voice
renders are level-normalized, trimmed and concatenated then encoded to MP3.
The files are bundled with the site, including on browsers where the device
doesn't offer an Odia speech synthesis voice.

The voices are synthetic and do not represent the source speakers. Model and
training voice credits:

- Sulabh Katiyar, [Indic Tiny TTS: Odia](https://huggingface.co/sulabhkatiyar/indic-tiny-tts-odia/tree/e1791a9da17c5f9c53128823b1b3d2b4046525bf), CC BY 4.0, female voice.
- Sulabh Katiyar, [Indic Tiny TTS: Indian English](https://huggingface.co/sulabhkatiyar/indic-tiny-tts-english/tree/c2b1dd7607a2198483a7373a4d861e6663cc1c7c), CC BY 4.0, female voice.
- Sulabh Katiyar, [Indic Tiny TTS: Hindi](https://huggingface.co/sulabhkatiyar/indic-tiny-tts-hindi/tree/0ec944736087f6815201c3efc6403e58b24ae091), CC BY 4.0, female voice.
- [AI4Bharat Rasa](https://huggingface.co/datasets/ai4bharat/Rasa) Odia and Hindi voice corpus (CC BY 4.0).
- LIMMITS 2024 challenge corpus, SYSPIN project, © Indian Institute of Science, Bangalore, SPIRE Lab, [dataset mirror](https://huggingface.co/datasets/iAkashPaul/limmits-2024) revision 9ee2415a, English voice (CC BY 4.0 via [SYSPIN terms](https://ee.iisc.ac.in/limmitsdataset/SYSPIN-Dataset-Terms.pdf)).
- Vocos vocoder (MIT); Matcha-TTS model design (MIT).
- Creative Commons Attribution 4.0 licence: https://creativecommons.org/licenses/by/4.0/.

Original scripts: announcements.json. Measured synthesis/segment durations:
timing.json. Reproduction script: scripts/render-metro-announcements.py.
For reproduction download the three pinned model revisions' config.json,
onnx/ directory, and the model author's indic_tiny_tts Python source/text
frontend into odia/, english/, hindi/ under a model-root directory. Install
numpy, onnxruntime and FFmpeg, then run the script with --model-root. No
training data, executable model files, or third-party runtime are shipped in
this web app.

The simulated Nexus Esplanade One and Rasulgarh Chowk stations use the same
pinned voices, language sequence and level normalization. To reproduce only
these two new files and preserve all existing clips, supply
`--station esplanade --station rasulgarh` to the render script.
The station names refer to the game's fictional metro branch, not an
existing real metro service.

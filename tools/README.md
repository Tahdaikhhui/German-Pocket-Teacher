# Academy maintenance

[Personal study plan and offline audio review](ADAPTIVE-PLAN.md)

[Listening Coach research, release checks and open audio reviews](LISTENING-COACH.md)

[Academy Edition release evidence and open work](ACADEMY-QUALITY.md)

The root of the gh-pages branch is the published build. There is no runtime package installation. Run a static server from the parent of a checkout named German-Pocket-Teacher, using port 8321. Use the same case for the directory and URL.

For local checks, install Playwright and axe-core in the parent directory and install the Playwright browsers. Run the scripts from outside the checkout so the generated reports and failed-test screenshots remain local. CHROME_PATH optionally selects a local Chromium executable.

- The browser-check.cjs suite uses a fresh browser context, memory-only microphone simulation in Chromium, and no learner profile. Set ENGINE to chromium, firefox or webkit.
- The welcome-check.cjs suite checks local day periods, time changes, autoplay denial, keyboard replay and returning visits. Run it directly in Chromium to also exercise permitted autoplay. It accepts SITE_ROOT for a live or exported site.
- The routes-check.cjs suite covers static files and selected parameterised learning routes at seven viewport widths.
- The accessibility-check.cjs suite checks both themes with axe-core. Manual keyboard and assistive technology testing still matters.
- The media-check.cjs suite decodes the local MP3 collection, checks cue bounds and sample peaks, runs each exam preflight, compares answer keys and tests score and timer boundaries. It does not assess pronunciation or translation quality.

Run build-mock-audio-coverage.py after changing recordings or exam scripts. The additional index in js/journey-clips.js is paired with the generated German and English MP3 files. Retain the files and index together. The study audio notice lists the speech models. Each recording is requested on demand.

For a site mounted at the root of a Netlify or Cloudflare Pages domain, run python3 tools/export-static.py ../academy-root and serve the resulting directory. Use a new output directory. Existing browser progress is scoped to the original origin. Use the JSON backup and restore controls when changing hosts.

## Lesson audio

Run sound-check.cjs to verify both single and composed German cues, activity coverage, replay of listening clues, saved word practice, interruption, seeking and resume. Run output-check.cjs on each engine to test offline waveform rendering and output failure handling. Inspect its playback result separately. A successful offline render does not show that a speaker worked.

The sound-core, sound-dialogue, sound-gym, sound-domain and sound-pattern modules contain exact-text lookups for the corresponding s-*.mp3 files. Publish lookup and audio changes together. The domain player uses a 420 ms pause for paired sentences and a shorter pause for quotations. The previous clause format is still supported for saved material. Existing native examples and the other published voice indexes remain in use.

The player trims excess silence and balances active speech before playback. Its time stretch uses waveform similarity overlap-add at 0.8 speed when no dedicated slow clip exists. The media check measures active-frame signal level, verifies a known frequency after stretching, and validates clip and answer boundaries. Review pronunciation, phrasing, joined clauses and translation separately with a German speaker.

For a manual release check, start with an unused browser profile. Test an umlaut, 42, an English translation, a joined domain sentence, a listening clue and a line in each of the five levels. Check a failed file, a blocked audio device and a working device. Confirm the sample greeting plays before the timed exam. Refresh after selecting an answer. The clock must continue from the original deadline. No real learner data is needed.

Run render-study-start.cjs against a local build in a clean checkout after changing public lesson titles or page layouts. It refreshes the opening view for all guided lessons and five skill libraries without including learner-specific answers, bookmarks or progress.


Run `node German-Pocket-Teacher/tools/rounds-and-papers-check.cjs` from the parent directory using the same server. This suite checks full Gym rounds at each level, answer counts, skips, the course inventory and printable exam scripts. Chromium checks every paper. Firefox and WebKit repeat the five previously divergent papers with `ENGINE=firefox` or `ENGINE=webkit`.

Use `node German-Pocket-Teacher/tools/advanced-check.cjs` with the same engine settings to test all eight B1 and B2 listening sets. This check simulates a stalled audio clock, verifies the untimed transcript, and confirms that the working attempt keeps its deadline and answer after reload. The Linux workflow provides a virtual PulseAudio output for playback. Device speakers, microphone quality and pronunciation still need a human check.

Run `node German-Pocket-Teacher/tools/dictation-backup-check.cjs` for a download and restore with synthetic dictation records in an isolated profile. It compares all restored rows with the exported values and checks how the importer handles newer local notes and malformed records.

The `mock-recovery-check.cjs` test simulates a temporary server error on first load and a longer outage during a timed exam. It verifies that the initial read retries only once and that resuming keeps the original deadline and selected answer.


Start with the [Academy Edition resumption record](ACADEMY-PLAN.md), the [future access design](ACADEMY-ACCESS.md) and the [curriculum](CURRICULUM-MAP.md). Run `python3 tools/academy-audit.py` to validate course coverage, sentence and voice mappings, stable question keys and the sitemap. The Academy browser suite also checks level choice, exam routing, the five final projects, saved work, word order, 200% text, quoted reading feedback and corrections. The optional `--origin https://your-domain.example` flag for the root exporter sets canonical and sitemap URLs.

See the [previous production review](RELEASE-REVIEW.md) and the [curriculum map](CURRICULUM-MAP.md). Run `node German-Pocket-Teacher/tools/scenarios-check.cjs` from the parent directory for both situations in all ten units. Use a disposable profile. The script creates synthetic learner records and tests an interrupted request locally.

After changing `js/journey-clips.js` or `js/sound-core.js`, rebuild the packed lookup with `python3 tools/pack-speech.py` from the checkout. Ship `js/scene-clips.js`, the matching scene audio and `data/scenarios.json` together. Bump the associated cache versions when changing clips.


## Homepage welcome

Use the learner’s device clock. Morning starts at 05:00, daytime at 11:00, afternoon at 14:00, evening at 18:00 and night at 22:00. An open homepage checks each minute and when the tab returns. No location or timezone service is needed.

The greeting uses the same period for its text, inline illustration, colors and audio. The five scenes in `js/welcome-sky.js` show a sunrise, midday sun, afternoon kite, sunset and starry night. Switching periods on an open page needs no further image download. The header sun and moon control the light and dark themes independently.

The homepage attempts the spoken German welcome once per browser profile. It records the attempt with `pocket2:welcome-seen`, separate from learning progress and backups. If storage or autoplay is denied, learners can still play the current greeting. A hidden tab waits until visible. The five `assets/study-audio/welcome-*.mp3` files use the German Kerstin voice. Each contains both German lines in `js/welcome.js`. Update the paired audio and text together and change the homepage cache versions when replacing either.

See [Audio and exam continuity](AUDIO-CONTINUITY.md) for the December 16 review workflow, test commands and rollback reference.

## Flashcard and course audio · 17 December 2026

Study audio plays from the selected button. Press the same button to stop a short word or to pause and resume a longer recording. Escape stops playback. Open Study settings while listening for replay, seek and stop. Revealing an answer keeps the prompt playing. Advancing a card stops it.

The original source indexes and recordings are retained. The shared player loads the supplemental index in parallel on study pages. Each row in `js/clear-speech.js` specifies a reel number, the cue start and length in milliseconds and optional separate slow cue start and length. Student recordings and browser progress never enter this process. The 819 entries contain 597 German and 222 English prompts. There are 135 additional slow takes. A single pitch-preserving pass provides slow playback for the other prompts. The density adjustment excludes timed examination passages. Unrecorded example lines are still marked as text where applicable.

### Rebuild and check

Use a staging directory outside the repository. The generation run used Python 3.12, piper-tts 1.9.2, onnxruntime 1.32.0, numpy, soundfile and FFmpeg with libmp3lame. Obtain the two ONNX models and matching JSON configurations from the model paths in [the recording notice](../assets/study-audio/NOTICE.txt). The renderer checks the SHA-256 of each download. In the commands below, `models` contains the four input files and `candidate` is a fresh directory.

```sh
python3 tools/speech-retakes.py tools/retakes-v1.json ../models ../candidate de
python3 tools/speech-retakes.py tools/retakes-v1.json ../models ../candidate en
python3 tools/speech-retakes.py tools/retakes-v1.json ../models ../candidate pack
```

The phonemes in the script are Piper inputs. They include model-specific tokens and phrasing. Treat them as a rendering script. Noise and duration can vary between runs. Listen to the candidates, check the separate slow takes against normal speech and resolve warnings before publishing. Keep the MP3s and index from one pack run together. Bump affected import and asset versions on later replacements. Run `audio-manifest.py` after any change. Its register includes archived and active cues and the separately mapped C2 lessons.

Run `quiet-audio-check.cjs`, `card-loading-check.cjs`, `sound-check.cjs`, `cards-check.cjs` and `browser-check.cjs` as described above. Use all three engines. Test the root export with a custom SITE_ROOT, test the live Pages mount and run `media-check.cjs` for the decoded files and exam preflight. Automated transcription is a way to select samples for listening. Independent pronunciation, accent and naturalness review and physical-device checks remain open.

## Bilingual coverage and corrections · 18 December 2026

The compact card packs and existing speech banks remain in place. Topic review loads
`audio-topics-v1.json.gz` in parallel. Word practice, the library and the gym use
`audio-words-v1.json.gz`. Both are local, exact-text lookups. The player can join
two sentences or a quotation and its introduction, measuring each part separately.
Study pages apply `js/speech-fixes.js` before the previous banks. Exam pages
retain their existing assignments. If a cue is silent or cut short, the study
player drops the cached copy and shows a retry message at the control.

From the checkout, use the same dependencies as the previous rendering workflow
with **de_DE-kerstin-medium** and **en_US-ljspeech-medium**. The English model
differs from the December 17 build. Use a new staging folder for each release.
Run only the relevant groups when revising a pronunciation.

```sh
for group in topics words corrections; do
  if [ "$group" != topics ]; then
    python3 tools/complete-speech.py ../models ../staging "$group" de
  fi
  python3 tools/complete-speech.py ../models ../staging "$group" en
  python3 tools/complete-speech.py ../models ../staging "$group" pack
done
```

Check warnings and listen to the revised cues. The pack step verifies MP3 decoding,
sample counts, peak level, speech and quiet margins on each cue. Keep matching
files from `../staging/distribution` together. Place MP3s under `assets/study-audio`,
the two compressed indexes under `data` and the corrections module under `js`.
Refresh affected cache versions. Keep lossless intermediates and reports off Pages.

With the site mounted on port 8321, run the following in an empty report folder
outside the site. Set T to the absolute path of this tools directory.

```sh
node "$T/build-card-packs.cjs"
python3 "$T/academy-audit.py"
python3 "$T/audio-manifest.py" .
node "$T/card-audio-audit.cjs"
node "$T/audio-routes.cjs"
python3 "$T/check-selected-audio.py" .
python3 "$T/learning-audit.py" .
python3 "$T/review-sheet.py" .
node "$T/media-check.cjs"
node "$T/correction-playback-check.cjs"
for ENGINE in chromium webkit firefox; do
  export ENGINE
  node "$T/inline-playback-check.cjs"
  node "$T/composed-audio-check.cjs"
  node "$T/card-loading-check.cjs"
  node "$T/quiet-audio-check.cjs"
done
```

The selection check matches both speeds to the file hash, language, offsets and
ordered script of each part. Inspect `selected-review.csv` for short activity,
high source word rates and short alternate takes. These are screening measures
before tempo adjustment. A matching script and an intact waveform still require
a listener to assess pronunciation, pace and meaning. Follow the independent
review and exam instructions in [Audio continuity](AUDIO-CONTINUITY.md).

For a release comparison keep the previous browser export under a separate name,
then run `python3 "$T/check-selected-audio.py" . --baseline-routes baseline-routes.json`.
The check rejects changes to the assessment, advanced, speaking model or mock rows.
The expanded course export covers both speeds, all 8,000 gym variants, translated
lesson lines, listening evidence and the four skills exercises.

The pace pass counts spoken words and excludes standalone punctuation, separators
and ellipses. Review phrases with at least four words above 4.2 words per second
and clips with less than 280 ms of detected activity. The interval runs from
first to last speech frame. The thresholds are screening heuristics. Scripts
marked `deliberate` use a longer duration and a slower synthesis target. New
recordings share the same pitch-preserving Slow control. Retain alternate takes
and original assets in the earlier banks for rollback.


The browser media scan runs at 24 kHz, the higher of the two MP3 sample rates
in this release. The native manifest also checks each file at its original rate.
Exam preflight and interactive playback retain the browser's output rate.
The correction check decodes every replacement at 44.1 kHz and verifies the
player's selected filename, timestamps, clean edges, peak and Slow duration.
The development machine can take several minutes to process the whole library.
Run long media jobs separately from time-sensitive UI tests on small machines.

When adding a set of corrections, mark the first new script for each affected
language with `"new_reel": true` to preserve previously packed MP3s. The current
German set includes long /iː/ for E-Mail and compound stress for U-Bahn.
Both deck entry pages start the relevant speech index through the shared
data module while the main pack downloads. The player reuses the promise.
The loading test stalls the larger file and checks that just one speech
request starts. Preloading the two additional gzip files in HTML
can cause a redundant third request on WebKit when the initial request fails.

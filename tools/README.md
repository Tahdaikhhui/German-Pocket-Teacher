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

# Audio and exam continuity · 16 December 2026

This candidate builds on [05041c7](https://github.com/Tahdaikhhui/German-Pocket-Teacher/tree/05041c7119eb6a6b4ea89c61e9af2748ecd77863), the GitHub Pages source verified during handover. Keep that tree as the rollback reference. The separate candidate b117ba0 shares an older ancestor and includes placement, independent tasks and proposed papers. Its [WebKit run](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/49240263495) failed a seek-position assertion. Keep it separate pending a fresh rebase and playback check.

## Runtime

The site is a static collection of HTML entry points. Keep /German-Pocket-Teacher/ on Pages. The shared shell owns navigation, theme and player events. js/app.js selects the teaching module. js/core.js loads data through pages-data.js, which decompresses selected JSON bundles. Lessons have static opening frames and dynamic interaction. js/recall.js, js/notebook-model.js and the learning modules maintain separate evidence of practice. The 40 C1 lessons and eight B-level workshops use seminars.json and their own audio.

Study playback uses js/voice-v182.js and js/study-audio.js. The first can select a credited human word. The second handles speech indexes, exact text keys, special letter and model keys, paired phrases, bounded in-memory caching and playback. The DSP module balances each cut and stretches it where no separate take exists. A matching key alone cannot establish text fidelity. Keep packed and source maps aligned. Browser voices are not required.

The active exams use individual data/exams/*.json files and data/advanced-certification-v16_4.json. Review controls are mounted only after a result. The advanced view retains untimed transcript study before starting. Existing transcript-practice mode remains separate from the timed mock. A timed attempt is a practice tool. The site is public and answer data is client-side.

Progress lives in localStorage for the current origin. Preserve pocket2:, gpt- legacy fields, version 19 mock keys, timestamps and stored answers. The shared attempt store rejects an unreadable or changed snapshot, gives retry feedback on quota failures and leaves local text available to copy. Browser storage has no atomic transaction across tabs. Keep one active tab per attempt. Backups restore absent records and leave current records in place. Neither cloud sync nor a service worker is present. A loaded page can replay prepared tracks offline. A cold reload still needs the site and its assets.

## Reproduce the evidence

Serve a directory containing German-Pocket-Teacher at 127.0.0.1 on port 8321 as described in README.md. Keep test outputs outside the checkout and keep the parent node_modules available. Use isolated browser profiles. This run used Playwright 1.62.1, axe-core 4.10.3, Chromium 158, Firefox 153 and WebKit 26.5 on Linux with virtual output. Install the Playwright browsers or supply CHROME_PATH for a matching local Chromium where supported. For scripts that call launch directly, install Playwright's bundled Chromium. Set ENGINE only for multi-engine checks.

Run from the parent directory. The Python signal analysis uses numpy and soundfile with MP3 support. Run the original browser, media, sound, backup, scenarios, output, route and accessibility suites as well.

```sh
T=German-Pocket-Teacher/tools
python3 "$T/academy-audit.py"
node "$T/media-check.cjs"
node "$T/audio-routes.cjs"
python3 "$T/audio-manifest.py" .
python3 "$T/learning-audit.py" .
python3 "$T/review-sheet.py" .
node "$T/attempt-access-check.cjs"
node "$T/slow-link-check.cjs"
for ENGINE in chromium webkit firefox
do
  export ENGINE
  node "$T/advanced-check.cjs"
  node "$T/continuity-check.cjs"
  node "$T/listening-feedback-check.cjs"
  node "$T/mock-recovery-check.cjs"
  BASELINE_SITE=/absolute/path/to/old/site node "$T/upgrade-check.cjs"
done
ENGINE=chromium node "$T/lesson-playback-check.cjs"
ENGINE=webkit node "$T/lesson-playback-check.cjs"
```

The upgrade check requires a separate clean checkout of 05041c7 as BASELINE_SITE. It switches served content in an isolated test context. The lesson playback test covers touch controls in browser emulation. For the optional Firefox output check, configure a dedicated quiet PulseAudio null sink as the default output and set ACADEMY_TEST_SINK to its name. Run node German-Pocket-Teacher/tools/firefox-sink-check.cjs. It checks the monitor signal for six letter names at both speeds without saving samples.

The existing media suite samples at intervals after browser resampling. The source manifest uses every decoded sample at the native rate. On the baseline these detected 167 and 273 peak warnings respectively. These are different tests. A peak flag is not proof of audible distortion. Investigate the master and the rendered cut before replacing it.

## Listening feedback

After an A1 or A2 submission, the answer review highlights the source words in their full German sentence. It pairs the question with an English listening strategy when both the prompt and a phrase in that sentence match. Unknown combinations fall back to the original excerpt. The reading instructions in structured variants now explain that each passage stands alone. In all 84 variants the weekday for a closure in the notices also occurs as a meeting day in the message. Keep those contexts independent when editing. No question identifiers or keys changed.

The feedback test goes through the timer and offline submission in both Mock 50 papers. It uses isolated, completed test records to check the other 98 review pages. It compares 1,750 highlighted phrases with the 350 scripts and checks stale examples and narrow layouts. The automated comparison verifies the text linkage. A teacher should still assess each explanation.

## Review and replacement

- The manifest ties each text key, language and timing to a SHA-256 asset fingerprint. It covers every indexed cut, welcome, seminar and credited local human example. The route table records normal and slow resolutions and potential human overrides. Blank example mappings are text-only placements. Deduplicate scripts before commissioning new audio.
- Open Listen-and-review.html locally. It loads a public MP3 on request and checks its hash. Use the source script, listen in context on the site, and check articulation, actual vowel length, stress, prosody, matching numbers and proper names, room noise, boundaries and timing. Review notes are private to the tab until JSON export. Retain the export separately. A reviewer decision never changes the site automatically.
- For optional ASR comparison use a locally cached Systran faster-whisper-small model and install faster-whisper, scipy, numpy and soundfile. Run python3 German-Pocket-Teacher/tools/transcription-queue.py . with --all-papers for all A1/A2 tracks. The default prioritizes both Mock 50 papers, all eight advanced listening drills, dictation, guided passages and Listening Studio. Reuse a directory only within an unchanged audio snapshot. Character similarity is a triage aid. Digit formatting, accents and ASR errors can all produce false alarms.
- For an exam-specific comparison run the following commands with a fresh output directory populated by the manifest and routing steps above. Use Python 3.10 or newer. Keep the CSV and review page out of the published site.

```sh
python3 "$T/transcription-queue.py" . --all-papers
python3 "$T/check-listening-evidence.py" .
python3 "$T/check-listening-evidence.py" . --coach
python3 "$T/review-sheet.py" .
python3 "$T/review-sheet.py" . --priority-offline
ENGINE=chromium node "$T/offline-review-check.cjs"
```

- Include both comparison files to review all flagged clues from mock exams and Listening Studio. The portable sheet also keeps the previous listening priorities. It checks each unmatched phrase against the selected route and rejects stale media. Keep the generated pages and exported decisions outside the published site.
- The comparison lowercases text, ignores punctuation and expands digits from 0 through 99 to German words. It checks whether each answer phrase occurs in the machine transcript of the normal take. In this snapshot, 140 phrases in 115 tracks need a closer listen. Choose “Exam phrases to recheck” for a first pass with the script hidden, write what you hear, reveal the words and compare. The filter is optional and appears only after an unmatched phrase has been linked to the exact asset and cue. Review the paired slow take on the site too. A match can conceal a pronunciation issue and a mismatch can originate in speech recognition.
- The original notices name Piper and Supertonic, including F1, F2 and M1 presets, alongside credited human examples. No per-cut proof of exclusively female narration exists. Plan licensed female German and English recordings. Keep model versions, voice rights, attribution and written release evidence privately. Never place consent documents in the published branch.
- For each new pair use the identical meaning and wording at two natural tempos. Obtain an independent language review. Record lossless mono WAV at 24 kHz or above. The input to stage-narration.py is a private JSON array. Each record includes lookup, language (de or en), source_text, voice, narration (female), provenance, license, rights_verified (boolean), reviewer, review_date, linguistic_review (approved), normal, slow (relative WAV paths), normal_sha256 and slow_sha256. Use SHA-256 of the approved masters. Run python3 German-Pocket-Teacher/tools/stage-narration.py requests.json new-staging-folder with ffmpeg installed. The script validates declarations, hashes, signal, edge timing, duration and level balance. It cannot grant rights or certify a language review.
- Staging emits a pair of uniquely named MP3s and takes.json outside the site. Audition both encodes, compare with the originals in an isolated branch, then update the relevant index, deployed MP3s, cache identifiers and notices together. Confirm the selected bank in audio-routes.json. Rebuild speech-map for journey or core edits and the mock coverage index for exam changes. Repeat all checks and review the rendered result before promotion. Keep credited originals and their notices intact.
- To roll back after an eventual promotion, restore the last known good tree in a new reviewed commit while preserving intervening work. Never clear site storage. Check the Pages run, file hashes, a running exam, a writing draft and audio in a fresh and returning profile.

## Editorial follow-up

Use the [Council of Europe CEFR Companion Volume](https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4) for reception, production, interaction, mediation and phonological control. Validate performance with real learners. The five guided levels use short passages, increasingly independent work and final projects. In particular, test sustained argument, implicit stance, speaker changes and paraphrase beyond the short B-level drills. Keep score interpretations provisional. An item whose answer does not appear verbatim can be an appropriate inference. Repeated option sets require review in their own passage context.

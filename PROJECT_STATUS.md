# German Pocket Teacher • development status

## 18 December 2026 • checkpoint recovered

Working branch `engineering/audio-audit-20261218` starts at the published `gh-pages` commit `d34760875604e7aab2d8be2b4af9d2eecaaa82f0`. GitHub Pages reported a successful root build. The live home page returned HTTP 200 and its Git blob matched `be335d279588b13b216c529bd84a771c5a0a0fc0`. The GitHub overview and historical tools live separately on `main` at `6aae527e9caf34e1c0a33b31fba66d1e44bdd72a`.

- Reviewed 106 commits across six heads. Both `engineering/audio-exam-continuity` (8b974dd) and `release/practical-german` (e54f870) are ancestors of the release. No open pull request surfaced.
- Retain `qa/academy-e529d6a9` (63e7e2c) as historical QA evidence. Preserve the separate `release/academy-excellence` candidate (b117ba0) with its placement, tasks and papers. Its WebKit issue is documented in tools/AUDIO-CONTINUITY.md. Recheck it separately against current exams before any integration.
- Last published change kept playback through reveal, moved controls into Settings, adjusted study tempo and supplied 819 replacements with 135 additional slow takes. The compact deck builds matched both checked-in data files with `node tools/build-card-packs.cjs`. This establishes source consistency only. No record of a completed linguistic review was found.
- Next, resolve both speeds for every topic and word card and compare actual selections with decoded cues. Check pace, boundaries, phonemes, omissions and stray UI. Run course, exam, progress, performance and browser regressions on an isolated branch before any Pages update. Preserve all progress keys and existing media.

## 18 December • baseline audit

On `engineering/audio-audit-20261218`, audit commit `d072e4fdc26ec1ee07b2c712b2b76488657c2684` tests the unchanged d347608 player. Run `tools/card-audio-audit.cjs` from outside the site using the server in tools/README.md. The new completeness assertion failed on the baseline as expected. The browser found the following playable placements at both speeds.

| Area | Placements | German | English |
| --- | ---: | ---: | ---: |
| Topic sentences | 18,000 | 18,000 | 179 |
| Topic glossary | 360 | 360 | 197 |
| Word and lesson deck | 3,217 | 3,217 | 2,733 |
| Vocabulary examples | 2,499 | 1,557 | 1,512 |

`tools/audio-routes.cjs` passed all required lookups, including 350 A1/A2 tracks, 100 speaking models and eight advanced sets. Optional missing usage lines matched the new audit. Next, supply the missing unique scripts, use complete English sentence and quote pairs and check the recorded boundaries and tempo of each selected cue. Re-run both routes and full browser and media checks. Production remains unchanged.

## 18 December • pronunciation and inline playback

Candidate `engineering/audio-audit-20261218` at `643c19f7ae3ad97b477066953096c36c191c9779` includes 22 revised German pronunciation scripts and eight English replacements. Examples include the /ʃ/ in Halsschmerzen and Bestandsschutz, the long vowel in Stromverbrauch and the stress in Garderobe. German Kerstin and English LJSpeech rendered offline. The prior 819-entry bank is intact. The replacement layer excludes exam routes. Quoted and paired prompts now pass their individual scripts to the pacing function. Very dense study speech can slow to 82% of source speed. The Settings transport stays opt-in.

- MP3 pack verification passed for all 30 new cues including rate, sample count, headroom and edge margins. No independent listening sign-off is implied.
- `tools/inline-playback-check.cjs` passed in Chromium, WebKit and Firefox at 360 and 1280 pixels, using synthetic HTTP 503 and invalid MP3 responses. The test also verifies retry, reveal during playback, keyboard stop, inline errors and absence of dialogs. The additional deck indexes were unavailable during this first run. Repeat on the complete build.
- Next, finish offline rendering and verification of the missing topic and example cues. Validate each selected recording against the native-rate manifest and run the full site checks before deployment. Pages remains at d347608.

# German Pocket Teacher • development status

## Live release • 19 December 2026 UTC

[German Pocket Teacher](https://tahdaikhhui.github.io/German-Pocket-Teacher/) is served from the root of `gh-pages`. The published commit and `engineering/audio-audit-20261218` checkpoint are [cae076c7fe2d5c8d6081a2ffda5844df2dd30b20](https://github.com/Tahdaikhhui/German-Pocket-Teacher/commit/cae076c7fe2d5c8d6081a2ffda5844df2dd30b20). The default branch `main` holds this release record. The previous production commit was `d34760875604e7aab2d8be2b4af9d2eecaaa82f0`.

[GitHub Pages](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/50433399270) confirmed the matching build at `2026-12-19T02:45:37Z`. All 20 sampled public assets matched the release byte for byte, including five pages, the player, card styling, both audio indexes and a sample from each of the five new recording groups. Live Chromium passed at 390 and 1440 pixels, including reveal during speech, switching speeds, pausing, English playback, Escape, and hidden player controls outside Settings. Samples from all five new recording groups completed at both speeds without a dialog. The isolated browser did not trust the cloud proxy certificate, so the live browser checks allowed that certificate error and restricted requests to this site. The separate HTTPS file comparisons used normal certificate verification. The homepage returned HTTP 200.

The new release supplies 17,984 missing English topic placements. Both sides of all 18,360 topic cards, 3,217 word and lesson cards and 2,499 usage examples now resolve at Normal and Slow. The new takes use locally rendered synthetic speech. The 310 revised scripts address short, rushed or mispronounced prompts. Buttons keep playback and failures inline. Use Study settings for optional transport controls. All 466 exam selections and their 89 source files match the earlier release.

### Next work

1. **Listen to the flagged messages.** Use a fresh checkout of the published commit and a separate report directory. Follow [the audio audit](https://github.com/Tahdaikhhui/German-Pocket-Teacher/blob/cae076c7fe2d5c8d6081a2ffda5844df2dd30b20/tools/README.md#bilingual-coverage-and-corrections--18-december-2026) and [the review commands](https://github.com/Tahdaikhhui/German-Pocket-Teacher/blob/cae076c7fe2d5c8d6081a2ffda5844df2dd30b20/tools/AUDIO-CONTINUITY.md#review-and-replacement). Generate both evidence files, then build the offline priority sheet. The release screen used a local faster-whisper base model at int8 and beam size one. Different models can flag different words.
2. Review the 296 mock clues and seven Listening Studio clues missing from the automated transcripts at both playback speeds. The queue includes 219 flagged messages and eight earlier priorities. Have a German speaker listen blind, reveal the script, record a decision for each take and export the decisions privately. Check accents, stress, pacing and naturalness of the new cues in the full register as well. Independent listening approval is outstanding. Keep learner data, reviewer notes, model weights and generated reports out of the site.
3. Check playback on physical phones and desktops, including headphone and speaker output. Recheck cold loading on slow networks. The performance figures below use browser emulation. Preserve progress keys, exam timing and the shared download and retry behavior.
4. The [academy candidate](https://github.com/Tahdaikhhui/German-Pocket-Teacher/tree/b117ba03eded6836542c319437dabda3b677b569) passed its isolated WebKit check. It had 18 conflicts against the previous release. Review them on a separate integration branch. Compare placement, daily tasks and B1–C1 papers before bringing any of that work into the current release. Fetch all heads first and repeat exams, saved-progress checks and audio comparisons before a new deployment.

## Release history

## 19 December 2026 UTC • release checks passed

Branch `engineering/audio-audit-20261218`, tested application commit `35a3b384119a3058e5d6648dd804f05e9df9aca4`. Deployment target `gh-pages`. The following milestones preserve the work and next steps as recorded at each checkpoint.

- Added 4,014 reusable recordings and revised 310 prompts, including E-Mail and U-Bahn. Both speeds resolved in German and English for 18,360 topic cards, 3,217 word and lesson cards and 2,499 examples. Source selection checks covered 27,732 course and exam entries at both speeds. All 1,685 MP3s decoded. The new download timing produced byte-identical card and course routing reports.
- All 39 test suite and browser combinations passed on their final runs across this release. Chromium, Firefox and WebKit covered inline playback, pop-ups, cue composition, deck failure and retry, and offline review. A Firefox process failed to start in a restricted environment. The clean profile rerun passed. Chromium also covered all 100 A1/A2 papers, 350 tracks, 3,500 keyed answers, 159 lesson and listening pages, timers, backup, interrupted downloads and upgrade, rollback and re-upgrade with saved progress. Exam media and routes stayed unchanged.
- The final build passed 14 light and dark accessibility checks, a scan of 4,591 local references across 190 HTML pages, and mobile and desktop playback in a root export. No broken links. No layout shift measured on either card deck in the nine-route network test.
- Each deck requests its additional audio index while loading the compact pack. A blocked-pack test confirmed one shared request in all three engines. In two local cold loads per version at 200 kB/s and 150 ms latency, mean time to Reveal changed from 3.17 s to 3.89 s for topic cards and 5.27 s to 5.83 s for words compared with d347608. The extra bilingual coverage still costs time on a slow connection. These small samples are indicative. Preserve the compact packs and keep tracking cold loads.
- Next, confirm remote ancestry, fast-forward Pages, verify the matching GitHub build and compare the public pages, scripts, indexes and MP3 samples. Record the result on `main`. Independent listening, physical device checks and integration review of the separate b117ba0 curriculum branch remain open. No paid services used.

## Earlier milestones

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

## 18 December • bilingual decks and course routing

Implementation on `engineering/audio-audit-20261218` at `2ea051aa17ae224d992ca44a0e8b2c4eb4c69bd9`. Rejoined the 314 MP3s uploaded in batches after a large transfer timed out. Git confirmed identical media trees before the merge. Production remains at d347608.

- Added 1,784 English topic scripts, 851 German examples and 1,379 English word and example scripts. The pronunciation set now covers 36 German and eight English scripts. Published audio banks, exam content and learning records are intact.
- Both compact packs matched their sources. Chromium resolved German and English in both modes for all 18,360 topic cards, 3,217 word and lesson cards and 2,499 usage examples. The course export resolved 17,598 rows with zero missing examples. All 466 exam selections matched the published baseline in both modes.
- The manifest decoded all 1,670 MP3s. All 26,076 source entries were bounded and had signal. The script and hash join passed for 19,885 selected source cues. The initial selection screen flagged 173 dense clips and three brief clips for further work. Technical checks alone cannot establish natural pronunciation.
- The exam review rerun passed all 100 papers, 350 listening tracks and 1,750 highlighted explanations. Chromium also passed upgrade, rollback and re-upgrade with saved progress, timed answers and drafts. The recovered b117ba0 placement candidate passed its standalone WebKit excellence check. There are 18 conflicts against d347608. Keep that independent curriculum candidate isolated until reconciled.
- Next, review the rate and duration flags, repeat the selected-cue join, repeat browser suites interrupted during upload, complete the media and exam checks and verify a fresh Pages build. No learner data, model weights or private review sheets belong in the public branch.

## 18 December • pace corrections and wider coverage

Candidate `engineering/audio-audit-20261218` at `58fb75f6176ce65f62d816cfe055144f4ec24b16` includes 271 revised prompts (143 German and 128 English). The additional course audit includes 8,000 gym questions, translated lesson lines, English dictation, evidence lines, academy modules and skills exercises. Its first pass resolved all 27,732 rows in both modes.

- Screened 237 candidate cues. Nine alerts counted ellipses, slashes or dashes as words. Updated the word counter. Rendered 228 deliberate takes, including a second pass on a previously revised English question. Median active duration increased from 1.41 to 1.86 seconds in the staged PCM. All 228 were longer than their previous selection. The new index and 16 MP3s passed the packer's boundary and peak checks.
- Library and gym now request the updated gzip reader. Supplemental indexes retry once on transient failure within the original eight-second budget. Both decks retain their base data if the supplemental bank is offline.
- All 190 HTML documents passed a local scan of 4,592 same-site references. Compressed JSON parsed. The shared player version matched across 165 import maps. Chromium passed compact versus full decks, saved schedules and drafts, interactive cards, listening coach, adaptive planner and all 16 C2 lessons. The C1, C2, academy and phone and desktop inline tests that timed out during the large upload passed on rerun. Final browser, media and release checks are still in progress.
- Next, compare the final two-speed exports against the decoded manifest and the d347608 exam snapshot, verify retry and no unsolicited panels in three engines and repeat the full exam/media checks before updating Pages.

## 18 December • German compounds and download recovery

Implementation on `engineering/audio-audit-20261218` at `84ab548da5f0c25768df9ae16145ee1c8ba37468`. Three hyphenated phrases triggered the more precise pace screen. The German voice's phoneme output also used the wrong first vowel for E-Mail. Added 39 isolated terms and sentence cues, including long /iː/ for E-Mail and stress on the first component of U-Bahn. The set totals 182 German and 128 English corrections. Whole exam recordings were excluded.

- Repacking all 310 scripts from the staged lossless recordings reproduced the checked-in index and every correction MP3 byte for byte. All 190 HTML files passed the local link scan with 4,590 references. Both compressed deck builds matched.
- A failed HTML preload in WebKit caused a third request for a supplemental index. The player now owns the requests. WebKit passed exact retry counts, persistent failure and resume for both decks. Firefox repeated the full inline playback check at 390 and 1440 pixels successfully. No new pop-up appeared. The original study banks remain available.
- Offline transcription finished for all 350 mock, 40 Listening Studio and eight advanced tracks. Unmatched evidence needs a listener. An automated transcript alone does not justify replacing an exam recording.
- Next, finish browser media decoding and exam preflight, run the final selected-cue comparison including exam parity, validate the full offline review sheet and rerun timed-out regressions. Check upstream again and publish only after the release tests pass. Production is still d347608.

## 18 December • recording and exam verification

`engineering/audio-audit-20261218` at `a4803a06b892d5bec123297909b8fcd2be67b314` adds post-processing checks to the application snapshot at 84ab548. The following tests used isolated profiles and local, offline voice processing.

- Both speeds matched the source scripts, language, cuts and file hashes for 21,851 distinct selected cues across the decks and 27,732 course and exam entries. Zero missing prompts. The new English audio filled 17,984 topic placements. The word and example deck gained 942 German and 1,471 English placements. Card IDs, order and displayed strings matched d347608.
- All 1,685 MP3s decoded at native rates and in Chromium. The native register has 26,342 bounded entries with signal, including archived and alternate takes. No file was unmapped. The browser media test reported zero faults, a processed peak below 0.88 and 219.2 Hz for a 220 Hz time-stretch test.
- All 231 selected rate or brevity candidates revised in this pass measured longer. One new source clip, “Ich brauche noch eine E-Mail.”, still exceeded the source screen before tempo adjustment. At playback all 310 corrections passed peak, margins, duration and pace checks at both speeds. Maximum measured word rates were 3.53 and 3.03 per second. The shortest Slow to Normal duration ratio was 1.17.
- All 466 exam routes and all 89 associated MP3s matched the production baseline. Chromium passed 100 papers, 350 track preflights, 3,500 keyed answers, the broad browser suite, bad media, timers, saved answers, backup and the legacy upgrade check. Card recovery and the inline failure tests passed on Chromium, Firefox and WebKit. A root export passed the mobile and desktop inline tests.
- Offline faster-whisper base, int8 and beam size one, screened 398 German messages. The evidence check did not find an exact normalized phrase for 296 of 1,750 mock clues across 212 recordings and seven of 40 Studio clues. Transcription can change numbers or spellings. These are listening priorities, not established recording errors. No independent linguistic approval has been recorded. Keep unpublished review sheets, sample responses and model weights outside the site.
- Next, verify interactive lesson playback, accessibility, slower connections and the standalone listening review. Recheck upstream, then use a fast-forward Pages update, wait for the matching build and compare the live assets before marking the deployment verified.

## 19 December 2026 • offline listening review and interface checks

On `engineering/audio-audit-20261218`, commit `bb8e361e96682b3da02ab7f24fbddc5ff055e9a5` keeps the short card slide at full opacity. The level badge now passes contrast checks during the transition. All 14 automated accessibility checks passed across both themes. Mobile Chromium played all 159 guided and listening pages at Normal and Slow. Nine throttled scenarios passed with no measured layout shift on either card deck.

Commit `7517a9bb2c031c2b793c5a0bcfbefefea6f6b715` adds the Listening Studio comparison to the review sheet. Six flagged Studio messages were absent from the original mock-based queue. The new export verified every one of 303 unmatched clues across 219 messages. With earlier priorities retained, it contains 227 messages and 59 embedded assets. Chromium decoded all 454 segments. Chromium and WebKit passed blind review, export, reimport and stale decision rejection with network access disabled. No personal reports were published.

Next, address the sequential supplemental download measured on both decks. Repeat the browser, mapping and slow-link checks and review the remote heads before promotion. Independent listening is still open.

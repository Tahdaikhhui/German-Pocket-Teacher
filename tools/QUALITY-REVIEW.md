# German Pocket Teacher quality review

13 December 2026 · Pre-A1 through B2

The review started from the [published source at e529d6a9](https://github.com/Tahdaikhhui/German-Pocket-Teacher/tree/e529d6a9b68020b8444bcd0d0737660d97a1a77b). The proposed fixes are isolated on `qa/academy-e529d6a9`. GitHub Pages continues to serve `gh-pages`. Browser tests ran against a local copy on the GitHub Actions runner with disposable profiles and synthetic progress.

## What changed

| Learner impact | Reproduction on the published source | Change on the QA branch |
| --- | --- | --- |
| A Gym round could stall after one answer | In Meanings or Articles, answer a question, continue and choose again. In Typed recall, reveal two models in succession. The second click did nothing. | Keep answer state inside each question. Prevent duplicate submissions and disable round sizes larger than the selected pool. Correct redundant feedback and extra punctuation. |
| Dictation progress could disappear after moving devices | Export checked dictation attempts and import into an empty profile. The importer expected text and skipped lists of attempts. A synthetic backup with 180 attempts restored zero. | Validate each attempt and restore the list while preserving existing records. An earlier backup can still contain the skipped attempts. Keep it until the restored history is verified. |
| Printable and timed exams disagreed | Open A1 papers 01 and 02 or A2 papers 01, 02 and 04 in both views. Five listening scripts across A1 02, A2 02 and A2 04 lacked matching audio in the printable view. | Use the same individual exam JSON for both views and the current package index for search. Leave older scoring keys intact for archived attempts. |
| Advanced listening could use up time with no output | B1 and B2 checked whether the clip decoded. Successful decoding can occur while playback is blocked. | Before creating a timed attempt, run a silent buffer and require the browser audio clock to advance. Allow up to 2.5 seconds for output to start. Keep the untimed transcript available and allow a retry. |
| A temporary request failure could leave a mock unavailable | WebKit intermittently displayed a generic data error at the start of a mock. The original failure could have occurred during loading or rendering. | Retry a failed read once on temporary errors. Offer an explicit retry if the problem persists. Keep the original deadline and answers on successful recovery. Capture errors for follow-up. |
| The catalog metadata overstated library size | The inventory field reported 20,009 entries. The included lexicon contains 2,499. | Match the catalog to the current data and assert the count in the test suite. |

## Verification

**The combined run passed** on [revision f78a82c9](https://github.com/Tahdaikhhui/German-Pocket-Teacher/commit/f78a82c9be3224f1842f924c4eb9dd45b7267280). All 15 learner workflows passed in each of Chromium, Firefox and WebKit. All three engines recovered the selected answer and original deadline after a simulated server outage. The eight advanced listening sets passed with working output, and the blocked-output cases kept the clock off. The WebKit loading failure did not recur in this run. Its original cause remains unconfirmed.

The two automated accessibility passes reported no axe violations in 64 standard and 12 supplemental page and theme combinations. Some routes appear in both passes.

### Coverage and interpretation

- **Navigation and layout.** Chromium checked 186 static pages and 58 additional routes at widths of 360, 768 and 1,440 pixels. The suite detected no load errors, missing internal destinations or horizontal overflow. A separate source scan found no missing files among 4,039 local page, stylesheet, import-map and module references.
- **Lessons and practice.** The catalog matched all 103 guided lessons, including their headings and illustrations. The foundation has 16 units. The Gym has 8,000 prompts, of which 4,428 have selectable answers. The remaining prompts use self-assessment. All 36 ten-question test rounds finished across three modes, four levels and three browser engines.
- **Scoring.** All 3,500 reading and listening answers across 100 A1 and A2 papers matched the current keys. Tests covered empty and perfect submissions, deadline boundaries and the practice threshold. All 1,750 listening evidence strings occurred in the associated scripts. The eight B1 and B2 sets are shorter module exercises.
- **Audio.** Chromium decoded all 1,051 MP3 files and checked 18,997 indexed cues. All 350 timed exam tracks passed preflight. The German and English lookups covered all 2,499 vocabulary entries. The 220 Hz reference measured 219.2 Hz at reduced speed. The raw scan found 167 signals at or above full scale before processing. The largest measured processed peak was 0.880. This measurement alone cannot establish whether a learner hears distortion.
- **Progress.** In a separate import simulation for each of backup formats 2 and 3, the importer restored 3,123 missing records and kept the newer local draft. Tests also checked 840 combinations of planner level, time, goal, weekday and completion state. Every plan used its selected time budget and referenced existing pages.
- **Source data.** All 145 JSON resources parsed, including 14 compressed files. The domain bank has 18,000 sentence placements and 17,982 distinct German strings. All 4,552 pattern references resolved directly or through vocabulary aliases. The optional FrequencyWords parser accepted 50,000 upstream rows, including 1,784 with dictionary matches. All 27 local human recordings appear in the attribution file.

## Remaining review

- Test playback on real phones with speakers, Bluetooth, and a microphone. A virtual audio device can verify the playback clock and completion events. It cannot judge pronunciation or sound quality.
- Check keyboard and screen-reader navigation manually. Automated accessibility checks cover selected screens and states. Check PDF pagination and print output on a real device.
- Have a German teacher review translations, answer quality, level placement and generated sentences. The lexicon marks 88 entries as drafts. Matching an answer key only confirms scoring consistency.
- Review the privacy page and release metadata. Both still refer to installed device voices, while the current study player uses the academy's audio files. The older compressed exam bundle is still present. The printable view now reads individual papers. Avoid using the old bundle for new learner-facing features.

## Test evidence

| Run | Finding |
| --- | --- |
| [Published source](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/49090606633) | Chromium passed. Firefox had no working output on the original runner. WebKit timed out while loading the simulated recording failure. |
| [Gym and printable papers](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/49091095703) | All three engines completed the new rounds. Chromium checked all 100 printable papers. Firefox and WebKit checked the five that had diverged. |
| [Virtual audio output and advanced drills](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/49091427010) | All advanced drills passed. One Firefox timed mock failed to start, which also prevented the follow-up backup assertion. |
| [Dictation backups](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/49091731077) | All three browsers exported and restored 180 attempts across 36 domains. Invalid data was skipped and newer notes were preserved. |
| [Playback and cross-browser checks](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/49092280228) | All three engines completed playback and started the sample timed exam. Firefox passed the learner workflow. WebKit encountered intermittent errors opening two mocks. |
| [Combined regression run](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/49092820767) | Passed across all three engines, including temporary and persistent exam data failures. The 503 responses in the recovery test were deliberately simulated. |

The final test setup uses a local server with a larger connection queue and a fresh profile for simulated damaged audio because the failure case and the next valid mock share a recording. The local HTTP server uses the same project path as GitHub Pages. These results apply to the tested source revisions. Network conditions on the public host can differ.

See [the maintenance instructions](README.md) for running the checks.

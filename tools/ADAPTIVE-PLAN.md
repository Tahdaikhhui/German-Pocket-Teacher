# Personal study plan and listening review · 16 December 2026

[Open My German plan](https://tahdaikhhui.github.io/German-Pocket-Teacher/planner/) · [Previous production snapshot](https://github.com/Tahdaikhhui/German-Pocket-Teacher/tree/51fd49a45291657def3a817dfd107c6080a23677)

## How the session works

The learner chooses a level, purpose and time budget. The existing planner keeps its three time allocations. The first step resumes a lesson or revisits an earlier mistake that has reached its review date. The two practice steps depend on saved work and the learner’s choices.

| Signal in this browser | What the plan can open |
| --- | --- |
| Due lesson question with a miss or assistance | A focused recall round for that unit |
| Due or previously missed vocabulary | The selected flashcard with its answer hidden |
| Grammar or word order error | The relevant rule, a fresh question or the sentence builder |
| Reading comprehension error | The right passage with earlier answers hidden for a new attempt |
| Due Listening Coach message or a past Studio error | The Coach queue for this level |
| Unfinished writing task | The exact exercise and its saved draft, including later pages |
| Written topic without corresponding speaking practice | The matching speaking prompt for self-practice |

A1–B2 use all six skill areas. Pre-A1 uses foundational units, sounds, numbers, drafts and spoken practice. C1 uses seminars, expressions, reading, listening and writing. The planner leaves each level’s activities in its own curriculum. A certificate goal can lead to an unofficial practice overview. No timed paper is started by the planner.

**Update unfinished steps** revisits the recommendations without moving checked steps. **Choose a skill** lets the learner replace a practice step. **Use regular rotation** keeps the original weekly approach available. The separate Daily practice checklist remains accessible.

Opening or checking a task pins its identity for that plan. A checkmark is a learner report, never a score. Correcting an answer cannot shift a checkmark onto the next task. A new local day, level, time budget or goal has a separate checklist. Switching back restores the earlier choices.

## Decision rules and evidence

The priorities in `js/adaptive-plan.js` are explicit design choices. Due corrections, outstanding questions and unfinished drafts generally come before new work. Steps confirmed in the last seven local days can lower that skill’s priority to encourage variety. A seven-day window, relative weights and a three-step format are product defaults. They have not been calibrated as a placement test or a prediction of learning gains.

[Kim and Webb’s meta-analysis of spaced second-language practice](https://onlinelibrary.wiley.com/doi/10.1111/lang.12479) supports revisiting material over time. The planner therefore uses already scheduled reviews and leaves the underlying intervals intact. [Education Endowment Foundation guidance on self-regulation](https://educationendowmentfoundation.org.uk/education-evidence/guidance-reports/metacognition) informed the visible rationale, choice and self-monitoring controls. That guidance concerns school education. Application to independent adult German learners needs learner testing.

A future evaluation could compare independent performance on a new message covering the same objective after a delay. Keep supported attempts separate. Obtain informed participation before collecting learner data. This release adds no telemetry, server account, paid service or automated rating of writing or speech.

## Data and recovery

The existing plan remains at `pocket2:atlas:v20:plan`. The planner reads legacy day checklists. New records use `pocket2:atlas:route:v1:<level>:<local-day>:<minutes>:<goal-index>` inside the existing additive JSON backup. They contain activity identifiers, skill labels and opening and completion flags. URLs and titles are reconstructed from the current site. The planner does not copy draft content into the schedule or alter exam history.

The weekly plan is available when optional data fails or stalls. Save failures produce a visible notice. Browser storage is local. A JSON backup is the supported way to transfer records to a new browser.

## Checks

Use the [local server setup](README.md) from the parent directory of a checkout named German-Pocket-Teacher. Run in isolated browser profiles with Playwright.

```sh
T=German-Pocket-Teacher/tools
for ENGINE in chromium firefox webkit
do
  export ENGINE
  node "$T/adaptive-check.cjs"
  node "$T/scenarios-check.cjs"
  node "$T/academy-check.cjs"
  node "$T/seminars-check.cjs"
  node "$T/browser-check.cjs"
done
node "$T/accessibility-check.cjs"
node "$T/routes-check.cjs"
```

The adaptive checks cover six budgets, all levels, draft restoration, reading and grammar retries, due lesson isolation, older checklists, cross-level changes, date rollover, backup import and storage or curriculum failures. Set `SITE_ROOT` to the URL of a local export to check root hosting. Browser emulation and automated accessibility scans leave manual hardware and assistive-technology checks open.

## Offline audio work

Create the normal manifest, routes and full exam comparison in a private folder using the [audio QA instructions](AUDIO-CONTINUITY.md). From the parent of the checkout, set `AUDIO_AUDIT` to the absolute path to that folder and export it. The optional slow transcript requires a cached faster-whisper model, Node with ES module support, NumPy, SciPy and soundfile.

```sh
T=German-Pocket-Teacher/tools
python3 "$T/review-sheet.py" "$AUDIO_AUDIT"
python3 "$T/review-sheet.py" "$AUDIO_AUDIT" --priority-offline
python3 "$T/transcription-queue.py" "$AUDIO_AUDIT" --priority-slow --model small
for ENGINE in chromium firefox webkit
do
  export ENGINE
  node "$T/offline-review-check.cjs"
done
```

The portable HTML embeds the hash-checked original files, runs the site’s playback processing and keeps the text covered until the reviewer chooses to reveal it. Select a group, play both speeds, then compare the words. Export before closing. Import checks the recording and script and preserves existing decisions. Keep the generated HTML, reviewer notes and assessment data out of the public tree.

This snapshot contains six Studio messages, seven Mock 50 tracks and 115 additional mock tracks. The 128 messages use 48 MP3 assets. Five slow versions have separate recordings. The other 123 use the site’s pitch-preserving processing. The automated pass used source sample rates. Browser output can differ after resampling.

Of 140 original unmatched phrases in 115 tracks, 117 were still unmatched in the slow pass and 23 matched. Ten other phrases in this selected queue matched only at normal speed. This is a targeted comparison with the same recognition model and different beam widths. It does not establish an error rate for the academy. For example, the A2 Mock 50 hotel message merits a check of `vier Nächte` at slow speed. The A1 Mock 50 hotel greeting, `Abholkarte` in the parcel message and `Abholung` in the repair message also warrant careful listening.

No recording was replaced or marked as linguistically approved. Use a fluent reviewer and the licensed [replacement workflow](AUDIO-CONTINUITY.md) before promoting a new take. If rollback is necessary, revert the release commit on the current production line, retaining learner storage and any subsequent work.

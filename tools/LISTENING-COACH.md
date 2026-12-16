# Listening Coach · 16 December 2026

[Practise in A1](https://tahdaikhhui.github.io/German-Pocket-Teacher/listening/?level=A1&coach=1) · [A2](https://tahdaikhhui.github.io/German-Pocket-Teacher/listening/?level=A2&coach=1) · [B1](https://tahdaikhhui.github.io/German-Pocket-Teacher/listening/?level=B1&coach=1) · [B2](https://tahdaikhhui.github.io/German-Pocket-Teacher/listening/?level=B2&coach=1)

## Why this upgrade

The original Studio restores checked answers. A learner returning to a missed question can see its solution before listening. Keep those records for reference. Give the learner a fresh decision to make while listening to the same message, then ask for a German reply.

Forty Studio messages now have 40 additional decisions, each with an exact German clue, an explanation, a response prompt and a German example that can be reconstructed from phrases. The existing 48 questions remain in the Studio. The Coach uses the same generated audio and the same normal and slow playback engine. It is separate from guided lessons, dictation and all timed exam routes.

| Level | Listening objective | Example of a new decision |
| --- | --- | --- |
| A1 | Identify concrete everyday details | Separate a train’s platform number from its departure time |
| A2 | Act on an announcement or condition | Work out the deadline to change a repair visit |
| B1 | Interpret a familiar request and the order of events | Distinguish the rescheduled meeting from the task assigned to the team |
| B2 | Interpret qualifications, stance and limits of evidence | Decide whether faster average processing proves a benefit for every applicant |

The B levels use German questions and answer choices. Some source messages are short and simple for their assigned levels. A selected response can reflect reading ability and guessing. These exercises do not establish a CEFR level. Different German replies may be valid. Only the order of a supplied example can be checked. No speech or learner recording is collected.

## Research and design decisions

- [Council of Europe, CEFR Companion Volume, 2020, pp. 51–52](https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4#page=52). The progression moves from extracting details in clear everyday messages towards interpreting viewpoints and attitudes. This guided task design. It is not an accreditation.
- [Kim and Webb, Language Learning, 2022](https://onlinelibrary.wiley.com/doi/10.1111/lang.12479). Their synthesis covered 48 second-language experiments with 3,411 participants. Spacing helped learning on average. The authors did not find an overall advantage of expanding over equal intervals. The intervals below are adjustable product defaults.
- [Shintani and Wallace, English Teaching & Learning, 2014](https://kansai-u.repo.nii.ac.jp/record/13871/files/KU-1100-20140000-01.pdf). This synthesis of 18 studies supports giving learners control of audio and providing linguistic support. Here learners can pause, replay, use slower playback, read the transcript, and inspect the evidence and translation after deciding.
- [Karpicke and Roediger, Science, 2008](https://pubmed.ncbi.nlm.nih.gov/18276894/). A foreign-language vocabulary experiment found an advantage for repeated testing on delayed recall. This motivates asking again before revealing the answer. The study did not measure this German listening interface.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/). Learners can use text instead of audio, use native radio inputs and keyboard buttons, see live status, and compare an example without dragging tiles. Automated checks cover a subset of accessibility requirements.

None of these sources measures learning gains for this release. A useful next evaluation would compare delayed performance on an unfamiliar recording with the same listening objective, with and without support. Use a volunteer study with consent before drawing conclusions about retention. No telemetry was added.

## Selection, support and storage

1. Select up to three messages at the chosen level. Due items come first, followed by previously missed Studio messages without a Coach result. Where space and unused materials allow, include a different message with the same focus. Fill remaining places from unused messages.
2. Reveal choices after playback ends or the learner opens the transcript. Normal replay is allowed. Slow playback or opening the transcript before submission marks a supported attempt. This distinction describes the practice mode, without making a judgement about ability or accessibility needs.
3. A miss or a supported correct response returns after ten minutes. Correct independent responses progress through 1, 3, 7, 14 and 30 days. An early repeat cannot advance the schedule. A due link appears on the home study desk when the page loads. A finished level remains available for free practice in the Studio.
4. Each checked item uses `pocket2:skills-v15:coach:<message-id>` in local storage. The existing additive JSON backup covers these records. An unfinished round lives in session storage for refresh recovery in that tab. Closing the tab can end the round. No automatic cross-device sync is provided. If local saving fails, the feedback identifies unsaved work.
5. **Prepare round audio** checks and holds the current round’s audio buffers in memory. This supports offline playback while that page remains open. A reload or new round can require a connection. An audio error leaves a transcript alternative. The base Studio is accessible separately if Coach assets fail.

## Audio checks and open work

Both the source text and the selected evidence are checked. The first machine comparison flagged six of the proposed clues. Listening to those clips prompted narrower evidence or a different question. In particular, the project update now asks which tasks to add, and the repair café asks for the registration deadline. Keep these six recordings in the fluent-review queue.

| Message | What to check in the original take |
| --- | --- |
| l10-b1-02 | Donnerstag, Mittwochabend and the ending of gemeinsamen |
| l10-b1-04 | Boundaries in neue Verkehrsregeln |
| l10-b1-08 | Sonderausstellung |
| l10-b2-06 | vorherige Anmeldung |
| v20-a1-breakfast-l | Möchten, bitte and dialogue rhythm |
| v20-b1-repair-l | Articulation of den Defekt |

The final 40 clues occur verbatim in the scripts and matched two automated passes on normal-speed audio after normalizing case, punctuation and number forms. Both passes used the same local Whisper small model with beam widths 2 and 5. They are correlated checks. They cannot establish natural pronunciation, vowel length or the quality of a complete recording. Linguistic review remains pending. Keep the original audio until cleared replacements are available through the [review and recording workflow](AUDIO-CONTINUITY.md).

For the next content investment, prioritise fluent review of these six messages and the earlier mock-audio queue. Then commission matched short and longer examples with recording rights and independent linguistic sign-off. Add new situations for the same objectives before increasing the number of levels. Preserve an existing message ID only when the task being measured remains comparable.

## Reproduction and release

See the [maintenance instructions](README.md) for the local server and dependencies. Run browser checks from the parent of the checkout with a fresh browser profile.

```sh
T=German-Pocket-Teacher/tools
for ENGINE in chromium firefox webkit
do
  export ENGINE
  node "$T/listening-coach-check.cjs"
  node "$T/browser-check.cjs"
done
node "$T/accessibility-check.cjs"
node "$T/routes-check.cjs"
```

The Coach suite walks every question, verifies the exact clue and model, checks decoded signal for both rates, plays normal and slow examples offline, exercises stop and pause, tests refresh, a delayed reminder, backup transfer and failures. A root export can be tested by setting `SITE_ROOT` to its local URL. For audio output, run `firefox-sink-check.cjs` only with an isolated PulseAudio null sink and `ACADEMY_TEST_SINK` set to its name. The sink measures digital signal and cannot verify physical speakers or headphones.

For optional local transcription, start from a fresh audio snapshot using [the audio tools](AUDIO-CONTINUITY.md). With `audio-routes.json`, `audio-assets.csv` and `transcription-triage.csv` in the same evidence directory, run `python3 "$T/check-listening-evidence.py" . --coach`. The resulting `coach-evidence.csv` identifies the asset, cue, checksum, evidence, transcript and pending review. Keep private QA output outside the public site.

The production branch is `gh-pages`. The pre-release rollback point is [555e5f3](https://github.com/Tahdaikhhui/German-Pocket-Teacher/tree/555e5f34708cb93300b6c00cb4a1f020391f291c). Revert this release with a new commit if needed. Leave learner storage intact.

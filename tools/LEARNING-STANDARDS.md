# Learning and assessment standards

These rules cover the guided path, placement and four-skill practice. Keep the existing lesson IDs and browser records when content changes.

## What a learner can demonstrate

| Stage | Lessons | Example of independent practice |
| --- | ---: | --- |
| Pre-A1 | 16 | Supply a letter, a number or a word in a short exchange |
| A1 | 28 | Choose a form for an everyday request or description |
| A2 | 25 | Describe an event, give advice or link a reason to a result |
| B1 | 25 | Relate events, specify a person or express a preference |
| B2 | 25 | Report a statement, compare figures or qualify a proposal |
| C1 | 40 | Express a reservation, limit an inference or negotiate a condition |

Each lesson has a new guided gap-fill with a cue, accepted forms and a reason. This exercise samples one feature of the lesson. Course completion still uses the existing checks. Lesson completion, independent retrieval and the daily study checklist remain separate records. The eight B1 and B2 workshops are supplementary.

## Marking and review

- Match a typed response after normalizing spacing, case, terminal punctuation and German keyboard alternatives. Use the displayed model for spelling and capitalization. Audit other valid answers when changing a cue.
- A miss or a revealed model schedules a fresh attempt in ten minutes. An immediate correction helps the learner practise and leaves the retry in place. Only an unassisted first answer on a fresh, due visit advances the interval. The intervals are 1, 3, 7, 14 and 30 days. The last interval repeats.
- Placement starts at A1. Each round samples reading, listening and two language items. At least three independent correct responses open the next round. With zero or one at A1, suggest Pre-A1. With two at A1, suggest A1. Otherwise suggest the first round below three, up to C1. Opening a transcript during a task makes that answer supported practice. The plan changes only on request.
- A placement result suggests where to start. The check is short, uses fixed questions and has no productive assessment or psychometric calibration. Learners should confirm the fit by trying a lesson. Repeating known items can inflate results.
- Each B1, B2 and C1 paper offers a timed and untimed mode. Timed work continues during absence. Keep the latest attempt locally and confirm replacement. Mark reading and listening separately out of four. Retain a transcript flag for listening. Writing and speaking each have three self-review criteria. Never total the checklists with answer-key marks or infer an official grade.
- The six practice papers are original, shorter tasks with academy timings. Allow 22, 34 and 45 minutes for B1, B2 and C1 respectively. The writing targets are 60, 120 and 180 words. The spoken targets are one, two and three minutes. Speaking models illustrate a strategy in an excerpt. The voice is generated with Piper de_DE-kerstin-medium. Learner recordings are optional and stay in memory until discarded or downloaded.

## Release checks

Run `python3 tools/academy-audit.py` and the academy browser workflow before promotion. The audit checks coverage and identities, distinct prompts and explanations, three options per assessment question, key distribution, source and model lengths, rubric coverage and script/audio digests. Review changed scripts against the recorded speech before updating `tools/evaluation-audio.json`. The browser suite checks supported scoring, saved answers, opt-in planning, notebook links, delayed recall, resumption, submission and timeout. Include light and dark accessibility checks and playback tests.

A successful automated check establishes coverage and behavior. German language accuracy, CEFR alignment, assessment fairness and audio naturalness still need independent teacher review before making validation claims. Keep the existing free study path available.

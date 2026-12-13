# Academy Edition · resumption record

Start from GitHub Pages e54f870865c2751fd7c1be2c8a1fc9479a8fd64c. Work on release/academy-excellence. Inspect git status and the release report before resuming. A branch commit alone does not mean the site has shipped.

## Scope and checkpoints

1. Audit the whole free academy. Count authored units, scenarios, vocabulary and question variants separately. Prioritize learner harm, mobile and saved data. Capture comparable mobile lab baselines for home, a lesson, listening, vocabulary and a mock.
2. Strengthen German instruction across the curriculum. Map milestones and prerequisites, add independent application, teach from mistakes with replayable evidence and a fresh context. Resolve draft vocabulary gaps. Check articles, forms, English meaning, usage, original audio and the limits of automated review.
3. Make the next step obvious to a first-time or returning learner. Keep the illustrated railway and book identity. Connect daily study time, actual weekly activity, unfinished work, due review, mistakes, achievement evidence and level-appropriate exam guidance. Preserve saved work and old URLs.
4. Improve mobile, dark mode, keyboard use, audio fallback, privacy, content discovery, SEO and loading. Support the GitHub project path and root exports. Keep guest access free. Document a future server-managed membership and preparation pack design only. No checkout, gated files, ads, tracking or account requirement.
5. Verify the catalog, responsive widths, backups, media, supported browser engines, root export and upgrade/rollback. Gate release on evidence. Publish through gh-pages, verify the exact live deployment and report limitations and remaining priorities.

## Baseline triage

- P1 • Choose Austria in A1 reading 1. A learner needs the decisive sentence, the country rule and an independent second try. Inspect every passage.
- P1 • Select B1/B2 and follow the exam recommendation. It must match the available level.
- P1 • Vocabulary records marked draft include 53 entries missing sentence context. Check all 88 and keep human review status explicit.
- P2 • Review history is spread across tools. Unify access without changing existing completion credit.
- P2 • Recheck mobile loading and cache changes on five routes. Retain comparable evidence even when a target is missed.

## Candidate milestone

The Academy Edition implements steps 1–4. Use the newest release/academy-excellence SHA from GitHub if the session resets. The baseline is e54f870 and the local safety branch is rollback-e54f870. Do not replace other contributors’ later work.

- dc84725 passed the full gate under [49129695901](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/49129695901).
- 550b623 passed under [49152072272](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/49152072272). It aligned 1,091 sentence tasks to their reference text, correcting 867 stale pairs, and linked 4,936 exercises with vocabulary contexts.
- The final candidate adds bilingual example audio, enlarged-text navigation, linked vocabulary and four-skill study suggestions. The course audit checks 119 units, 23 modules, 254 guided checks and 96 studio checks. Chromium passed a same-origin rollback exercise and backup recovery. See [module map](CURRICULUM-MAP.md) and [future access proposal](ACADEMY-ACCESS.md).
- The run at 36f5eb2 exposed a WebKit race. The painted home page exposed the first foundation link before saved progress resolved. Keep the initial action as a general course picker. Only assign the personalized link and ID once the saved journey is available. The WebKit assertion should continue to require B1-02 after B1-01.
- **Published and verified** · [1e05d59](https://github.com/Tahdaikhhui/German-Pocket-Teacher/commit/1e05d594a1ff3992f94a1523cb31e6e719365986) passed [all browser suites](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/49154174172), the local root export and [Pages deployment](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/49154933250). Fresh public checks matched 11 file hashes and the academy and exam journeys. Documentation-only follow-ups leave those application files unchanged.

## Next session

Read [the release evidence and prioritized risks](ACADEMY-QUALITY.md). Start from the latest gh-pages commit. Preserve the free catalog and learner storage. The next editorial priority is independent review of course examples, synthetic voices, transfer tasks and exam rubrics. The next engineering priority is cold mobile loading and physical-device verification. Membership and paid packs are design notes only.

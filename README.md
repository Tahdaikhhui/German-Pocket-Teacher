<div align="center">

<img src="portfolio/logo.png" width="124" alt="German Pocket Teacher logo">

# German Pocket Teacher

### Learn German. Build confidence. Make every word count.

An independent German language academy with structured learning from Pre-A1 to B2.

[Open the live academy](https://tahdaikhhui.github.io/German-Pocket-Teacher/) · [Browse the maintained site source](https://github.com/Tahdaikhhui/German-Pocket-Teacher/tree/gh-pages)

![CEFR](https://img.shields.io/badge/Learning-Pre--A1%20to%20B2-146353?style=for-the-badge) ![Static web](https://img.shields.io/badge/Architecture-Static%20Web-25445a?style=for-the-badge)

[Learning experience](#learning-experience) · [Architecture](#architecture) · [Quality assurance](#quality-assurance) · [Deployment](#deployment)

</div>

## Live release · 16 December 2026

[Try A1 Mock 50](https://tahdaikhhui.github.io/German-Pocket-Teacher/certification/mock/?level=A1&test=50) · [Try A2 Mock 50](https://tahdaikhhui.github.io/German-Pocket-Teacher/certification/mock/?level=A2&test=50) · [Open B2 Listening Set 04](https://tahdaikhhui.github.io/German-Pocket-Teacher/certification/advanced/session/?level=B2&set=4&module=listening)

Timed listening checks the recording before the clock starts. A refresh keeps the original deadline and saved answers. If saving fails, the page warns you and offers a retry. Progress stays in the current browser. Export a backup before changing devices.

After submission you can replay recordings at normal or slow speed. For 1,750 listening questions across 100 unofficial A1/A2 practice papers, the review highlights the key words in their German sentence and explains in English what to listen for. The eight B1/B2 listening drills include 24 explanations. Timed attempts keep transcripts hidden until review.

[Release source](https://github.com/Tahdaikhhui/German-Pocket-Teacher/tree/8b974dd1fffe78b409775561a5bccd441cb43773) · [GitHub Pages deployment](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/49746401534) · [Reproduce the checks](https://github.com/Tahdaikhhui/German-Pocket-Teacher/blob/8b974dd1fffe78b409775561a5bccd441cb43773/tools/AUDIO-CONTINUITY.md)

The published academy includes 119 guided units from Pre-A1 through B2 and 40 Listening Studio passages. The browser audit decoded 1,287 audio files and checked 20,984 indexed cues. Pronunciation, naturalness and physical-device playback still require separate review.

![Archived desktop interface](portfolio/desktop.png)

## Learning experience

This page also documents an archived inventory. The table and screenshots below are historical, not a count of currently published or independently validated resources.

German Pocket Teacher brings vocabulary, grammar, pronunciation, practical communication and assessment together in one independent learning environment. The academy is designed for purposeful study, from the first German sounds to advanced communication.

| Learning resource | Archived academy inventory |
| :--- | ---: |
| Distinct normalized German–English study entries | 20,000 |
| Interactive bilingual flashcards | 12,000 |
| Foundation and guided lessons | 119 |
| Practical learning domains | 36 |
| Sentence placements | 18,000 |
| Independent A1/A2 practice examinations | 100 |
| Indexed German audio texts | 47,331 |
| Indexed English audio texts | 18,989 |

- **Structured pathways** — foundation skills, guided A1–B2 lessons and practical scenarios.
- **Vocabulary mastery** — bilingual search, active recall, saved cards and spaced repetition.
- **Four integrated skills** — reading, writing, speaking and listening.
- **Pronunciation** — on-site audio with Normal and Slow controls where recordings are available. Missing recordings are not replaced by browser voices.
- **Personal study desk** — persistent local progress, backup and restore, dark/light modes and responsive learning controls.

<div align="center"><img src="portfolio/mobile.png" width="280" alt="Mobile Mastery Studio"></div>

## Architecture

```mermaid
flowchart TD
  A[Responsive learning interface] --> B[Learning modules]
  B --> C[Structured curriculum and dictionary]
  B --> D[Local progress and recall scheduling]
  B --> E[Bilingual audio engine]
  B --> H[Assessment engine]
  E --> G[On-site audio recordings]
```

**Technology:** HTML, CSS, JavaScript, structured JSON, Web Audio API, browser storage. The complete static build requires no application server. Secure accounts, paid memberships and payment processing are not implemented.

## Quality assurance

The V20.9 release baseline recorded 45/45 regression checks and 14/14 in-memory Chromium checks. German and English bundled audio reached playback completion in browser tests. These results describe the archived build, not a live GitHub Pages deployment.

The archived inventory contains 20,000 distinct normalized study entries; this count does not establish independent linguistic validation or a dictionary lemma count. Imported translations and CEFR classifications require editorial review before inclusion in the final learning library. Learner-facing vocabulary should use neutral labels and only include entries supported by source and meaning checks. Exams are unofficial practice resources. Synthetic audio requires real-device verification.

## External learning resources

Original provider pages, checked on 28 November 2026. Some activities may require free registration. Resources are linked, not republished; each provider retains its rights.

- [Goethe-Institut — free practice](https://www.goethe.de/en/spr/ueb.html)
- [deutsch.info — courses](https://deutsch.info/courses?hl=en)
- [vhs-Lernportal — courses](https://www.vhs-lernportal.de/wws/home.php)
- [Goethe-Zertifikat A1 practice](https://www.goethe.de/en/spr/prf/ueb/pa1.html)
- [Goethe-Zertifikat A2 practice](https://www.goethe.de/en/spr/prf/ueb/pa2.html)
- [Goethe-Zertifikat B1 practice](https://www.goethe.de/en/spr/prf/ueb/pb1.html)
- [Goethe-Zertifikat B2 practice](https://www.goethe.de/en/spr/prf/ueb/pb2.html)

## Deployment

The [live academy](https://tahdaikhhui.github.io/German-Pocket-Teacher/) is maintained on the `gh-pages` branch. GitHub Pages serves that branch from its root. The `main` branch holds this project overview and historical material; it is not the deployment source. See the [deployment guide](DEPLOYMENT.md).

## Roadmap

- Expand verified listening coverage and continue real-device testing.
- Independent vocabulary, grammar and assessment validation.
- Accessibility, performance and security reviews.
- Separate production hosting and audio delivery; secure backend before commercial membership.

## Attribution and rights

Third-party vocabulary sources include FrequencyWords, Wiktionary and BEOLINGUS/DING. Preserve the applicable source attribution and upstream license terms. Review redistribution rights before public release of the complete datasets. No blanket license is granted over original code, branding or third-party materials.

---

<div align="center">

**German Pocket Teacher** · Designed for purposeful, independent language learning.

</div>

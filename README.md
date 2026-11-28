<div align="center">

<img src="portfolio/logo.png" width="124" alt="German Pocket Teacher logo">

# German Pocket Teacher

### Learn German. Build confidence. Make every word count.

An independent German language academy — structured learning from Pre-A1 to B2.

![CEFR](https://img.shields.io/badge/Learning-Pre--A1%20to%20B2-146353?style=for-the-badge) ![Flashcards](https://img.shields.io/badge/Flashcards-12%2C000-146353?style=for-the-badge) ![Static web](https://img.shields.io/badge/Architecture-Static%20Web-25445a?style=for-the-badge)

[Learning experience](#learning-experience) · [Architecture](#architecture) · [Quality assurance](#quality-assurance) · [Deployment](#deployment)

</div>

![German Pocket Teacher desktop interface](portfolio/desktop.png)

## Learning experience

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
- **Pronunciation** — compatible device voices plus bundled synthetic MP3 fallback, slow playback and stop controls.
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
  E --> F[Device speech synthesis]
  E --> G[Bundled MP3 fallback]
```

**Technology:** HTML, CSS, JavaScript, structured JSON, Web Speech API, Web Audio API, browser storage. The complete static build requires no application server. Secure accounts, paid memberships and payment processing are not implemented.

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

**Portfolio preview:** [Open German Pocket Teacher](https://tahdaikhhui.github.io/German-Pocket-Teacher/) — the dedicated `gh-pages` branch was successfully deployed. [Deployment run](https://github.com/Tahdaikhhui/German-Pocket-Teacher/actions/runs/46119480762). This is a small portfolio demonstrator with 12 sample cards and a curated external resources section, not the complete academy. Public URL verification and full academy import remain outstanding.

**Status:** portfolio documentation and screenshots published; repository-subpath build prepared and statically audited. Complete site import and live Pages activation pending. See [Deployment guide](DEPLOYMENT.md).

The original complete release includes 955 files and 416 bundled MP3 sprites. A repository-based Pages deployment requires adapting root-relative asset and navigation paths.

Intended demonstration address: `https://tahdaikhhui.github.io/German-Pocket-Teacher/` (not yet verified live).

## Roadmap

- Complete repository-subpath compatibility and real-device testing.
- Independent vocabulary, grammar and assessment validation.
- Accessibility, performance and security reviews.
- Separate production hosting and audio delivery; secure backend before commercial membership.

## Attribution and rights

Third-party vocabulary sources include FrequencyWords, Wiktionary and BEOLINGUS/DING. Preserve the applicable source attribution and upstream license terms. Review redistribution rights before public release of the complete datasets. No blanket license is granted over original code, branding or third-party materials.

---

<div align="center">

**German Pocket Teacher** · Designed for purposeful, independent language learning.

</div>

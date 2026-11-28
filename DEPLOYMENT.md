# GitHub Pages deployment

## Automated full release publisher

`publish_gpt.py` verifies the eight prepared archives, safely clones the authorized repository, imports all 956 website files (416 MP3s), checks every Git blob, commits and pushes the complete `docs/` tree, verifies the remote inventory, configures Pages to `main /docs`, and compares live response hashes with the local archive. It uses the owner's local Git and GitHub CLI authentication; no access token is requested or stored by this utility.

Requirements: Python 3.10+, Git, GitHub CLI (`gh`). Review source redistribution rights before publication. Download the prepared Pages website ZIP and audio parts 02–08 from the owner's private Drive backup, and place all eight in one folder. Run:

```bash
python publish_gpt.py --archives /path/to/archives
```

The utility requests explicit public-publishing confirmation and opens the normal GitHub sign-in flow when required. It never force-pushes or overwrites different existing `docs/` files. Use `--verify-only` to check archives without repository changes. See [local bulk Git test results](LOCAL-TEST-RESULTS.json): all 956 files and 416 audio assets passed a local commit/push and exact blob comparison. This is not a live GitHub test.

## Alternative manual deployment

## Prepared complete site

The Pages-adapted website ZIP and seven audio ZIPs are stored in the owner's private Drive backup. Download the prepared `GPT-V20.9-GitHub-Pages-Website.zip` and audio parts 02–08 (not the old website part 01). The Windows Pages Import Kit verifies SHA-256 hashes and extracts them into a fresh `docs/` folder in the local clone. Alternatively extract these eight archives into the same `docs/` folder manually. Keep `.nojekyll` and do not nest the ZIP filenames as directories. The result contains 956 files including 416 MP3s.

1. Clone this repository with GitHub Desktop or Git.
2. Assemble the prepared site as described above. Alternatively run `python prepare_pages.py --source "C:\path\to\original\archives"` from the clone root with Python 3 and the original complete ZIP or original eight parts. The script refuses to overwrite `docs/`.
3. Review the generated website and applicable redistribution rights, then commit and push `docs/` to main. Do not commit private backups, archive files, credentials, or learner data.
4. Open [Pages settings](https://github.com/Tahdaikhhui/German-Pocket-Teacher/settings/pages). Choose Deploy from a branch, `main`, `/docs`, then Save.
5. Verify the home page, A1 lessons, library, mastery flashcards, bilingual audio, and mock exam submission on the live site.

Expected address: https://tahdaikhhui.github.io/German-Pocket-Teacher/ (not live-verified).

## Technical notes

The adapted build prefixes internal root paths and normalizes application path lookup. Local checks covered 7,262 HTML references with no missing paths, and all JavaScript files passed syntax checks. The environment blocked live browser navigation; real deployment verification is outstanding. Netlify-specific response headers are not applied by GitHub Pages. Use this as a free portfolio/testing deployment, not a production commercial membership service. Source vocabulary remains provisional and synthetic pronunciation requires device tests. Review third-party licenses before redistribution.

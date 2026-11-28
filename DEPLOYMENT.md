# GitHub Pages deployment

## Full site import

The existing complete archive has 955 files, including 416 MP3 audio sprites, and occupies about 555 MB uncompressed. The repository is intended to serve as a public portfolio demonstration. Review third-party dataset and media redistribution obligations before publishing.

1. Download the eight original website and audio archives from your private Google Drive backup (or use the complete V20.9 ZIP).
2. Clone this repository locally using GitHub Desktop or Git. Keep your local clone synchronized with main.
3. Run `python prepare_pages.py --source "C:\path\to\archives"` from the clone root. Python 3 is required. The script prepares the full `docs/` tree and adds `.nojekyll`. It refuses to overwrite an existing output folder.
4. Inspect the generated files, and commit and push `docs/` to main using your authenticated Git client.
5. In [repository Pages settings](https://github.com/Tahdaikhhui/German-Pocket-Teacher/settings/pages), select **Deploy from a branch**, **main**, and **/docs**, then Save.
6. After the Pages deployment completes, verify the academy homepage, A1 lesson routing, vocabulary search, flashcards, German and English bundled audio, and exam submission on desktop and mobile.

Expected address: https://tahdaikhhui.github.io/German-Pocket-Teacher/

## Technical notes

- The GitHub Pages adaptation prefixes internal root paths with /German-Pocket-Teacher/ and normalizes the application pathname for route lookup.
- Netlify-specific response headers are not applied by GitHub Pages. This is a noncommercial testing and portfolio deployment, not a production membership service.
- The archive retains provisional vocabulary classifications and synthetic pronunciation. Independent linguistic and redistribution review remains outstanding.
- Never commit credentials, learner progress exports, or private developer archives.
- Do not use an unmodified Netlify/Cloudflare root-path ZIP at this project subpath.

The build has undergone local static URL and JavaScript syntax checks. Live browser tests remain pending: network navigation in the preparation environment was blocked.
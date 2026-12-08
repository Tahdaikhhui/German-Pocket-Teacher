# GitHub Pages deployment

The [live German Pocket Teacher academy](https://tahdaikhhui.github.io/German-Pocket-Teacher/) is served from the root of [`gh-pages`](https://github.com/Tahdaikhhui/German-Pocket-Teacher/tree/gh-pages). The default branch, `main`, holds the overview and historical tools. **Do not switch Pages to `main /docs`.**

## Updating the academy

1. Start from the current `gh-pages` head. Keep the repository base path, `/German-Pocket-Teacher/`, and the existing local progress keys.
2. Test changes in a browser at mobile and desktop sizes. For audio or mock changes, check real media decoding, both available playback speeds, and the timer guard for missing or damaged files.
3. Review what will become public. Do not publish private archives, credentials, learner data, or unreviewed third-party assets.
4. Push a normal fast-forward update to `gh-pages`. Check the Pages workflow and verify the changed files at the live address. There is no need to change Pages settings.

## Historical archives

V20.9 archives and local audit results document a prior build. They are not inputs to the current live deployment. The historical `publish_gpt.py` tool now only accepts `--verify-only` and cannot publish or reconfigure Pages from its command line. To audit those local archives without changing the repository:

```sh
python publish_gpt.py --verify-only --archives /path/to/archives
```

The archived inventory does not establish independent linguistic validation or current audio coverage. German Pocket Teacher offers independent practice, not an accredited exam service.

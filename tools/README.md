# Academy maintenance

The root of the gh-pages branch is the published build. There is no runtime package installation. Run a static server from the parent of a checkout named German-Pocket-Teacher, using port 8321. Use the same case for the directory and URL.

For local checks, install Playwright and axe-core in the parent directory and install the Playwright browsers. Run the scripts from outside the checkout so the generated reports and failed-test screenshots remain local. CHROME_PATH optionally selects a local Chromium executable.

- The browser-check.cjs suite uses a fresh browser context, memory-only microphone simulation in Chromium, and no learner profile. Set ENGINE to chromium, firefox or webkit.
- The routes-check.cjs suite covers static files and selected parameterised learning routes at three viewport widths.
- The accessibility-check.cjs suite checks both themes with axe-core. Manual keyboard and assistive technology testing still matters.
- The media-check.cjs suite decodes the local MP3 collection, checks cue bounds and sample peaks, runs each exam preflight, compares answer keys and tests score and timer boundaries. It does not assess pronunciation or translation quality.

Run build-mock-audio-coverage.py after changing recordings or exam scripts. The additional index in js/journey-clips.js is paired with the generated German and English MP3 files. Retain the files and index together. The study audio notice lists the speech models. Each recording is requested on demand. The new slow control reuses the same audio at reduced speed when there is no dedicated slow clip.

For a site mounted at the root of a Netlify or Cloudflare Pages domain, run python3 tools/export-static.py ../academy-root and serve the resulting directory. Use a new output directory. Existing browser progress is scoped to the original origin. Use the JSON backup and restore controls when changing hosts.

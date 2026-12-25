# eLab Question Assistant

A small Chrome Extension (Manifest V3) project for locally capturing SRM eLab challenge information and finding likely matches in a personal reference library.

## What it does

- Reads visible page text and common challenge metadata (course, session, level, challenge).
- Reads code currently rendered in an Ace Editor, when its DOM is available.
- Saves captured records in `chrome.storage.local`.
- Exports/imports a JSON reference library.
- Compares the current question against saved records using metadata and simple token similarity.
- Shows a possible reference solution for manual review and offers a copy button.

## What it does not do

- It does not log in, access credentials, read cookies, or call private APIs.
- It does not automatically paste code into the eLab editor.
- It does not run, evaluate, or submit answers.
- It does not send captured data to any server.

Use it only with accounts and material you are authorized to access. Follow your institution's academic-integrity rules. Treat a match as a suggestion: verify the problem statement, constraints, input/output format, and solution yourself.

## Install locally

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode**.
4. Select **Load unpacked**.
5. Choose the project folder containing `manifest.json`.
6. Open an eLab challenge and click the extension icon.
7. Select **Capture current challenge**.
8. Review the preview, then select **Save to local library**.

To move records between Chrome profiles, use **Export library** in the extension and then **Import JSON** in the other profile.

## Current limitations

This is an early prototype. eLab's DOM can change, and the exact labels/selectors may differ between pages. The extractor uses generic selectors and visible text, so some fields may be blank. The similarity score is a lightweight token-overlap score, not an AI model and not proof that two questions are equivalent.

## Project structure

```text
.
├── manifest.json
├── content.js
├── popup.html
├── popup.css
├── popup.js
└── README.md
```

## Roadmap

- [ ] Confirm selectors against multiple eLab challenge pages.
- [ ] Add better extraction for problem statements and mandatory keywords.
- [ ] Add stronger fuzzy matching and duplicate detection.
- [ ] Add tests for normalization and matching.
- [ ] Improve accessibility and popup UI.
- [ ] Restrict content scripts to the verified eLab domain once confirmed.

## Development

No build step is required. Edit the files, then click the reload icon for the extension on `chrome://extensions`.

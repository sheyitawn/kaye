# M1 progress

**Now:** plan approved 22 December 2026. Batch 1 built as a draft: app features, unit 1, Listen and its first episode. Waiting for feedback on unit 1.

## Done
- Text and contents of the books in `authoring/raw/m1/` (local only).
- Outline (`outline.mjs`), coverage ledger, figure plan, gap list with sources.
- App: equations, number answers, code blocks, draft switch, modules in pieces, `plot`, `block-diagram`.
- Unit 1, The autonomy loop: 6 lessons, 30 cards, 4 problems, 8 reading chunks. See [report.md](report.md).
- Listen: episode list, player, transcript, sleep timer, offline downloads, listening log. Episodes play as recordings; one without a recording is read by the device's own voices.
- Episode 1, Put a loop around it (12 min, recorded with computer-made voices).

## Next
1. Read Fossen's slides (section 3 of plan.md). Unit 2 needs chapter 2, unit 3 chapter 4, unit 12 most of the rest.
2. Units 2 to 16, one batch each, each with an episode.

## Unit status
| Unit | Lessons | Cards | Problems | Episode | Status |
| --- | --- | --- | --- | --- | --- |
| 1 The autonomy loop | 6 | 30 | 4 | recorded | draft |

## Page offsets (PDF page minus printed page)
Thrun 12 · Bishop 20 falling to 7 (blank pages are left out; see `BI_GAPS` in build-plan.mjs) · Lynch & Park 17 · Barfoot, first edition 16 · Labbe 1 · Feedback Systems numbers its pages by chapter (1-1 is PDF 14, 2-1 is PDF 42, 7-4 is PDF 235).

## Open questions
- Fossen's slides: no licence stated on the page, so treated like the books. Not downloaded or read yet.
- Barfoot: the lessons follow the second edition; map its section numbers when unit 7 is built.
- Signs in the *Feedback Systems* Ex. 5.18 correction: re-derive.
- *Probabilistic Robotics* errata page could not be read: cross-check equations.
- FloW images: no licence stated; access is by request to the authors.
- Current speed in the Lagos lagoon: no published figure found.

## To resume
Read this file and plan.md, then run `node authoring/m1/build-plan.mjs` to confirm the ledger is still complete, and `npm run validate`.

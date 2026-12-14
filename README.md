# GCC FP&A Studio

Cost anatomy and financial planning for Global Capability Centers (GCC), Global Business Services (GBS) and shared services. Covers India and UAE, seven operating models, nine function buckets, 14 cities and zones, and a five-year optimisation plan.

Runs fully in the browser. No server, no AI service, no data leaves the page.

## What it does

- Builds the cost of a centre bottom-up: people, facilities (including landscaping, cafeteria, transport), technology, management and admin, provider fees, one-time transition costs and tax.
- Compares seven operating models: captive, build-operate-transfer, assisted build-out, joint venture, managed service, hybrid, virtual GCC.
- Compares India and UAE side by side, and every city or zone inside each.
- Gives NPV, payback, IRR, peak investment, cost per FTE and savings against the onshore baseline.
- Runs Bear/Base/Bull, two sensitivity grids and a tornado.
- Exports an Excel model (live formulas, matches the app) and a 22-slide executive deck built from the results, including a "what this model does not do" slide.
- Reads a plain-English description or an uploaded Excel/CSV to set up the case.

## Setup assessment

A second view answers the questions a client asks before any costing: should we do this at all, in what legal form, where, with which people, in what order. It runs fixed rules on your inputs plus public research (Nasscom-Zinnov, Grant Thornton, KPMG, Deloitte, EY, JLL, Knight Frank, law-firm notes), every fact tagged to a source with its reliability. It covers a go or no-go verdict with tests, entity options and transfer pricing safe harbour, a city scorecard with your weights, a hiring plan with a pace test, leadership hiring, operating model choice, a transition roadmap and risks. It is rule-based and indicative, not legal or tax advice.

## How the numbers work

The model is written once as spreadsheet formulas. A small evaluator runs them in the browser and the Excel export writes the same formulas, so app and workbook agree. `npm test` runs a self-check.

## Run locally

```
npm install
npm run dev
```

## Publish

See `HOW_TO_PUBLISH.md`.

## Limits

Defaults are indicative market ranges. Replace them with your own quotes and data. It does not replace a tax opinion or a vendor quote. The full list is in the app (Method and limits) and in the deck.

## Inputs it reads
Excel (.xlsx .xlsm .xlsb .xls .ods), CSV/TSV, PDF with selectable-text tables, Word tables, JSON, HTML and pasted text. Title rows, merged headers, totals, hidden sheets, typos, decimal commas and employee rosters are handled, and every import is shown for review before it is applied. Scanned PDFs need OCR first.

## Compliance screen and limits
A rule-based screen marks each operating model suitable, use with care or not advised per function. It is not legal advice. Labour law, statutory costs and sector regulation are approximated by a few percentages; the app lists what is not modelled (Method tab, footer, Excel notes, deck).

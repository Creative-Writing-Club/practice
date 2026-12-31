# tools/ — measurement scripts for the IEEE Access evaluation

Every number in the manuscript's §6 traces to one of these, with a dated log.

| Script | Produces | Run where |
|---|---|---|
| `make-synthetic-wxr.mjs N > export.xml` | Synthetic WordPress WXR export of N posts (fixed seed) for importer validation (§6.4) | anywhere with Node 20+ |
| `axe-jsdom.mjs` | axe-core violation counts for the four reader pages in jsdom (§6.2, First Edition column only) | after `npm ci` |
| `measure-lighthouse.sh <system> <home> <section> <story>` | Lighthouse 12.8.2 desktop+mobile, 3 runs each, raw JSON per run (§6.2) | one machine, one network, Chrome installed; once per system |
| `lighthouse-table.mjs measurements/` | `measurements/table2.csv`, score medians per cell, and `measurements/table2b.csv`, the metric medians beneath them (LCP, FCP, TBT, Speed Index, TTI; ms) | after the runs |

Importer validation as run on 2026-11-11 (fresh clone of v1.1.0, Node 22.23.4):

    node tools/make-synthetic-wxr.mjs 500 > /tmp/synthetic-500.xml
    node setup/import-wxr.mjs /tmp/synthetic-500.xml --out /tmp/bundle-500.json
    # -> Imported 500 published stories; 350 with a featured image; skipped 10 unpublished,
    #    5 pages/other, 350 media entries; sections created: Reviews, Campus Life; 0.21 s wall clock
    # install as published snapshot:
    (echo "window.WL_PUBLISHED = "; cat /tmp/bundle-500.json; echo ";") > site/published-content.js
    node setup/build-stories.mjs        # -> 500 story pages written
    NODE_OPTIONS=--max-old-space-size=8192 node tests/run.mjs pages content tags wxr   # pass
    git checkout site/published-content.js site/story-url.js && git clean -f site/stories

Full suite against the same archive, as run on 2026-12-27 (Node 22.23.5, 2 cores,
7 GB), without touching the checkout — the published file is the bundle wrapped in
the editor's `published-content.js` header, loaded through `FE_PUBLISHED`:

    { printf '%s\n' "// ====" "//  PUBLISHED CONTENT — exported from the editor's Publish panel." "// ===="; \
      printf 'window.WL_PUBLISHED = '; cat /tmp/bundle-500.json; printf ';\n'; } > /tmp/published-500.js
    FE_ISOLATE_JSON=measurements/suite-archive-500.json \
      FE_PUBLISHED=/tmp/published-500.js node tests/run.mjs --isolate
    FE_ISOLATE_JSON=measurements/suite-placeholder.json node tests/run.mjs --isolate   # the same, shipped placeholder

`measurements/suite-archive-500.json` and `suite-placeholder.json` hold the per-suite
status, check count, wall time and peak RSS from those two runs.

## Dec. 28, 2026 checks

- `two-editor-samekey.mjs` — two simulated editors each add a different article
  and push to a fake shared store that replaces whole keys, as the Worker does.
  Result (`measurements/two-editor-samekey.json`): the first editor's article is
  lost, because every custom article lives in the one `wl_articles_custom` key.
  Fixed afterwards by a three-way merge (`setup/worker/merge.js`, `site/sync.js`);
  `measurements/two-editor-samekey-after-fix.json` is the same script after the fix.
- `storage-limit.py` — loads the site in headless Chrome (Playwright) with
  synthetic snapshots of 500 to 4,000 stories (`make-synthetic-wxr.mjs N`, then
  `import-wxr.mjs`, wrapped as `window.WL_PUBLISHED = ...;` in `pubN.js`) and
  records what reached `localStorage`, plus when the opening animation was
  removed. Result (`measurements/storage-limit.json`, Chrome 159): 2,500 stories
  apply, 3,000 fail with a quota error and readers see only the shipped stories.
  Paths at the top of the script point at a checkout of the site to serve.

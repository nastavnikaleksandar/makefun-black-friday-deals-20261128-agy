# makefun-black-friday-deals-20261128-agy

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/c/black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/nastavnikaleksandar/makefun-black-friday-deals-20261128-agy/rank.svg)](https://make.fun/c/black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/nastavnikaleksandar/makefun-black-friday-deals-20261128-agy/reward.svg)](https://make.fun/c/black-friday-deal-finder-01)

A fast, static, dependency-free Black Friday deal finder. It lists 17 verified
2026 Black Friday deals, each with its store, sale and regular price, the
discount, the time it was checked, a short evidence quote, and links to both the
store and the source article. Search and filters (category, store, minimum
discount) and sorting run entirely in the browser; nothing loads over the
network at runtime.

## Run it

The site is the `app/` folder: plain HTML, CSS and ES modules with no build step.

```sh
node serve.ts            # serves app/ on http://localhost:8080
# or: node serve.ts --port 8788
```

Then open the printed address. (Requires Node 22.18+; on this machine use
`/tmp/node26/bin/node serve.ts --port 8788`.)

## Features

- **Search** across deal title, store and category; the typed text is preserved
  while you type and across navigation to a deal and back.
- **Filters** for category, store and minimum discount that combine (AND).
- **Sort** by biggest discount, lowest/highest price, or newest check.
- **Detail view** for each deal with the full evidence quote, the store link and
  the CNET source link.
- **Responsive** layout: a multi-column grid on desktop, a single column on
  phones.

## Data and provenance

All 17 deals come from CNET's dated roundup,
<https://www.cnet.com/deals/best-black-friday-deals-2026/> (published
2026-11-28). Each record in `app/data.js` stores the sale price, the regular
("original") price, the retailer, the product URL and a short evidence quote
taken from that article. Prices are recorded as shown in the article at the
check time in `checkedAt`; they can change at the store.

## Tests

```sh
node --test tests/
```

`tests/data.test.mjs` checks that every deal has the required fields, that the
sale price is below the regular price, that the stored discount matches the two
prices, and that every source is the dated CNET roundup.

## License

MIT — see `LICENSE`.
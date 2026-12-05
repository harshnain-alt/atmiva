# Product photography

Drop final product photos here, then list them in each product's `images`
array in `src/lib/catalog.ts` and re-run `npm run db:seed`.

Suggested naming: `<slug>-01.jpg`, e.g. `volcano-diffuser-01.jpg`.

Until a product has entries in `images`, every slot renders the labelled
placeholder artwork from `src/components/product-visual.tsx` at the correct
aspect ratio — nothing breaks, and nothing pretends to be a real photo.

| File | Ratio | Shot |
| --- | --- | --- |
| `<slug>-01` | 4:5 | Packshot — product against a plain cream sweep |
| `<slug>-02` | 4:5 | Detail — ember core, wood grain or base material, close up |
| `<slug>-03` | 4:5 | In room — on a hostel desk or nightstand, mist visible |

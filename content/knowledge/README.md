# Knowledge base source files

Every `.md` file in this folder (except this README) is chunked, embedded and
pushed into Pinecone by `npm run kb:ingest`, and becomes something the chatbot
can answer from.

## The review gate

**A file containing the string `NEEDS-REVIEW` is skipped entirely by the ingest
script**, and the script prints which files it skipped.

That is deliberate. The starter files ship with placeholders wherever the answer
depends on how Atmiva actually operates — dispatch times, return windows,
warranty terms. Nobody can invent those, and a support bot that confidently
recites a made-up return policy is worse than no bot at all.

So for each file: replace every `PLACEHOLDER` with the real answer, delete the
`NEEDS-REVIEW` line at the top, and re-run the ingest. Until then the bot says
it doesn't know and points the customer at WhatsApp, which is the correct
behaviour.

## What's here

| File | Status on delivery |
|---|---|
| `shipping-and-delivery.md` | Needs your answers |
| `returns-and-warranty.md` | Needs your answers |
| `using-your-diffuser.md` | Ready — generic ultrasonic-diffuser care, nothing model-specific invented |
| `hostels-pgs-and-shared-rooms.md` | Ready — the positioning argument, no unverifiable claims |

Product knowledge is **not** in this folder. It is pulled live from your
storefront's own `/products.json` at ingest time, so the bot answers product
questions in your own words rather than mine.

## Writing style

Write these as answers, not as marketing copy. Retrieval matches a customer's
question against this text, so phrasing that mirrors how people actually ask
("can I use this in a hostel", "how long does one fill last") retrieves far
better than a headline does. Short paragraphs chunk better than long ones.

Prices do not belong here. They are read live on every request, so a price
written into this folder would only go stale and contradict the live one.

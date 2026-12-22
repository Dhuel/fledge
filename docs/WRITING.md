# Writing checklist

Every commit that changes text a person will read goes through two checks. The first is automatic. The second is done by whoever is making the commit.

## 1. Automatic check

`scripts/check-text.mjs` runs before each commit. It reads Markdown, plain text and the visible text of HTML pages, and stops the commit when the changed text has any of these:

- A sentence longer than 30 words.
- A long dash. Use a comma, a colon, or two sentences.
- Filler or sales words, such as "seamless", "robust", "leverage" or "utilize".
- Unfinished text, such as "TODO", "TBD" or "lorem ipsum".
- A repeated word, such as "the the".
- A first-person statement about the author. Describe the product, or speak to the reader.
- British spelling. This repository uses American spelling.

Run it by hand on every text file with `node scripts/check-text.mjs --all`.

Turn the check on once after cloning:

```
git config core.hooksPath .githooks
```

## 2. Accuracy and tone

A script cannot tell whether a sentence is true. Before committing, read the changed text and confirm each point.

- [ ] Every statement about what Fledge does is true today, or says plainly that it is planned.
- [ ] Every status, number and name was checked against its source, not written from memory.
- [ ] The README still describes the project as it is after this change. Its status table is checked automatically. Its other sections are read by hand.
- [ ] Nothing says a feature is live, released or in production without the owner's word.
- [ ] No real person's name, account, amount or address appears. No invented person or figure appears either: a drawing marks where a real value goes.
- [ ] A new reader would understand it without knowing the project's internal terms.
- [ ] It reads as friendly and professional: plain words, short sentences, no slogans.
- [ ] It is about the product and the reader, not about the author. No statement praises the project or the person behind it.

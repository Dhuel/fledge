# 01 Design

Design is the first stage. Nothing is built until its design is agreed here.

## What is in this folder

| File | What it is |
|---|---|
| [`index.html`](index.html) | The design hub. It summarizes every decision with its status and links to each record. |
| [`brand/`](brand/) | Records for the name, the logo mark and the colors. |
| [`foundations/`](foundations/) | Records for the database and for how services are built. |
| [`screens/`](screens/) | One record per screen, numbered in the order a person meets them. |
| [`process/`](process/) | Records for the development stages, the sprints and how design work is done. |
| [`repository.html`](repository.html) | What is in the repository and where each feature stands, built from the repository itself. |
| [`design.css`](design.css) | The styles the hub and every record share. |

The pages are built by [`scripts/design/build_site.py`](../scripts/design/build_site.py) from the records in [`00_Process`](../00_Process/) and the sources beside the script. They are never edited by hand. Rebuild them with `npm run build:design`.

Each record holds the mockups, the options considered, the decision and its reason, what depends on it, and how it changed along the way. A later change of mind starts from that record.

## What "ready" means

A feature leaves Design when all of these are confirmed:

- [ ] The mockup is agreed.
- [ ] Every open question about it has an answer.
- [ ] The standards it must meet are listed.
- [ ] Who may see and change it is defined.
- [ ] How its data is stored is defined.
- [ ] Its page is checked at desktop and phone widths.

The owner's approval is the seventh and last step. Each step is recorded in [`00_Process/features.json`](../00_Process/features.json), and a feature cannot move on until all seven are marked complete.

## Why the folders are numbered

The number is the order the work happens in. Folders sort by name, so numbering them keeps the stages in sequence wherever the repository is viewed. The leading zero keeps that order correct past stage nine.

It also makes progress easy to read. A feature whose records reach `01_Design` has been designed. One whose records reach a later folder has passed every stage before it.

## The gallery

[`gallery.html`](gallery.html) shows each built screen beside its drawing, at 1440 and 390 pixels, with a list of what is the same and what differs. Its pictures and its record are in [`gallery`](gallery/).

Take the pictures again after the app or a drawing changes:

```
npm run build
npm run gallery:capture
npm run build:design
```

`npm run check:gallery` fails when a built screen has no comparison, when a picture is older than the app or its drawing, or when a difference has no call. A call is written in [`gallery/calls.json`](gallery/calls.json) as `bug` or `mockup`, with a note.

# 📜 Understanding the Constitution

[![Latest release](https://img.shields.io/github/v/release/jackindisguise/understanding-the-constitution)](https://github.com/jackindisguise/understanding-the-constitution/releases/latest)
![Notes](https://img.shields.io/static/v1?label=notes&message=139&color=brightgreen) ![Cards](https://img.shields.io/static/v1?label=cards&message=278&color=orange)
[![AnkiWeb](https://img.shields.io/static/v1?label=AnkiWeb&message=Shared%20deck&color=0a6cff)](https://ankiweb.net/shared/info/2006476325) ![Node](https://img.shields.io/static/v1?label=node&message=%E2%89%A522.12&color=339933)

**An Anki deck for learning what each clause of the United States Constitution does, in plain English.**
This project holds everything needed to generate the deck's data and package.

---

## See also

### Memorizing the Constitution
The companion deck for learning the exact wording, one blank at a time.

[![Latest release](https://img.shields.io/github/v/release/jackindisguise/memorizing-the-constitution)](https://github.com/jackindisguise/memorizing-the-constitution/releases/latest) [![AnkiWeb](https://img.shields.io/static/v1?label=AnkiWeb&message=Shared%20deck&color=0a6cff)](https://ankiweb.net/shared/info/264697221) [![Source](https://img.shields.io/static/v1?label=source&message=GitHub&logo=github&color=181717)](https://github.com/jackindisguise/memorizing-the-constitution)

---

## The deck

- **Covers:** the Preamble, Articles I–VII and all 27 amendments.
- **Notes:** one *Constitution Clause w/ Section* note per clause, 139 in all, in the order they appear in the document.
- **Cards:** two per note, 278 in all:

| Card | Front | Back |
|---|---|---|
| Clause to Summary | the clause's reference and short title | adds the plain-English summary |
| Summary to Clause | the summary alone | adds the reference and then the title, below the summary |

- **Extra box:** where there is something to add, the back also shows the section's name, an amendment's ratification date and how a later amendment changed the clause. The clause's own wording is not on the cards.
- **Sub-decks:**

| Sub-deck | Notes | Cards |
|---|---:|---:|
| 00. Preamble | 1 | 2 |
| 01. Article I - Legislative Branch | 53 | 106 |
| 02. Article II - Executive Branch | 13 | 26 |
| 03. Article III - Judicial Branch | 6 | 12 |
| 04. Article IV - The States | 7 | 14 |
| 05. Article V - Amendments | 1 | 2 |
| 06. Article VI - Supremacy and Oaths | 3 | 6 |
| 07. Article VII - Ratification | 1 | 2 |
| 08. Amendments (one sub-deck per amendment, 27 in all) | 54 | 108 |

---

## Examples

Screenshots rendered from the card templates with `npm run examples`, inside a mock Anki window and phone screen.

### Desktop

**Clause to Summary** (Article I, Section 8, Clause 3): what does this clause do?

<img src="docs/images/clause-to-summary.png" alt="A Clause to Summary card: front and back" width="100%">

**Summary to Clause**, the same note the other way round: which clause is this?

<img src="docs/images/summary-to-clause.png" alt="A Summary to Clause card: front and back" width="100%">

**An amendment** (Amendment I): the *Extra* box gives the date it was ratified.

<img src="docs/images/amendment.png" alt="An amendment card: front and back" width="100%">

**A clause changed by an amendment** (Article I, Section 3, Clause 1): the *Extra* box says what changed.

<img src="docs/images/amended.png" alt="A clause with a later amendment: front and back" width="100%">

### Phone

<table>
<tr><td align="center">Clause to Summary</td><td align="center">Summary to Clause</td></tr>
<tr><td><img src="docs/images/phone-clause.png" alt="A Clause to Summary card on a phone: front and back" width="420"></td><td><img src="docs/images/phone-amended.png" alt="A Summary to Clause card on a phone: front and back" width="420"></td></tr>
</table>

---

## What this project does

- **Parses the text:** splits the National Archives transcriptions into articles, amendments, sections and clauses (`data/sections.json`), and checks the section counts.
- **Builds the records:** pairs each clause's reference with its title and summary into `data/records.json`. The build fails if a section's summaries do not match its clauses.
- **Writes the note file:** an Anki-importable CSV, `build/notes.csv`, with one row per clause.
- **Builds the package:** bundles the notes and card templates into an `.apkg`, with a description on each deck.
- **Makes example images:** renders card screenshots into `docs/images/`.
- **Looks up the reference:** pulls the opening of each article clause's essay in the *Constitution Annotated*, to read beside the summaries.

---

## Layout

- `scripts/`: the build pipeline (run everything from the package root).
- `data/`: inputs and derived data. The source pages are in `data/raw/`; `summaries.json` holds the titles, summaries and notes; then `sections.json`, `records.json`, `conan-overviews.json` and `deck-descriptions.json`.
- `templates/`: the card templates (`clause-to-summary/` and `summary-to-clause/`) and `style.css`.
- `docs/`: the AnkiWeb page (`ankiweb.md`) and the example images.
- `build/`: generated output, including `notes.csv` and the `.apkg`.

---

## Usage

Requires Node.js 22.12 or newer.

```
npm install
```

### Build the deck

```
npm run build
npm run apkg
```

The first writes `data/records.json` and `build/notes.csv`. The second writes `build/understanding-the-constitution-<version>.apkg`, ready to import into Anki, and adds the deck descriptions.

### Edit the summaries

`data/summaries.json` has one entry per section, holding the section's name and, for each clause in order, a `title`, a `summary` and optionally `notes` on later changes. Edit it, then rebuild.

The memorizing deck uses the same titles and notes. After changing them, run `npm run meta` there to copy them over.

### Re-read the source text

```
npm run parse
```

Rebuilds `data/sections.json` from the cached pages in `data/raw/`.

### Consult the Constitution Annotated

Only needed to refresh `data/conan-overviews.json`; building the deck does not use it. Download the [2022 edition (PDF)](https://www.govinfo.gov/content/pkg/GPO-CONAN-2022/pdf/GPO-CONAN-2022.pdf) into `data/raw/`, then, with `pdftotext` installed:

```
pdftotext -layout data/raw/GPO-CONAN-2022.pdf data/raw/conan.txt
node scripts/extract-conan.js
```

It covers the articles, not the Preamble or the amendments.

### Example images

```
npm run examples
```

Writes the screenshots into `docs/images/`. It needs Edge or Chrome, and `data/records.json` from `npm run build`. The cards shown are listed in `EXAMPLES` in `scripts/build-examples.js`.

---

## Dependencies

- `anki-apkg-export`: writes the `.apkg` package (custom note type, decks and tags).
- `jszip` and `sql.js`: edit the finished package to add the deck descriptions.

---

## Data sources

- **Text:** National Archives transcriptions of [the Constitution](https://www.archives.gov/founding-docs/constitution-transcript), [the Bill of Rights](https://www.archives.gov/founding-docs/bill-of-rights-transcript) and [Amendments 11–27](https://www.archives.gov/founding-docs/amendments-11-27). Used to split the document into clauses; the wording itself is not on the cards.
- **Reference:** [Constitution Annotated](https://constitution.congress.gov/), Congressional Research Service (2022 edition from GovInfo), consulted for the articles.
- **Titles, summaries and notes:** drafted for this deck with AI assistance; those for the amendments were written from the amendment text. They are study aids, not official text and not legal advice.

---

## Releases

`.github/workflows/release.yml` automates releases with [release-please](https://github.com/googleapis/release-please) once the project is on GitHub:

1. Commit to `main` with [conventional commit](https://www.conventionalcommits.org) titles (`feat:`, `fix:`, `docs:` and so on).
2. release-please keeps a release pull request open that bumps the version in `package.json` and the version badge in `docs/ankiweb.md`, and updates `CHANGELOG.md`.
3. Merging that pull request creates the GitHub release and the `v<version>` tag. The workflow then builds the deck and attaches the `.apkg` to the release.

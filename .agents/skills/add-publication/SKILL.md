---
name: add-publication
description: >-
  Standardized workflow for adding a new book / publication to the Edition Atlantis
  Astro website. Use whenever the user provides book text, metadata, cover/back images,
  or downloads to publish a new title (or create a matching author profile).
---

# Add New Publication – Edition Atlantis Standard Workflow

Follow this exact procedure whenever adding a new book to `c:\Users\merli\projects\edition-atlantis` so every detail page, translation, image, and bibliographic entry matches the rest of the catalog.

---

## 1. Slug & File Naming

- Derive a clean lowercase ASCII slug from the title (max ~50 chars, matching existing filenames in `src/content/publications/`):
  - No accents/umlauts (`é -> e`, `ä -> a`, `ü -> u`, `ö -> o`, `ç -> c`, `œ -> oe`), hyphens `-` between words, no trailing punctuation.
- Target files:
  - Content: `src/content/publications/<slug>.md`
  - Front cover: `public/images/publications/<slug>.jpg` (keep original extension if `.png`/`.webp`, update frontmatter accordingly)
  - Back cover (if provided): `public/images/publications/<slug>_back.jpg`
  - Downloads (if provided): `public/downloads/<clean-filename>.pdf` (use clean human-readable `label` without `.pdf` or "cliquer ici"!).

---

## 2. Author Check (`src/content/authors/`)

- Check if the author (and any `coAuthors`) already exist in `src/content/authors/<author-slug>.json`.
- If a new author is needed, create `src/content/authors/<author-slug>.json` with 2-space indentation:
  ```json
  {
    "name": "Vorname Nachname",
    "bio": {
      "de": { "text": "...", "machineTranslated": false },
      "en": { "text": "...", "machineTranslated": true },
      "fr": { "text": "...", "machineTranslated": true }
    },
    "photo": "/images/authors/<author-slug>.jpg"
  }
  ```
- Place any provided author photo in `public/images/authors/<author-slug>.jpg` (or use `""` if none).

---

## 3. Bibliographic Metadata & DNB Lookup

- Populate all frontmatter fields in this exact key order:
  ```yaml
  ---
  title: ...
  author: <author-slug>
  coAuthors: null # or list of author slugs
  language: fr # 'de' | 'en' | 'fr' or array like ['fr', 'de']
  category: Collection France-Algérie # or 'Deutsche Übersetzungen', 'Langue française', 'Other', or null
  publicationDate: YYYY-MM-DD
  isbn10: '...' # string (quote numeric ISBNs so YAML keeps them as strings!)
  isbn13: '...'
  pageCount: 200
  binding: softcover # 'softcover' | 'hardcover' | 'calendar' | 'brochure' | 'pdf'
  format: 21 cm (~A5) # e.g. '21 cm (~A5)', '30 × 21 cm (A4)', '42 × 30 cm (A3)', '31 cm'
  weight: 350 # weight in grams (number) or null
  price: 22
  cover: /images/publications/<slug>.jpg
  back: /images/publications/<slug>_back.jpg # or null
  description:
    de:
      text: |-
        ...
      machineTranslated: true
    en:
      text: |-
        ...
      machineTranslated: true
    fr:
      text: |-
        ...
      machineTranslated: false
  downloads: null # or list of { label, file }
  ---
  ```
- If `isbn13` is given and `pageCount`, `binding`, `format`, or `weight` are missing, query the official **DNB SRU API** (`https://services.dnb.de/sru/dnb?version=1.1&operation=searchRetrieve&query=NUM%3D<isbn13>&recordSchema=MARC21-xml`) to fill missing bibliographic data.
- **Canonical `binding` values** (automatically localized in DE/EN/FR on the detail page):
  - `softcover` → Broschur / Paperback / Broché
  - `hardcover` → Festeinband / Hardcover / Relié
  - `calendar` → Kalender / Calendar / Calendrier
  - `brochure` → Faltbroschüre (Karton) / Cardstock brochure / Brochure cartonnée
  - `pdf` → Digital (PDF) / Digital (PDF) / Numérique (PDF)

---

## 4. Description Formatting Standard (DE / EN / FR)

Every publication MUST have all three languages in the order `de`, `en`, `fr`, using YAML literal block scalar `|-` (6-space indentation) and **identical structure across all three languages**:

- **Subheadings:** Use `### Heading` in normal sentence/title case (NEVER ALL-CAPS, NEVER `**bold-only**` paragraphs, NEVER unformatted single-line headings).
- **Editorial credit lines** (e.g. `*Vorwort von Boualem Sansal*`, `*Zweisprachige Ausgabe: Französisch–Deutsch.*`): Use `*...*` on its own paragraph.
- **Quotes, epigraphs, excerpts, poems, dialogues:** Use Markdown blockquotes (`> ...`) with `>` on blank separator lines between multi-paragraph quotes, and two trailing spaces (`  `) for intentional verse line breaks.
- **Lists:** Use `- ` (unordered) or `1. ` (ordered) with **NO blank lines between list items** (the custom parser in `src/utils/markdown.ts` closes `<ul>`/`<ol>` on blank lines).
- **Paragraph parity:** Keep the same number of paragraphs, headings, lists, and blockquotes across `de`, `en`, and `fr`.
- **No outdated clutter:** Do not include temporary shipping offers, past "coming soon" dates, or raw `.pdf` filenames in download labels.

---

## 5. Translation & `machineTranslated` Flag Rules

- Set `machineTranslated: false` for:
  - The original language text provided by the user/publisher.
  - Any language version explicitly translated by hand by the user/publisher.
- Set `machineTranslated: true` for every language version translated by AI/machine.
- **Proofreading & nuance standards** for AI translations:
  - Never translate figurative metaphors literally (e.g. FR *naufrage* = *Katastrophe / Untergang*, NOT *Schiffbruch*; *disparition* = *Tod / passing*, NOT *Verschwinden*; *pathétique* = *ergreifend / poignant*, NOT *pathetisch / pathetic*; *sensible* = *einfühlsam / sensitive*; *bouleversant* = *erschütternd / tief bewegend*).
  - Use accurate Franco-Algerian & art-historical terms (*Métropole* → *französisches Mutterland* / *mainland France*; *bled* → *Landesinnere / Hinterland*; *éditeur* → *Verleger* vs. *Herausgeber*; *Stuhlwangen* → *jouées de bancs* / *carved pew ends*).
  - Respect French typography (spaces before `:`, `;`, `?`, `!`, proper apostrophes `’` / `'`, accents on uppercase `À`, `É`, `È`, `Ê`, ligatures `œ`).
  - Keep untranslated book titles in their original language.

---

## 6. Image Optimization (Mandatory!)

After copying cover, back cover, or author images into `public/images/publications/` or `public/images/authors/`, ALWAYS run:
```powershell
npm run optimize-images
```
This incrementally generates:
- `public/images/publications/thumbs/<slug>.webp` (480 px, ~15–35 KB for cards, search, watchlist, switcher thumbs)
- `public/images/publications/detail/<slug>.webp` (1400 px, ~80–160 KB for detail view & lightbox)
- `public/images/authors/thumbs/<author-slug>.webp` (320 px, ~10–20 KB for avatars)

---

## 7. Verification (Mandatory!)

Before finishing, run:
```powershell
$env:ASTRO_TELEMETRY_DISABLED='1'; npm run check; if ($LASTEXITCODE -eq 0) { npm run build }
```
Confirm:
- `astro check`: **0 errors, 0 warnings**
- `astro build`: completes cleanly and generates `/de/publications/<slug>/`, `/en/publications/<slug>/`, `/fr/publications/<slug>/`, and `/isbn/<isbn>/` routes.

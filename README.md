# Angel Chien Insights V3 | Markdown-driven publishing

20261214
This is an **upgrade module**, not a replacement for the existing V4 root `index.html`. Preserve all existing portrait, financial-impact, translation, and contact changes.

## Install into `pinchien/personal`

1. Back up the current repository.
2. Copy `insights/index.html`, `assets/insights.js`, `assets/insights.css`, `scripts/build_insights.py`, and `content/` into the corresponding paths in the repository root.
3. Replace **only** `.github/workflows/deploy.yml` with the included workflow. It adds the Python build step and full Git history. Keep only this one active Pages workflow. Do not delete other unrelated site assets.
4. Existing `assets/insights-bridge.js` and the existing root `index.html` may remain unchanged. They already link to `/personal/insights/`.
5. Commit all changes to `main` and verify Actions > Deploy V4 website to GitHub Pages is green.
6. Check `/personal/insights/?lang=zh#/transformation/` and `/personal/insights/?lang=zh#/transformation/technology-delivery`.

## How to publish a new article: upload Markdown only

1. Copy `ARTICLE_TEMPLATE.md.example` into `content/<topic>/<slug>.zh.md` and optionally an English `<slug>.en.md`.
2. Set `id` to the same slug in both languages; use a unique numeric `code`, `topic`, `lang`, `title`, `summary`, `author`, and `status`.
3. Put all article body content **below the second `---`**. Supported syntax: `#` headings, `##` headings, paragraphs, `-` lists, `**bold**`, `*italic*`.
4. Commit the new MD file(s) to `main`. GitHub Actions automatically scans `content/**/*.md`, generates `data/insights-manifest.json`, and publishes the updated list and article detail route. No need to edit `insights.js` or manually add HTML pages.
5. Keep `status: draft` for unpublished articles. For publication set `status: published` and a real `published_at: YYYY-MM-DD` after review. Do not claim publication dates or views for drafts.

## Ordering and dates

- Sort priority: **numeric code descending**, then **first Git commit date for the MD file descending**. This is lexicographic sorting by date only when code ties.
- The displayed **upload date** comes from the first Git commit adding that Markdown file, using `git log --follow --diff-filter=A`. GitHub checkout uses `fetch-depth: 0` to make this available.
- Editing an existing MD file does **not** change its upload date. For an editorial updated date, a future field can be added.
- If building locally outside a Git repository, `uploaded_at: YYYY-MM-DD` can be specified manually; otherwise the date is left blank rather than invented.
- The **publication date** is a separate field and only shown when `status: published`.
- Page views remain **Not available** until a real analytics source is integrated.

## Existing URL compatibility

The original `#/transformation/technology-delivery` route continues to work. New articles use `#/topic/id`. This is automatic routing rather than physical per-article HTML files. Independent crawlable HTML pages can be generated in a later SEO upgrade.

## Privacy

Do not put confidential employer/client project details or unpublished sensitive financial calculations into Markdown files in a public GitHub repository, even if status is `draft`. **Draft files in a public repository are public.** Use a private review process before committing.

## Acceptance tests

- [ ] Four topics visible in both languages.
- [ ] Transformation article list shows code, upload date, status, and no invented view counts.
- [ ] Article list sorted by larger code first, then later upload date for ties.
- [ ] Existing technology-delivery URL shows full Chinese/English article from MD.
- [ ] Article detail shows actual upload date, but no fake publication date for drafts.
- [ ] Add a test MD with larger code, commit and verify it appears first automatically.
- [ ] Original V4 homepage, portrait, finance add-on and contact links still work.


#ANGEL CHIEN V4 - INSIGHTS V2 MODULE

20261214
This is a SAFE ADD-ON to the current live V4. It does not replace index.html, portrait, finance add-on, LinkedIn/Email, or translations.

FILES IN ZIP:
  insights/index.html
  assets/insights.css
  assets/insights.js
  assets/insights-bridge.js

HOW TO INSTALL IN GITHUB (pinchien/personal):
1. Download and unzip the package.
2. Upload the entire `insights` folder so its file path is exactly `insights/index.html`.
3. Upload the three files inside `assets` to the EXISTING root `assets` folder. Do not nest a second assets folder.
4. Open the existing root `index.html` in GitHub and click Edit.
5. Immediately BEFORE the final `</body>` tag add the following line exactly ONCE:
   <script src="assets/insights-bridge.js" defer></script>
6. Commit to main; confirm ONLY the static deploy.yml workflow publishes to GitHub Pages.
7. Verify https://pinchien.github.io/personal/insights/ and then click Insights in the V4 menu, and the 4 homepage cards.
8. Test 4 topic cards -> article list -> draft preview (first article only) -> back; EN/Traditional Chinese; phone layout.

CONTENT STATUS:
- 9 proposed article titles, grouped under four themes.
- ONE bilingual editorial sample draft preview is included; it is NOT published.
- Other articles are planned only and do not have fake full text or publication dates.
- Views are displayed as 'Not available'. No fictitious analytics values.
- No GA4 or analytics integration has been added. GitHub Pages alone does not count article views.

FUTURE EDITING:
- In assets/insights.js, edit `articles` array to add approved article text in bodyEn/bodyZh.
- For actual publication set status:'published' and published:'YYYY-MM-DD' only after review and approval.
- For SEO, later migrate final articles to independent HTML paths with canonical URLs. Current hash routes are a practical initial static module.
- Do not publish confidential employer/client project details.


# Angel Chien Executive Website V4

20261210
A responsive bilingual (English / Traditional Chinese) executive portfolio with measured operational impact, team leadership, global collaboration, career CV, credentials and editorial content.

## Deploy to existing GitHub Pages: pinchien/personal

1. **Back up V3:** In GitHub, use Code > Download ZIP, or make a backup branch before replacing anything.
2. Extract the V4 ZIP. The repository root should contain `index.html`, `assets/architecture.png`, `.github/workflows/deploy.yml`, and this `README.md`.
3. Replace the existing root `index.html` with the new one. Upload `assets/architecture.png` to the same relative path, replacing the old file.
4. Replace `.github/workflows/deploy.yml` with the included static deployment workflow. **Delete/disable any second GitHub Pages deployment workflow** so old and new builds do not overwrite one another.
5. Commit the changes to `main`. In Settings > Pages choose GitHub Actions.
6. Open Actions > Deploy V4 website to GitHub Pages. Confirm the deploy job is green.
7. Visit https://pinchien.github.io/personal/ and hard refresh (Ctrl+Shift+R).

This site is static HTML/CSS/JavaScript; it does not require Node, npm, Vite or React build steps. All links to the architecture image are relative and work under the `/personal/` path.

## Acceptance checklist

### Deployment
- [ ] Repository root contains `index.html` and `assets/architecture.png`.
- [ ] Exactly one active GitHub Pages workflow; Settings > Pages Source is GitHub Actions.
- [ ] Latest workflow completes successfully and the `/personal/` URL loads without a blank screen.
- [ ] Hero architecture image displays; no missing asset errors.

### Content and disclosure
- [ ] Current title does not imply Director is the present job title.
- [ ] The four measured improvements are 70%, 80%, 70%, 10-30%, with measurement boundaries explained.
- [ ] AI document comparison explicitly excludes manual review, validation and approval.
- [ ] PMIS 80% is processing time, not communication gap reduction.
- [ ] Testing improvement applies to selected workflows, not all projects.
- [ ] Wistron ITS 8 and TeamT5 6 are described as separate direct teams.
- [ ] Global collaboration countries match the confirmed company-by-company list.
- [ ] No client closeout case studies, client names, confidential project details, or NT$30M budget figure are published.
- [ ] CV employment dates and credential categories are correct.
- [ ] Articles are marked planned, not falsely presented as published.

### Functional and visual
- [ ] Switch EN / Traditional Chinese and verify every page.
- [ ] Test all nine navigation views on desktop and phone.
- [ ] Open each of the four impact detail dialogs; close with X, Escape and backdrop.
- [ ] Click career timeline entries and credential category filters.
- [ ] Open Coursera verification links.
- [ ] Check responsive layout at 375px, 768px and desktop widths.
- [ ] Confirm focus visibility and readable contrast.

### Required before public promotion
- [ ] Replace the clearly labeled AC portrait placeholder with an approved real portrait.
- [ ] Replace the nonfunctional contact recipient placeholder with an approved public email or secure form service; the current mailto form has no recipient.
- [ ] Add a verified LinkedIn URL if desired.
- [ ] Check credentials' latest validity with issuers and verify all external URLs.
- [ ] Review all text for employer/client disclosure permissions.

## Editing
All text is contained in the `D`, `jobs`, `countries` and `certs` objects inside `index.html`. Site colors and layout are in its `<style>` section. Architecture artwork is AI-generated. No private certificates or personal IDs are embedded.


# Angel Chien Executive Website V2

20261210
This is a standalone static HTML/CSS/JavaScript site. No npm installation or build step is needed.

## Publish to existing GitHub Pages repository (`personal`)
1. Download and extract this ZIP.
2. In the `personal` repository, replace the old `index.html` and `.github/workflows/deploy.yml` with the versions in this package. Add the `assets/architecture.png` image.
3. IMPORTANT: Remove the old Vite workflow if it is stored under a different filename. Keep only one GitHub Pages deployment workflow to avoid conflicting deployments.
4. Commit to `main`. In Settings > Pages choose GitHub Actions.
5. Open https://pinchien.github.io/personal/ after the workflow succeeds and refresh.

Do not upload the enclosing folder as a folder; files must be in repository root.

## Before public promotion
- Replace the AC portrait placeholder with an approved real portrait.
- The contact form opens a mail client without a prefilled recipient. Configure a verified public email or secure form service.
- Case-study details are placeholders pending approval; do not disclose confidential client or employer information.
- Articles are labeled planned, not published.
- This site is one HTML application with seven navigable views, bilingual text, interactive timeline, project filters and case-study dialogs.
- The included architectural illustration is AI-generated.


# Angel Chien | Executive Personal Brand Website

20261209
Responsive bilingual (English / Traditional Chinese) executive personal branding website built with React, TypeScript, Tailwind CSS, and Vite.

## Local development

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open the local URL shown by Vite.

## Production build

```bash
npm run build
npm run preview
```

The compiled static site is in `dist/`.

## Publish to GitHub Pages

1. Create a GitHub repository and upload the **contents of this folder**.
2. In the repository, go to **Settings > Pages > Build and deployment**, choose **GitHub Actions**.
3. The included workflow will deploy on each push to `main`.
4. The website URL will appear in the GitHub Pages settings after the workflow completes.

The Vite `base: './'` configuration supports repository subpaths.

## Content and publication notes

- The portrait is intentionally a placeholder. Replace it with an authentic approved photo in `src/main.tsx`.
- The architecture illustration is AI-generated for this design.
- Project case studies contain editorial summaries and disclosure-safe placeholders, not invented client outcomes.
- Insight articles are clearly marked as planned, not published.
- The contact form uses `mailto:` and does **not** store or transmit form data to a backend. It requires a configured email application. Configure a verified public contact address or a secure form service before launch.
- Do not publish private project, employer, or client information without approval.
- Navigation and language selection are client-side; all seven sections/pages are implemented as views in one static application.
- Add a verified LinkedIn URL and real executive profile only after approval.

## Edit content

Bilingual text, projects, milestones, and insight topics are editable in the `data` object in `src/main.tsx`. Colors and fonts are in `tailwind.config.js` and `src/index.css`.

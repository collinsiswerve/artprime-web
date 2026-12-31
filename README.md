# Art Prime Interiors

This is the website for Art Prime Interiors in Nairobi. I keep the shop easy to browse and use the Studio to showcase our interior design work. I manage the shop in Supabase and the Studio portfolio in Google Sheets.

- [Browse the shop](https://collinsiswerve.github.io/artprime-web/#collections)
- [Explore the Studio portfolio](https://collinsiswerve.github.io/artprime-web/studio.html)
- [Manage the shop in Supabase](https://supabase.com/dashboard/project/xxxmotwbszecciioiljx/editor)
- [Open the Studio workbook](https://docs.google.com/spreadsheets/d/1A7pErif9dQMJ8Q-yclWOFDSgKzUNg4qLFbm6u-_Be5k/edit)
- [Publish the website](https://github.com/collinsiswerve/artprime-web/actions/workflows/publish-site.yml)
- [Read the detailed Studio guide](docs/STUDIO_CONTENT.md)

## Latest updates

*Updated on 31 December 2026.*

- Shared product and Studio links now show the selected item's title, description and cover photo. The shop reserves space for product cards while it loads on phones.
- Sale prices and cart text are easier to read. Product and project buttons use their visible captions, and the shop's phone and email links have larger tap targets.
- The **Nordic Silhouette Floor Lamp** listing now describes the freestanding lamp shown in its photograph.
- The shop catalogue moved from Google Sheets to Supabase. Each of the five published products currently has one photo, its original cover. Both the shop card and the product window load that photo from Art Prime’s website.
- Each product window supports an ordered photo gallery and one optional video. Customers can rate a product from 1 to 5 stars. The public shop shows the average and count of approved ratings. Optional comments go to staff.
- The Studio showcases five residential interior visualisations with 277 views in full-screen galleries. Its Google Sheets publishing workflow is described under [Updating the Studio](#updating-the-studio).

The site is static HTML, CSS and JavaScript, hosted on GitHub Pages. Customers can search the collection, save a cart on their device and send an order enquiry through WhatsApp as a guest. Art Prime confirms payment and delivery in the conversation.

## Where I make changes

| What I want to change | Where I edit it | When it appears |
| --- | --- | --- |
| Shop details, prices and availability | Supabase → public → products | On the next shop reload |
| Product cover photo | Publish the file in `assets/shop/`, then set `public.products.cover_url` in Supabase | On the next shop reload |
| Extra photos and product video | Supabase → public → product_media | When the product is reopened |
| Customer rating approval | Supabase → shop_private → product_ratings | The approved average and count update on the next shop reload |
| Studio project details and cover photos | `Projects` | After importing and publishing through GitHub Actions |
| Studio gallery photographs | `ProjectImages` | After importing and publishing through GitHub Actions |
| Day-to-day instructions | `Instructions` in the workbook | Immediately in the workbook; this tab is not displayed on the website |
| Page wording, layout, contacts and social links | The HTML and assets in this repository | After the change reaches `main` and deployment succeeds |
| Privacy policy and terms | `privacy.html` and `terms.html` | After deployment succeeds |

The Studio importer reads `Projects` and `ProjectImages` by name. The original shop tab is a reference copy from the migration.

The workbook is publicly readable so the Studio importer can fetch the portfolio. Client addresses, private project details, orders, payment records, passwords and API secrets belong elsewhere. Rows and image links for unpublished projects are still visible to workbook readers.

## Updating the shop

Open **Art Prime Shop → Table Editor**. In the **public** schema, choose **products**. Use a permanent text ID for each item because saved carts and shared product links use that ID. Enter its name, description, cover photo URL and regular price in KES. A sale requires a lower positive sale price and **is_on_sale**. Set **is_new_arrival** and **is_best_seller** for their collection tabs. Use **is_sold_out** to show an unavailable item or clear **published** to take it off the shop. Lower **sort_order** values appear first.

**Replace a cover photo**

1. Add the image to [assets/shop/](assets/shop/) with a descriptive new filename and publish it with the website.
2. After deployment, open the file’s full HTTPS address in a private browser window and check that the photograph appears. The [published bookshelf cover](https://collinsiswerve.github.io/artprime-web/assets/shop/bookshelf.jpg) shows the URL format.
3. Paste the address into **public → products → cover_url** for that item. Reload the shop, check the card and open the product to verify the larger view. The same field supplies both images.

**Add gallery photos or a video.** In **public → product_media**, insert one row per additional view. Choose the **product_id**, set **kind** to `image` or `video`, paste an HTTPS **url**, and enter a short **alt_text** describing the view. Give the views sort orders such as 10, 20, 30. The product cover opens first. Each product supports one optional video. Use a YouTube watch, Shorts or share link with embedding enabled, or a direct playable MP4/WebM URL. On a phone, swipe between images or use the thumbnails and arrows. A video loads when the visitor selects Play.

**Moderate ratings.** In Table Editor select the **shop_private** schema, open **product_ratings** and filter **approved** to false. Set **approved** to true for a genuine submission. Apply the same criteria to positive and negative scores. The public shop shows the average and count. Comments are visible to staff. Each browser keeps a receipt per product, and the submission service limits repeated ratings from one network for a product each day.

The Free project is hosted in Mumbai. Keep periodic database exports while using the Free plan. The browser uses the publishable key in `assets/shop-api.js`. The `rate-product` function uses its Supabase-managed server credentials. The database schema and function source are in `supabase/`.

### Search, sharing and the cart

Search uses names and descriptions. It handles spacing, plurals and word order, and offers small spelling corrections when no exact match is found. The All, New Arrivals, Best Sellers and Sale filters apply to the search results.

Open an item and use **Share product** or **Copy project link** to share its title and cover. The browser address also works. Examples include the [Bookshelf](https://collinsiswerve.github.io/artprime-web/products/4/) and [Thika Greens House](https://collinsiswerve.github.io/artprime-web/projects/thika-greens-house/). Existing `?product=ID` and `studio.html?project=ID` links still open the item. Copy a fresh link from the item to use its individual preview.

GitHub Pages builds previews from the published Supabase catalogue and the saved Studio portfolio on each deployment. A daily publish is scheduled for 06:23 Nairobi time. To refresh previews sooner, run **Publish website** and turn off **Import the latest Projects and ProjectImages tabs** unless the Studio workbook also needs importing. A new product can be shared immediately using its working shop link and gets its own preview after the next successful publish. Social apps may cache an earlier preview.

The cart is saved in the visitor's browser under `artPrimeCart`. It is checked against current prices and stock after the catalogue loads. Removed or sold-out items are taken out, and changed prices are updated. If the catalogue cannot load, saved selections remain and ordering is disabled until a retry succeeds.

The WhatsApp button prepares an editable message with the selected products, quantities and items subtotal. It does not take payment or reserve stock. We confirm availability, specifications, charges, payment and delivery in the conversation. Customers review and send the message themselves.

## Updating the Studio

The `Projects` and `ProjectImages` tabs are already set up. Add content from row 2. Each published project needs a permanent ID, title, category, cover image and cover description. Use plain text throughout.

The portfolio includes these residential interior visualisations:

| Project | Views | Projects row | ProjectImages rows | Full-screen cover |
| --- | --- | --- | --- | --- |
| Arc & Ember | 52 | 2 | 2–53 | Double-height living room |
| Aurelia House | 39 | 3 | 54–92 | Sunlit living room with a fireplace and a view towards the dining area |
| Solenne House | 42 | 4 | 93–134 | Wide double-height living room with tall glazing, grey seating and warm timber accents |
| Naivasha House | 30 | 5 | 135–164 | Sunlit living room beneath a pitched timber ceiling |
| Thika Greens House | 114 | 6 | 165–278 | Green sofa and pale armchairs beneath a looping chandelier |

Arc & Ember comes first, followed by Aurelia House, Solenne House, Naivasha House and Thika Greens House. All five appear in the full-screen opening portfolio. Each gallery follows a room-by-room sequence, with source-view filenames recorded in the image-link cell notes so I can trace each view back to the original render. The first three public project names are editorial; their location and year stay blank until confirmed. Naivasha House is a four-bedroom bungalow with a garage in Naivasha; its year stays blank because it was not confirmed. Its 30-view gallery ends with six cutaway layout views, and its public link is `studio.html?project=naivasha-house`.

Thika Greens House is a maisonette interior visualisation with 114 distinct views from 116 supplied files; two byte-identical duplicate copies are represented once. The main lounge opens the gallery, followed by the dining area, kitchen, supporting spaces, bedrooms, family rooms and balconies. The title and public location follow the supplied Thika Greens filenames, client names are omitted, and the completion year remains blank. Its public link is `studio.html?project=thika-greens-house`. All views have 640px and 1920px WebP copies, retaining their original 4:3 composition without enlargement.

### Projects: one row per project

| Column | Header | What I enter |
| --- | --- | --- |
| A | `id` | A permanent ID such as `nairobi-residence`; lowercase letters, numbers and hyphens, up to 64 characters. Every ID must be unique, including drafts. |
| B | `title` | The public project title. |
| C | `location` | A general public location, such as `Nairobi`. Optional. |
| D | `category` | A consistent category such as `Residential`, `Commercial` or `Styling`. |
| E | `year` | Completion year, or blank if not needed. |
| F | `description` | The brief, materials and design decisions. |
| G | `coverImage` | A direct HTTPS URL for the main photograph. |
| H | `coverAlt` | A useful description of what is visible in the photograph. Required. |
| I | `sortOrder` | `1`, `2`, `3`… Positive whole numbers; lower numbers appear first. Blank values come last. |
| J | `published` | Tick when ready to show it on the Studio page. |
| K | `featured` | Tick to include it in the full-screen portfolio. |

Only published projects appear on the website. If none of them is marked featured, all published projects are used in the full-screen portfolio. Categories create the portfolio filters automatically, so I keep their spelling consistent.

### ProjectImages: one row per photograph

| Column | Header | What I enter |
| --- | --- | --- |
| A | `projectId` | The exact ID from `Projects` column A, repeated for each photo in that gallery. |
| B | `imageUrl` | A direct HTTPS image URL. |
| C | `alt` | A brief description of this particular view. Required. |
| D | `caption` | An optional caption. |
| E | `sortOrder` | The photograph's position within the gallery: `1`, `2`, `3`… Positive whole numbers; blanks come last. |

About 6–12 well-chosen photographs is a useful starting point. If a project has no gallery rows, its cover becomes its gallery image. Rows for unpublished projects are left out of the snapshot. A photo pointing to an unknown project ID stops the import and needs correcting.

The prepared input rules cover Projects rows 2–201 and ProjectImages rows 2–1001. If I need more space, I copy a blank prepared row's formatting and validation into the added rows and extend the filter ranges as needed. The project-ID rules already look through the full Projects ID column.

### Publishing project changes

1. Upload the photographs, fill the two tabs and check the project IDs and image descriptions.
2. Tick `published` for the projects that are ready. Tick `featured` for the opening selection.
3. Open [Actions → Publish website](https://github.com/collinsiswerve/artprime-web/actions/workflows/publish-site.yml) and choose **Run workflow**.
4. Select **main** and leave **Import the latest Projects and ProjectImages tabs before publishing** checked.
5. Leave **Deliberately replace the Studio portfolio with no published projects** unchecked for a normal update.
6. Run it, wait for a successful deployment, then reload the Studio. Scroll through the full-screen covers, open each gallery and check the photo sequence and shared links.

The workflow reads both public tabs, validates them, runs the tests, builds the site, saves the portfolio snapshot and deploys it. Temporary Google request failures are retried up to three times. Missing headings, duplicate IDs (including drafts), incomplete published projects, unknown gallery IDs, missing photo descriptions, invalid checkbox values and invalid ordering stop the import. A sharing-page link is rejected instead of being treated as a photograph. Validation finishes before the snapshot is replaced. If it fails, the previous portfolio file and live site remain available. Read the failed step's message, correct the sheet and run it again.

**Blank or all-draft Studio tabs are blocked by default.** An import needs at least one project with `published` ticked. This protects the saved portfolio while I prepare new content. To deliberately clear every project, I must tick the separate empty-portfolio option in the workflow. The bundled studies remain labelled as illustrative until real content is imported.

To replace a photograph, update its URL and publish again. To hide a project, untick `published` and publish again. To change its position, edit `sortOrder` and publish. Keep published IDs stable so existing links keep working.

A normal push to `main` publishes the snapshot already in the repository; it does not import new Studio rows. Running the workflow with the import option unchecked does the same. The workflow does not run on feature branches.

## Preparing images

I keep shop photographs in `assets/shop/` so their availability follows the website. For externally hosted photographs, use a direct HTTPS image URL that opens the file in a private browser window. Paste the URL as plain text in Supabase or the Studio workbook. The Studio importer reads the cell text, so embedded images and spreadsheet image formulas are unsuitable.

For new product photos and portfolio views, prepare a sharp WebP or JPEG before uploading. Aim for roughly 1,200–1,600 pixels on the long edge for product photos and around 1,600–2,000 for large portfolio views. Adjust compression to retain detail, aiming for a few hundred KB where practical. Keep the original files separately. Replacing a photo with a new URL helps avoid stale browser caches.

Cloudinary is an optional alternative when I want automatic resizing. Public delivery URLs receive responsive widths and automatic format and quality. Unsplash and Pexels delivery URLs also receive responsive sizes. Signed URLs are preserved. A shared Google Drive page is not a direct image URL. The importer checks URL format and known sharing pages; it cannot keep an external photo host online. If a photo later fails to load, the website uses its local placeholder so browsing and enquiries keep working.

Local optimized images can also live in `assets/studio/`; use their full public website URLs in the sheet. Arc & Ember has a 640px WebP copy and a 1920px copy of each view, with 1280px used for its three smaller source renders. Aurelia House also has a 640px copy of every view and larger copies up to 1920px; its one smaller source stays at its native 1272px width. Solenne House has 640px and 1920px copies of all 42 views. Naivasha House has 640px copies of all 30 views and larger copies at 1920px, except Scene 9, which uses 1600px to avoid enlargement. No renders are enlarged. The original compositions and proportions are retained. The original PNG archives are kept separately; visitors load the web copies.

Website-hosted files named `NAME-1280.webp`, `NAME-1600.webp` or `NAME-1920.webp` use a matching `NAME-640.webp` file for smaller displays and gallery thumbnails. Keep both files together. This also works when the sheet contains the full public URL. Full-screen views request larger images on tall phones so the height-filling crop stays sharp. Cards load lazily, the opening image is prioritised and the gallery prepares the next view as I browse. No embedded social feeds or animation framework is required.

Each project opens as a full-screen slideshow. Photographs fill the screen and crossfade every 12 seconds in the order set in `ProjectImages`. **Pause** stops automatic playback; **Play** starts it again. The arrows, left/right keys and horizontal swipes move between photographs. **Fit image** shows the full composition without cropping; **Fill screen** returns to the edge-to-edge view. **Photos** opens the numbered thumbnail selection, and **Project info** opens the description, enquiry, sharing and next-project controls. Escape closes a panel first, then the gallery.

Playback waits for a photograph to load and pauses while a panel is open or the browser tab is hidden. Manual navigation starts a fresh 12-second interval without undoing a visitor's Pause choice. Reduced-motion preferences start the slideshow paused and remove the crossfade; visitors can still choose Play. A single-photo project has no playback or arrow controls. Existing and newly imported projects use the same viewer without extra sheet columns.

Before publishing client work, I confirm permission to use the photographs and remove identifying details that should stay private. A general location is usually enough for the public portfolio.

## Policies, contacts and social pages

The privacy policy explains the saved cart, WhatsApp handoff, external requests, enquiry information and privacy rights. The terms explain the catalogue, written order confirmation, pricing, delivery, changes, returns and separate design agreements. They preserve applicable Kenyan consumer rights. Order-specific fees, deposits, lead times and return arrangements are confirmed before an order is agreed; the website does not set a universal deposit or returns window.

I review the policies whenever the site's data use or our ordering process changes, and update the revision dates. Adding analytics, forms, payments, an email list or an embedded social feed needs a fresh privacy review before it goes live. Reference points are the [ODPC's guidance on data subject rights](https://www.odpc.go.ke/rights-of-a-data-subject/) and the [Kenyan Consumer Protection Act](https://new.kenyalaw.org/akn/ke/act/2012/46/eng@2022-12-31).

These social pages are linked in the footer of all four pages:

| Platform | Page |
| --- | --- |
| TikTok | https://www.tiktok.com/@artprimeinteriorsltd |
| Instagram | https://www.instagram.com/artprimeinteriorsltd/ |
| Facebook | https://www.facebook.com/share/18mP6CK5UX/ |
| X | https://x.com/artprime_Int |

The TikTok and Instagram links omit the tracking parameters from the shared addresses. The Facebook share link is kept as supplied. These are plain links, with no platform scripts or embeds.

Contact details: **+254 748 649 103**, **artprimeinteriorsltd@gmail.com**, **Spur Mall, Thika Road, Nairobi, Kenya**. If these change, update all four HTML pages and the WhatsApp links in `assets/catalogue.js` and `assets/studio.js`, along with this README and the workbook instructions.

## Running and maintaining the code

### Typography and motion

The visual direction follows [Studio Nato’s Studio page](https://www.studionato.com/studio): Rauschen A typography, warm paper backgrounds, fine rules and generous spacing. The same typeface runs through the shop, cart, Studio, galleries and policy pages. The Studio process rows expand with a plus-to-minus transition.

The Studio opens with a full-viewport portfolio, following the browsing style of [Studio Nato’s Projects page](https://www.studionato.com/projects). Scroll or swipe vertically between photographs, choose a side dot, or use the arrow controls. A small centered title opens the current project gallery, and clicking the photograph does the same. The first and last projects join in a continuous loop. “All projects” and “The studio” lead to the overview and approach below. The height follows the available screen on desktop and phones, including browser-bar and orientation changes.

`assets/studio-stage.js` handles the portfolio selection, native vertical scroll snapping, boundary copies and keyboard controls. `assets/studio-stage.css` keeps these rules on the Studio page. The `featured` checkbox continues to choose the opening selection; when none are featured, all published projects are shown. Reduced-motion preferences make button and dot navigation immediate.

`assets/site-motion.js` controls the 900ms linear fades, the navigation that moves away while scrolling down and returns while scrolling up, and the phone menu. It also registers cards after a catalogue search or portfolio filter. Keyboard focus reveals content immediately, and reduced-motion preferences turn off the transitions. The page remains readable when JavaScript or animation support is unavailable.

The font source is defined in `assets/typography.css`. It currently uses the public Squarespace font URL used by the reference site, so its availability depends on that external source. For independent hosting, I need my own licensed Rauschen A webfont and can replace that URL with the licensed hosting location. This repository contains the font declaration rather than a copy of the font file. If the source changes, the pages fall back to Arial. The font preload in each HTML page must match the URL in `typography.css`.

### Local checks

Use Node 18 or newer; the publishing workflow uses Node 24. Install the pinned dependencies before rebuilding:

```sh
npm ci
npm test
npm run build:site
```

`npm run build` compiles the minified Tailwind stylesheet into `assets/styles.css`. `npm run dev:css` watches style changes. Commit the generated stylesheet when it changes. `npm run build:site` prepares the four main pages, assets and individual sharing pages in `dist/`. It requires network access to the public Supabase catalogue. A failed catalogue read stops the workflow before it publishes new previews.

This repository also publishes from its `main` branch. The publishing workflow saves the same share pages in `products/` and `projects/` and updates the route lists in the two main templates. To prepare a change locally, run `npm run build:site -- --sync-pages` and commit the resulting files with the template change. Edit the main templates or the catalogue and portfolio records when changing an item page. The publishing workflow regenerates the individual HTML files.

Serve the repository or `dist/` with a static HTTP server to test it; opening HTML directly from the filesystem does not reproduce fetch and sharing behaviour. `npm run check:studio` reads and validates the live Studio tabs without writing a file. It applies the same publication checks as the importer. To inspect an empty workbook without changing anything, use `npm run check:studio -- --allow-empty`.

`npm run sync:studio` imports valid live rows into the local snapshot, so I run it only when I intend to publish them. It blocks zero published projects by default. `npm run sync:studio -- --allow-empty` is the explicit command for deliberately clearing the portfolio. Unchanged imported content keeps its existing snapshot and timestamp.

| File or folder | Purpose |
| --- | --- |
| `index.html` | Shop, product view and cart |
| `studio.html` | Featured interiors, project index and gallery |
| `privacy.html`, `terms.html` | Public policy pages |
| `assets/atelier.css` | Shared visual styling and policy layouts |
| `assets/typography.css` | Rauschen A webfont declaration and fallback |
| `assets/site-motion.js` | Scroll fades, shared navigation and phone menu |
| `assets/studio-stage.js`, `assets/studio-stage.css` | Full-screen Studio portfolio, vertical scrolling and project selection |
| `assets/studio-gallery.js`, `assets/studio-gallery.css` | Full-screen project photographs, 12-second playback, crossfades and gallery controls |
| `styles/input.css`, `tailwind.config.cjs`, `assets/styles.css` | Tailwind source, scanned pages and compiled output |
| `assets/catalogue.js` | Product parsing, search, cart, image and sharing helpers |
| `assets/storefront.js`, `assets/shop-api.js` | Shop interactions and Supabase catalogue access |
| `assets/product-details.js`, `assets/product-details.css` | Product galleries, video and ratings |
| `assets/studio-model.js`, `assets/studio.js` | Portfolio validation and page interactions |
| `assets/studio-config.json` | Public workbook ID and Studio tab names |
| `assets/studio-projects.json` | Validated portfolio snapshot served to visitors |
| `scripts/sync-studio.cjs` | Live validation, dry-run checks, safe import and empty-portfolio protection |
| `scripts/prepare-site.cjs` | Copies the website into `dist/` |
| `.github/workflows/publish-site.yml` | Import, tests, build and GitHub Pages deployment |
| `tests/` | Catalogue, image, production-asset and portfolio checks |
| `docs/STUDIO_CONTENT.md` | Detailed Studio workflow and image credits |

GitHub Pages uses **Settings → Pages → Source: GitHub Actions**. No private API key or paid database is needed for the current public catalogue. The shop uses Supabase. The Studio importer uses Google Sheets. Fonts and externally hosted media use their respective providers.

Before merging website changes, I check desktop and phone layouts, policy and social links, search, product details, product and project deep links, keyboard navigation, cart refresh and the WhatsApp message. A successful build is followed by a check of the deployed pages.

## If something is wrong

| What I see | What I check |
| --- | --- |
| A shop card or product window shows a blank cover | Open the address in `public.products.cover_url` in a private window. For a site-hosted file, check that deployment succeeded and the full path matches the filename, including case. |
| A product has a cover but no gallery arrows | The arrows appear when there is more than one view. Check that the extra photo or video has a row in `public.product_media` with the correct `product_id`, `kind` and direct media URL or supported YouTube link. |
| A sale price is not showing | Check **is_on_sale** and enter a positive **sale_price** below **original_price**. |
| The shop will not load | Open the Supabase project, resume it if paused, then retry the catalogue. Check **published** on missing items. |
| A Studio edit is missing | Check `published`, then run the workflow with import checked and confirm deployment succeeded. |
| A Studio import fails | Read its error. Check exact tab names, headers, unique IDs, gallery IDs, direct HTTPS URLs and required alt descriptions. |
| “No published Studio projects” appears | Add a complete project and tick `published`. Use the separate empty-portfolio option only when deliberately removing all projects. |
| An image URL is rejected | Copy the direct file address, such as `https://i.postimg.cc/.../photo.jpg`. Sharing pages, spreadsheet image cells and image formulas are not photo URLs. |
| A photo is cropped unexpectedly | Choose a cover with room around the subject and check both phone and desktop crops. In a project gallery, choose **Fit image** to see the full composition. |
| Old styling or a previous image remains | Reload without cache. Use a new photo URL or update the stylesheet version when appropriate. |

The home hero is an optimized local version of [this Unsplash photograph](https://images.unsplash.com/photo-1618221195710-dd6b41faaea6), with phone crops, desktop WebP sizes and a JPEG fallback. The Studio photograph sources are recorded in the detailed guide.

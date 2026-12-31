const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const shop = require('../assets/shop-api.js');
const studio = require('../assets/studio-model.js');

const root = path.resolve(__dirname, '..');
const generated = '<!-- Generated detail page. Edit the shop or Studio template and rebuild. -->';
const escapeHTML = value => String(value).replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function previewPath(kind, id) {
    // Non-slug IDs can contain slashes or exceed a filesystem component once encoded.
    const slug = /^[a-z0-9][a-z0-9-]{0,127}$/.test(id) ? id : '~' + createHash('sha256').update(id).digest('hex');
    return (kind === 'product' ? 'products/' : 'projects/') + slug + '/';
}

function publishPages(target, kind, template, items, site) {
    const isShop = kind === 'product';
    const entries = items.map(item => [item.id, previewPath(kind, item.id)]);
    const manifest = JSON.stringify(entries).replace(/</g, '\\u003c');
    const homeTitle = template.match(/<title>(.*?)<\/title>/)[1];
    const home = isShop ? './' : 'studio.html';
    if (isShop) {
        const placeholders = '<i></i>'.repeat(Math.min(items.length, 12));
        template = template.replace(/<!-- loading cards -->.*?<!-- end loading cards -->/,
            '<!-- loading cards -->' + placeholders + '<!-- end loading cards -->');
    }
    function withRoutes(base) {
        return template.replace(/<!-- detail routes -->[\s\S]*?<!-- end detail routes -->/, () =>
            `<!-- detail routes -->\n    <base href="${base}">\n    <script id="detail-paths" type="application/json" data-home-title="${escapeHTML(homeTitle)}">${manifest}</script>\n    <!-- end detail routes -->`);
    }

    fs.writeFileSync(path.join(target, isShop ? 'index.html' : 'studio.html'), withRoutes(home));
    const shell = withRoutes(isShop ? '../../' : '../../studio.html');
    items.forEach((item, index) => {
        const relative = entries[index][1];
        const canonical = escapeHTML(new URL(relative, site).href);
        const title = escapeHTML(item.name + (isShop ? ' | Art Prime Interiors' : ' | Art Prime Studio'));
        const description = escapeHTML(item.description || (isShop
            ? `View ${item.name} in the Art Prime Interiors collection.`
            : `Explore ${item.name} in the Art Prime Studio portfolio.`));
        const picture = escapeHTML(new URL(item.image, site).href);
        const alt = escapeHTML(item.alt || item.name);
        const metadata = `<title>${title}</title>
    <meta name="description" content="${description}">
    <link rel="canonical" href="${canonical}">
    <meta property="og:site_name" content="Art Prime Interiors">
    <meta property="og:type" content="${isShop ? 'product' : 'article'}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:image" content="${picture}">
    <meta property="og:image:alt" content="${alt}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${picture}">
    <meta name="twitter:image:alt" content="${alt}">`;
        const summary = `<noscript><section class="section-wrap"><h1>${escapeHTML(item.name)}</h1><p>${description}</p><img src="${picture}" alt="${alt}" width="640"></section></noscript>`;
        const html = shell.replace(/<!-- page metadata -->[\s\S]*?<!-- end page metadata -->/, () => generated + '\n    ' + metadata)
            .replace(/<main\b[^>]*>/, main => main + summary);
        const folder = path.join(target, relative);
        fs.mkdirSync(folder, { recursive: true });
        fs.writeFileSync(path.join(folder, 'index.html'), html);
    });
}

function syncPublishedPages(target, source) {
    // Branch-based Pages serves these files directly. Both publication paths must agree.
    for (const file of ['index.html', 'studio.html']) fs.copyFileSync(path.join(target, file), path.join(source, file));
    for (const name of ['products', 'projects']) {
        const live = path.join(source, name);
        const built = path.join(target, name);
        fs.mkdirSync(live, { recursive: true });
        for (const entry of fs.readdirSync(live, { withFileTypes: true })) {
            if (!entry.isDirectory() || fs.existsSync(path.join(built, entry.name, 'index.html'))) continue;
            const folder = path.join(live, entry.name);
            const old = path.join(folder, 'index.html');
            if (fs.existsSync(old) && fs.readFileSync(old, 'utf8').includes(generated)) {
                fs.unlinkSync(old);
                if (!fs.readdirSync(folder).length) fs.rmdirSync(folder);
            }
        }
        if (fs.existsSync(built)) fs.cpSync(built, live, { recursive: true });
    }
}

async function build() {
    const read = name => fs.readFileSync(path.join(root, name), 'utf8');
    const shopPage = read('index.html');
    const site = shopPage.match(/<link rel="canonical" href="([^"]+)"/)[1];
    const products = await shop.products(AbortSignal.timeout(30000));
    const { projects } = studio.validateSnapshot(JSON.parse(read('assets/studio-projects.json')));
    const target = path.join(root, 'dist');
    fs.mkdirSync(target, { recursive: true });
    // A local rebuild must also remove previews for entries that have been unpublished.
    for (const folder of ['products', 'projects']) fs.rmSync(path.join(target, folder), { recursive: true, force: true });
    publishPages(target, 'product', shopPage, products, site);
    publishPages(target, 'project', read('studio.html'), projects.map(project => ({
        id: project.id, name: project.title, description: project.description, image: project.coverImage, alt: project.coverAlt
    })), site);
    for (const file of ['privacy.html', 'terms.html']) fs.copyFileSync(path.join(root, file), path.join(target, file));
    fs.cpSync(path.join(root, 'assets'), path.join(target, 'assets'), { recursive: true });
    if (process.argv.includes('--sync-pages')) syncPublishedPages(target, root);
    console.log(`Static site prepared with ${products.length} product previews and ${projects.length} Studio previews.`);
}

if (require.main === module) build().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { publishPages, syncPublishedPages };

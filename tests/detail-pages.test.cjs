const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { publishPages } = require('../scripts/prepare-site.cjs');
const { detailRoutes } = require('../assets/catalogue.js');

const site = 'https://example.test/artprime-web/';
for (const [kind, home, prefix] of [['product', 'index.html', 'products'], ['project', 'studio.html', 'projects']]) {
    test(kind + ' shares have their own initial HTML, a cover, and usable routes', t => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'artprime-share-'));
        t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
        const template = fs.readFileSync(path.join(__dirname, '..', home), 'utf8');
        const items = ['chair', 'wood / </script> & 2', '木'.repeat(120)].map((id, i) => ({
            id, name: 'Oak & Silk "' + i + '"', description: 'Wood < stone & light', image: 'media/cover-' + i + '.jpg'
        }));
        publishPages(dir, kind, template, items, site);
        const landing = fs.readFileSync(path.join(dir, home), 'utf8');
        const manifest = JSON.parse(landing.match(/<script id="detail-paths"[^>]*>(.*?)<\/script>/)[1]);
        assert.deepEqual(manifest.map(([id]) => id), items.map(item => item.id));
        assert.equal(manifest[0][1], prefix + '/chair/');
        assert.equal(new Set(manifest.map(([, route]) => route)).size, items.length);
        const routes = detailRoutes(kind, new URL(home, site), manifest);
        const landingURL = new URL(kind === 'product' ? './' : 'studio.html', site);
        for (const [index, [id, route]] of manifest.entries()) {
            assert.match(route, /^(?:products|projects)\/[a-z0-9~-]+\/$/);
            const url = routes.link(id);
            const html = fs.readFileSync(path.join(dir, route, 'index.html'), 'utf8');
            assert.equal(url, new URL(route, site).href);
            assert.equal(routes.id(url), id);
            assert.equal(routes.id(url + 'index.html?ref=x'), id);
            assert.equal(routes.close(url), landingURL.href);
            assert.ok(html.includes('<link rel="canonical" href="' + url + '">'));
            assert.ok(html.includes('property="og:url" content="' + url + '"'));
            assert.ok(html.includes('property="og:title" content="Oak &amp; Silk &quot;' + index + '&quot;'));
            assert.ok(html.includes('property="og:description" content="Wood &lt; stone &amp; light"'));
            for (const attribute of ['property="og:image"', 'name="twitter:image"']) {
                assert.ok(html.includes(attribute + ' content="' + site + 'media/cover-' + index + '.jpg"'));
            }
            assert.equal((html.match(/<title>/g) || []).length, 1);
            const base = html.match(/<base href="([^"]+)"/)[1];
            assert.equal(new URL(base, url).href, landingURL.href);
        }
        const fresh = routes.link('fresh / product', site + 'index.html?utm_source=mail#collections');
        assert.equal(routes.id(fresh), 'fresh / product');
        assert.equal(new URL(fresh).searchParams.get('utm_source'), 'mail');
        assert.equal(new URL(routes.close(fresh)).searchParams.has(kind), false);
        assert.equal(routes.id(landingURL.href + '?' + kind + '=chair'), 'chair');
        assert.equal(routes.id(landingURL), null);
    });
}

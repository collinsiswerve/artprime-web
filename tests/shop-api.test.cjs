const { test } = require('node:test');
const assert = require('node:assert/strict');
const shop = require('../assets/shop-api.js');

test('the catalogue reads all pages before the cart can be reconciled', async t => {
    const requests = [];
    t.mock.method(globalThis, 'fetch', async url => {
        const offset = Number(url.searchParams.get('offset'));
        requests.push(offset);
        assert.equal(url.pathname, '/rest/v1/shop_catalogue');
        const page = Array.from({ length: offset === 0 ? 200 : 1 }, (_, i) => ({ id: String(i + offset) }));
        return Response.json(page);
    });
    const items = await shop.products();
    assert.deepEqual(requests, [0, 200]);
    assert.equal(items.at(-1).id, '200');
});

test('a failed page raises a catalogue error, preserving saved cart selections', async t => {
    t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
    await assert.rejects(shop.products(), /database/);
});

test('gallery filters preserve the exact product ID through URL encoding', async t => {
    const id = 'chair.2 (oak) & brass';
    t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url.searchParams.get('product_id'), 'eq.' + id);
        return Response.json([]);
    });
    assert.deepEqual(await shop.media(id), []);
});

test('supported video links resolve to HTTPS playback targets', () => {
    const id = '0123456789_';
    for (const url of ['https://youtu.be/' + id, 'https://www.youtube.com/watch?v=' + id, 'https://youtube.com/shorts/' + id]) {
        assert.equal(shop.videoSource(url).src, 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1');
    }
    assert.equal(shop.videoSource('https://media.example.com/chair.mp4').type, 'file');
    assert.equal(shop.videoSource('https://youtu.be/invalid'), null);
    assert.equal(shop.videoSource('javascript:alert(1)'), null);
});

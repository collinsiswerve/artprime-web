(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.ArtPrimeShop = api;
})(typeof globalThis === 'undefined' ? this : globalThis, function () {
    'use strict';

    const project = 'https://xxxmotwbszecciioiljx.supabase.co';
    const headers = { apikey: 'sb_publishable_Pd4-aATNj7odP_hhogLA4g_dwdcEfiM' };
    const productFields = ['id', 'name', 'image:cover_url', 'description', 'originalPrice:original_price',
        'salePrice:sale_price', 'isNewArrival:is_new_arrival', 'isBestSeller:is_best_seller',
        'isOnSale:is_on_sale', 'isSoldOut:is_sold_out', 'ratingCount:rating_count', 'ratingAverage:rating_average'];

    async function readRows(table, parameters, signal) {
        const url = new URL(project + '/rest/v1/' + table);
        url.search = new URLSearchParams(parameters);
        const rows = [];
        const pageSize = 200;
        url.searchParams.set('limit', pageSize);
        for (;;) {
            url.searchParams.set('offset', rows.length);
            const response = await fetch(url, { headers, cache: 'no-store', signal });
            if (!response.ok) throw new Error('The shop database could not be reached.');
            const page = await response.json();
            if (!Array.isArray(page)) throw new Error('Invalid shop response.');
            rows.push(...page);
            if (page.length < pageSize) return rows;
        }
    }

    function products(signal) {
        return readRows('shop_catalogue', { select: productFields.join(','), order: 'sort_order.asc,id.asc' }, signal);
    }

    function media(id, signal) {
        return readRows('product_media', { select: 'kind,url,alt_text', product_id: 'eq.' + id, order: 'sort_order.asc,id.asc' }, signal);
    }

    function videoSource(value) {
        let url;
        try { url = new URL(value); } catch { return null; }
        if (url.protocol !== 'https:' || url.username || url.password) return null;
        const host = url.hostname.toLowerCase().replace(/^www\./, '');
        if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'youtu.be'].includes(host)) {
            const parts = url.pathname.split('/');
            const id = host === 'youtu.be' ? parts[1] : url.pathname === '/watch' ? url.searchParams.get('v') :
                ['embed', 'shorts', 'live'].includes(parts[1]) ? parts[2] : '';
            if (!/^[\w-]{11}$/.test(id || '')) return null;
            return { type: 'youtube', src: 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1', href: 'https://youtu.be/' + id };
        }
        return { type: 'file', src: url.href, href: url.href };
    }

    async function rate(payload) {
        const response = await fetch(project + '/functions/v1/rate-product', {
            method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify(payload), signal: AbortSignal.timeout(20000)
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Your rating could not be confirmed. Please try again.');
        return result.message;
    }

    return { products, media, videoSource, rate };
});

const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control': 'no-store',
};

function reply(status: number, message: string) {
    return Response.json({ message }, { status, headers: cors });
}

function namedKeys(name: string): Record<string, string> {
    return JSON.parse(Deno.env.get(name) || '{}');
}

// Bound the actual stream as well as ordinary requests with a Content-Length header.
async function readBody(req: Request) {
    let size = 0;
    const parts: Uint8Array[] = [];
    if (!req.body) throw new Error('empty');
    for await (const chunk of req.body) {
        size += chunk.byteLength;
        if (size > 4096) throw new RangeError('too large');
        parts.push(chunk);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const part of parts) {
        bytes.set(part, offset);
        offset += part.length;
    }
    return JSON.parse(new TextDecoder().decode(bytes));
}

async function dailyNetworkKey(secret: string, address: string, product: string) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const day = new Date().toISOString().slice(0, 10);
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(JSON.stringify(['shop-ratings', day, product, address])));
    return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return reply(405, 'Use POST to send a rating.');
    if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return reply(415, 'Use a JSON request.');
    const apiKey = req.headers.get('apikey');
    if (!apiKey || !Object.values(namedKeys('SUPABASE_PUBLISHABLE_KEYS')).includes(apiKey)) {
        return reply(401, 'A valid storefront key is required.');
    }
    let data;
    try {
        data = await readBody(req);
    } catch (error) {
        return reply(error instanceof RangeError ? 413 : 400, 'Invalid rating request.');
    }
    if (!data || typeof data !== 'object') return reply(400, 'Invalid rating request.');
    const { requestId, productId, stars, comment = '' } = data;
    if (typeof requestId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)
        || typeof productId !== 'string' || !productId.trim() || productId.length > 128
        || !Number.isInteger(stars) || stars < 1 || stars > 5 || typeof comment !== 'string' || comment.length > 500) {
        return reply(400, 'Choose 1 to 5 stars and use up to 500 characters.');
    }
    const address = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim();
    const secret = namedKeys('SUPABASE_SECRET_KEYS').default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const url = Deno.env.get('SUPABASE_URL');
    if (!address || !secret || !url) return reply(503, 'Ratings are temporarily unavailable.');
    const headers: Record<string, string> = { apikey: secret, 'Content-Type': 'application/json' };
    if (!secret.startsWith('sb_secret_')) headers.Authorization = 'Bearer ' + secret;
    try {
        const response = await fetch(url + '/rest/v1/rpc/record_shop_rating', {
            method: 'POST', headers,
            body: JSON.stringify({ p_request_id: requestId, p_product_id: productId, p_stars: stars,
                p_comment: comment.trim(), p_network_key: await dailyNetworkKey(secret, address, productId) }),
        });
        if (response.ok) {
            const result = await response.json();
            if (result === 'received') return reply(200, 'Thank you. Your rating is awaiting review.');
            if (result === 'limited') return reply(429, 'The daily rating limit for this product has been reached. Please try another day.');
            if (result === 'unavailable') return reply(404, 'This product is unavailable.');
        }
    } catch {
        // Do not log review text, IP addresses, or administrative credentials.
    }
    return reply(503, 'Your rating could not be confirmed. Please try again.');
});

(function () {
    'use strict';
    const api = window.ArtPrimeShop;
    const byId = id => document.getElementById(id);
    const thumbs = byId('product-thumbnails');
    const stage = byId('product-media-stage');
    const image = byId('modal-image');
    const videoBox = byId('product-video');
    const form = byId('product-rating-form');
    const rateButton = byId('rate-product-button');
    const status = byId('rating-status');
    const receipts = new Map();
    const sending = new Set();
    let product, setImage, mediaRequest, touchStart;
    let views = [], position = 0;

    function clearPlayer() {
        const video = videoBox.querySelector('video');
        if (video) {
            video.pause();
            video.removeAttribute('src');
            video.load();
        }
        videoBox.replaceChildren();
    }

    function videoPreview(item) {
        const play = document.createElement('button');
        play.type = 'button';
        play.className = 'play-product-video';
        play.textContent = '▶  Play product video';
        play.onclick = () => {
            const youtube = item.source.type === 'youtube';
            const player = document.createElement(youtube ? 'iframe' : 'video');
            player.title = item.alt || product.name + ' video';
            if (youtube) {
                player.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
                player.allowFullscreen = true;
                player.referrerPolicy = 'strict-origin-when-cross-origin';
            } else {
                player.controls = true;
                player.playsInline = true;
            }
            player.src = item.source.src;
            const link = document.createElement('a');
            link.className = 'detail-link';
            link.href = item.source.href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = youtube ? 'Watch on YouTube ↗' : 'Open video ↗';
            videoBox.replaceChildren(player, link);
            player.focus({ preventScroll: true });
            if (!youtube) player.play().catch(() => { /* Native controls also allow playback. */ });
        };
        videoBox.append(play);
    }

    function showView(index) {
        position = (index + views.length) % views.length;
        const item = views[position];
        clearPlayer();
        image.hidden = item.kind === 'video';
        videoBox.hidden = !image.hidden;
        if (image.hidden) videoPreview(item);
        else setImage(image, item.url, item.alt);
        byId('product-media-count').textContent = (position + 1) + ' of ' + views.length;
        [...thumbs.children].forEach((thumb, i) => thumb.setAttribute('aria-pressed', String(i === position)));
        const active = thumbs.children[position];
        if (active && (active.offsetLeft < thumbs.scrollLeft || active.offsetLeft + active.offsetWidth > thumbs.scrollLeft + thumbs.clientWidth)) {
            thumbs.scrollLeft = active.offsetLeft - thumbs.clientWidth / 2 + active.offsetWidth / 2;
        }
    }

    function renderGallery() {
        thumbs.replaceChildren();
        const multiple = views.length > 1;
        byId('product-gallery-controls').hidden = !multiple;
        if (multiple) views.forEach((item, index) => {
            const thumb = document.createElement('button');
            thumb.type = 'button';
            thumb.setAttribute('aria-label', 'View ' + (index + 1) + ', ' + item.alt);
            if (item.kind === 'image') {
                const small = document.createElement('img');
                small.loading = 'lazy';
                setImage(small, item.url, '', [80, 160], '58px');
                thumb.append(small);
            } else thumb.textContent = '▶ Video';
            thumb.onclick = () => showView(index);
            thumbs.append(thumb);
        });
        showView(0);
    }

    async function loadMedia() {
        mediaRequest?.abort();
        const request = new AbortController();
        mediaRequest = request;
        byId('retry-product-media').hidden = true;
        const timeout = setTimeout(() => request.abort(), 15000);
        try {
            const rows = await api.media(product.id, request.signal);
            if (mediaRequest !== request) return;
            const extra = [];
            for (const row of rows) {
                if (row.kind === 'image' && row.url !== product.image) {
                    extra.push({ kind: 'image', url: row.url, alt: row.alt_text || product.name + ', view ' + (extra.length + 2) });
                } else if (row.kind === 'video') {
                    const source = api.videoSource(row.url);
                    if (source) extra.push({ kind: 'video', source, alt: row.alt_text || product.name + ' video' });
                }
            }
            if (extra.length) {
                views = [views[0], ...extra];
                renderGallery();
            }
        } catch {
            if (mediaRequest === request) byId('retry-product-media').hidden = false;
        } finally { clearTimeout(timeout); }
    }

    function receiptFor(id) {
        if (!receipts.has(id)) {
            try {
                const saved = JSON.parse(localStorage.getItem('artPrimeRating:' + id));
                if (saved && typeof saved.id === 'string') receipts.set(id, saved);
            } catch { /* Storage is optional. */ }
        }
        return receipts.get(id);
    }

    function saveReceipt(id, receipt) {
        receipts.set(id, receipt);
        try { localStorage.setItem('artPrimeRating:' + id, JSON.stringify(receipt)); } catch { /* In-memory fallback. */ }
    }

    function displayStars() {
        const score = Number(form.elements.stars.value);
        for (const radio of form.querySelectorAll('input[type=radio]')) {
            const selected = Number(radio.value) <= score;
            radio.parentElement.classList.toggle('selected', selected);
            radio.nextElementSibling.textContent = selected ? '★' : '☆';
        }
    }

    for (let value = 1; value <= 5; value++) {
        const label = document.createElement('label');
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'stars';
        radio.value = value;
        radio.required = true;
        radio.setAttribute('aria-label', value + (value === 1 ? ' star' : ' stars'));
        const star = document.createElement('span');
        star.setAttribute('aria-hidden', 'true');
        label.append(radio, star);
        byId('rating-stars').append(label);
    }
    form.addEventListener('change', displayStars);
    rateButton.onclick = () => {
        form.hidden = !form.hidden;
        rateButton.setAttribute('aria-expanded', String(!form.hidden));
        if (!form.hidden) form.querySelector('input').focus();
    };

    form.onsubmit = async event => {
        event.preventDefault();
        const id = product?.id;
        if (!id || sending.has(id) || receiptFor(id)?.sent || !form.reportValidity()) return;
        const requestId = receiptFor(id)?.id || crypto.randomUUID();
        saveReceipt(id, { id: requestId, sent: false });
        const stars = Number(form.elements.stars.value);
        const comment = byId('rating-comment').value.trim();
        sending.add(id);
        form.querySelector('[type=submit]').disabled = true;
        status.textContent = 'Sending rating…';
        try {
            await api.rate({ requestId, productId: id, stars, comment });
            saveReceipt(id, { id: requestId, sent: true });
            if (product?.id === id) {
                form.reset();
                form.hidden = true;
                rateButton.hidden = true;
                rateButton.setAttribute('aria-expanded', 'false');
                status.textContent = 'Thank you. Your rating has been sent for review.';
            }
        } catch (error) {
            if (product?.id === id) status.textContent = error.message || 'Please try sending your rating again.';
        } finally {
            sending.delete(id);
            if (product?.id === id) form.querySelector('[type=submit]').disabled = false;
        }
    };

    byId('previous-media').onclick = () => showView(position - 1);
    byId('next-media').onclick = () => showView(position + 1);
    byId('retry-product-media').onclick = loadMedia;
    byId('product-gallery').addEventListener('keydown', event => {
        if (views.length < 2 || event.target.closest('#product-video')) return;
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault();
            showView(position + (event.key === 'ArrowRight' ? 1 : -1));
        }
    });
    stage.addEventListener('touchstart', event => {
        touchStart = event.touches.length === 1 && !event.target.closest('#product-video') ? event.touches[0] : null;
    }, { passive: true });
    stage.addEventListener('touchcancel', () => { touchStart = null; });
    stage.addEventListener('touchend', event => {
        if (!touchStart || views.length < 2) return;
        const dx = event.changedTouches[0].clientX - touchStart.clientX;
        const dy = event.changedTouches[0].clientY - touchStart.clientY;
        touchStart = null;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) showView(position + (dx < 0 ? 1 : -1));
    }, { passive: true });

    function close() {
        mediaRequest?.abort();
        mediaRequest = null;
        product = null;
        touchStart = null;
        clearPlayer();
    }

    function open(item, imageSetter) {
        close();
        product = item;
        setImage = imageSetter;
        views = [{ kind: 'image', url: item.image, alt: item.name }];
        renderGallery();
        loadMedia();
        byId('product-rating-summary').textContent = item.ratingCount
            ? Number(item.ratingAverage).toFixed(1) + ' / 5 · ' + item.ratingCount + (item.ratingCount === 1 ? ' rating' : ' ratings')
            : 'No ratings yet';
        form.reset();
        displayStars();
        form.hidden = true;
        rateButton.setAttribute('aria-expanded', 'false');
        rateButton.hidden = Boolean(receiptFor(item.id)?.sent);
        status.textContent = rateButton.hidden ? 'You have already rated this product.' : '';
        form.querySelector('[type=submit]').disabled = sending.has(item.id);
    }

    window.ArtPrimeProductDetails = { open, close };
})();

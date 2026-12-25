// ==UserScript==
// @name         VGen: Ultimate Enhancement Suite
// @namespace    https://github.com/rheactdev/vgen-enhancements
// @version      0.5.4
// @description  Auto-Reveal, Price Overlays, Background Tabs, Notification Grid View, Username Copy, Hide Sold Items, and Right Click for VGen.
// @author       https://github.com/rheactdev
// @match        *://vgen.co/*
// @grant        GM_openInTab
// @grant        GM_setClipboard
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @license      MIT
// ==/UserScript==

(function () {
    'use strict';

    // --- 0. CONFIGURATION & STATE MANAGEMENT ---
    let openInBackground = GM_getValue('vgen_bg_tabs_enabled', true);
    let autoRevealEnabled = GM_getValue('vgen_auto_reveal_enabled', true);
    let gridNotificationDisplay = GM_getValue('vgen_grid_notification_display', true);
    let hideSoldItems = GM_getValue('vgen_hide_sold_items', false);
    let rightClickEnabled = GM_getValue('vgen_right_click_enabled', true);
    let priceDisplayMode = GM_getValue('vgen_price_display_mode', 'always'); // 'always' (default) or 'hover'
    let bgMenuId, revealMenuId, gridMenuId, soldMenuId, rightClickMenuId, priceMenuId;

    // Applied as a root class so the CSS rule covers cards loaded later by infinite scroll.
    function applyHideSoldItems() {
        document.documentElement.classList.toggle('vgen-hide-sold', hideSoldItems);
    }
    applyHideSoldItems();

    function renderMenus() {
        if (typeof bgMenuId !== 'undefined') GM_unregisterMenuCommand(bgMenuId);
        if (typeof revealMenuId !== 'undefined') GM_unregisterMenuCommand(revealMenuId);
        if (typeof gridMenuId !== 'undefined') GM_unregisterMenuCommand(gridMenuId);
        if (typeof soldMenuId !== 'undefined') GM_unregisterMenuCommand(soldMenuId);
        if (typeof rightClickMenuId !== 'undefined') GM_unregisterMenuCommand(rightClickMenuId);
        if (typeof priceMenuId !== 'undefined') GM_unregisterMenuCommand(priceMenuId);

        bgMenuId = GM_registerMenuCommand(`Background Tabs: ${openInBackground ? 'ON' : 'OFF'}`, () => {
            openInBackground = !openInBackground;
            GM_setValue('vgen_bg_tabs_enabled', openInBackground);
            renderMenus(); // Re-render to update UI text
        });

        revealMenuId = GM_registerMenuCommand(`Auto-Reveal Sensitive: ${autoRevealEnabled ? 'ON' : 'OFF'}`, () => {
            autoRevealEnabled = !autoRevealEnabled;
            GM_setValue('vgen_auto_reveal_enabled', autoRevealEnabled);
            renderMenus(); // Re-render to update UI text
        });

        gridMenuId = GM_registerMenuCommand(`Grid Notification Display: ${gridNotificationDisplay ? 'ON' : 'OFF'}`, () => {
            gridNotificationDisplay = !gridNotificationDisplay;
            GM_setValue('vgen_grid_notification_display', gridNotificationDisplay);
            renderMenus(); // Re-render to update UI text
        });

        soldMenuId = GM_registerMenuCommand(`Hide Sold Items: ${hideSoldItems ? 'ON' : 'OFF'}`, () => {
            hideSoldItems = !hideSoldItems;
            GM_setValue('vgen_hide_sold_items', hideSoldItems);
            applyHideSoldItems(); // Takes effect immediately, no reload needed
            renderMenus(); // Re-render to update UI text
        });

        rightClickMenuId = GM_registerMenuCommand(`Enable Right Click: ${rightClickEnabled ? 'ON' : 'OFF'}`, () => {
            rightClickEnabled = !rightClickEnabled;
            GM_setValue('vgen_right_click_enabled', rightClickEnabled);
            renderMenus(); // Re-render to update UI text (the handler reads the flag on each right-click)
        });

        priceMenuId = GM_registerMenuCommand(`Show Prices: ${priceDisplayMode === 'always' ? 'Always' : 'On Hover'}`, () => {
            priceDisplayMode = priceDisplayMode === 'always' ? 'hover' : 'always';
            GM_setValue('vgen_price_display_mode', priceDisplayMode);
            applyPriceDisplayMode(); // Takes effect immediately, no reload needed
            renderMenus(); // Re-render to update UI text
        });

    }
    renderMenus();

    // --- 1. OFFLOADED CSS (Hardware Accelerated) ---
    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes vgenOverlayFadeIn {
            from { opacity: 0; transform: translateY(5px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .vgen-price-overlay {
            position: absolute; bottom: 0; left: 0; right: 0;
            background: linear-gradient(to top, rgba(18, 9, 13, 0.95) 0%, rgba(18, 9, 13, 0.8) 50%, transparent 100%);
            padding: 30px 12px 10px 12px; color: #fff; display: flex; flex-direction: column;
            gap: 6px; z-index: 10; border-bottom-left-radius: inherit; border-bottom-right-radius: inherit;
            animation: vgenOverlayFadeIn 0.2s cubic-bezier(0.4, 0, 0.2, 1) forwards;
            will-change: opacity, transform;
        }
        .vgen-price-text {
            color: #B8FF26; font-weight: 900; font-size: 1.1rem; text-shadow: 0 1px 3px rgba(0,0,0,0.8);
        }
        /* 'Always' mode: a small price pill in the corner instead of the full overlay. */
        .vgen-price-badge {
            position: absolute; left: 8px; bottom: 8px; z-index: 10;
            display: flex; align-items: center; gap: 4px;
            padding: 3px 7px; border-radius: 6px; background: rgba(18, 9, 13, 0.85);
            color: #B8FF26; font-size: 0.75rem; font-weight: 800; line-height: 1.2;
            white-space: nowrap; pointer-events: none;
        }
        .vgen-price-badge-sale {
            padding: 1px 4px; border-radius: 4px; background: #ef4444; color: #fff; font-size: 0.65rem;
        }
        .vgen-revealed-media {
            position: absolute; top: 0; left: 0; width: 100%; height: 100%;
            object-fit: cover; z-index: 5; border-radius: inherit; pointer-events: none;
            opacity: 0; transition: opacity 0.2s ease-in-out; will-change: opacity;
        }
        /* Keep native controls above the revealed media and price overlay. */
        [data-image-revealed="true"] [class*="ThumbnailContainer"] > .bookmarkServiceBadgeContainer,
        [data-image-revealed="true"] [class*="ThumbnailContainer"] > [class*="ServiceGridCard__ServiceStatusBadgeContainer"],
        [data-image-revealed="true"] > .bookmarkBadgeContainer,
        [data-image-revealed="true"] > .clientBadgeContainer {
            z-index: 11 !important;
        }
        .vgen-custom-badge {
            font-size: 0.65rem; font-weight: 700; padding: 2px 6px; border-radius: 4px;
            text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;
            text-shadow: 0 1px 2px rgba(0,0,0,0.5); pointer-events: auto;
            transition: transform 0.2s ease, filter 0.2s ease, box-shadow 0.2s ease;
            cursor: default;
        }
        .vgen-custom-badge:hover {
            transform: translateY(-2px); filter: brightness(1.15); box-shadow: 0 4px 8px rgba(0,0,0,0.3);
        }
        .vgen-copy-username-btn {
            align-self: center; flex-shrink: 0; margin-left: 0.5rem;
            padding: 0.375rem 0.5rem; border: 1px solid currentColor;
            border-radius: 0.375rem; background: transparent; color: var(--theme-BLACK, inherit);
            font: inherit; font-size: 0.75rem; line-height: 1; cursor: pointer;
        }
        .vgen-copy-username-btn:hover {
            background: var(--theme-GRAY_LIGHT, rgba(128, 128, 128, 0.15));
        }
        .vgen-copy-username-btn:focus-visible {
            outline: 2px solid #B8FF26; outline-offset: 2px;
        }

        /* --- HIDE SOLD ITEMS --- */
        /* Hide the whole grid cell so sold products leave no gap behind. */
        .vgen-hide-sold [class*="ProductListing__OuterContainer"]:has(> [status="SOLD_OUT"]),
        .vgen-hide-sold [class*="ProductListing__Container"][status="SOLD_OUT"] {
            display: none !important;
        }

        /* --- NOTIFICATION GRID MODE --- */
        .vgen-grid-mode {
            position: fixed !important; top: 0 !important; left: 0 !important;
            width: 100vw !important; height: 100vh !important;
            max-height: 100vh !important; z-index: 9999 !important;
            border-radius: 0 !important; overflow: hidden !important;
            display: flex !important; flex-direction: column !important;
        }
        .vgen-grid-mode .contentSections {
            display: flex !important; flex-direction: column !important;
            height: 100% !important; overflow: hidden !important;
        }
        .vgen-grid-mode .upper {
            flex-shrink: 0 !important;
        }
        .vgen-grid-mode .listContent {
            flex: 1 !important; overflow-y: auto !important;
            padding: 16px !important;
        }
        .vgen-grid-mode .listContent > ul {
            display: grid !important;
            grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)) !important;
            gap: 16px !important; list-style: none !important;
            padding: 0 !important; margin: 0 !important;
        }
        .vgen-grid-mode .notification {
            border-radius: 10px !important; overflow: hidden !important;
            transition: transform 0.15s ease, box-shadow 0.15s ease !important;
            background: rgba(255, 255, 255, 0.06) !important;
        }
        .vgen-grid-mode .notification:hover {
            transform: translateY(-3px) !important;
            box-shadow: 0 6px 16px rgba(184, 255, 38, 0.15) !important;
        }
        /* Full chain: notification → Container → a → notificationContent must all flex column */
        .vgen-grid-mode [class*="Notification__Container"] {
            display: flex !important; flex-direction: column !important;
            height: 100% !important;
        }
        .vgen-grid-mode a.noLinkStyling {
            display: flex !important; flex-direction: column !important;
            flex: 1 !important;
        }
        .vgen-grid-mode .notificationContent {
            display: flex !important;
            flex-direction: column !important;
            flex: 1 !important;
            align-items: center;
        }
        /* Image section: constrain height so text stays visible */
        .vgen-grid-mode .imageSectionContainer {
            width: 100% !important;
            max-height: 220px !important;
            overflow: hidden !important;
            flex-shrink: 0 !important;
        }
        .vgen-grid-mode [class*="MediaGroupContainer"] {
            width: 100% !important;
            height: 100% !important;
        }
        /* Product thumbnails (MediaElementBadge): fill the constrained image area */
        .vgen-grid-mode [class*="MediaElementBadge"] {
            width: 100% !important; height: 220px !important;
            object-fit: cover !important; border-radius: 0 !important;
            display: block !important;
        }
        /* Text section: below the image */
        .vgen-grid-mode .textSectionContainer {
            width: 100% !important;
            padding: 12px !important;
            flex: 1 !important;
            min-height: 0 !important;
        }
        .vgen-grid-mode .textSectionContents {
            display: flex !important;
            flex-direction: column !important;
        }
        /* Commission cover images: full-width below text */
        .vgen-grid-mode [class*="NotificationCoverImageContainer"] {
            width: 100% !important; max-width: 100% !important;
            flex-shrink: 0 !important; overflow: hidden !important;
            margin-top: 8px !important;
        }
        .vgen-grid-mode [class*="NotificationCoverImageContainer"] .innerMedia {
            width: 100% !important; max-height: 220px !important;
            object-fit: cover !important; display: block !important;
        }
        .vgen-grid-mode [class*="NotificationCoverImageContainer"] .blurContainer {
            width: 100% !important; max-height: 220px !important;
            overflow: hidden !important;
        }
        .vgen-grid-mode ~ [class*="ExpandedNavOverlay"] {
            display: none !important;
        }
        .vgen-grid-active-btn {
            background: #B8FF26 !important; color: #000 !important;
        }
        .vgen-grid-mode [class*="Notification__CircleBadge"] {
            display: none !important;
        }
        .vgen-grid-mode .imageBadge {
            display: none !important;
        }
        
        [class*="NotificationNavMenu__Container"] {
            display: flex !important; align-items: center !important; gap: 8px !important;
        }

        #vgen-grid-toggle-btn {
            height: 25px;
        }            

        .vgen-grid-mode [class*="NotificationNavMenu__Container"] {
            display: flex !important; align-items: center !important; gap: 8px !important;
        }

        /* Hide notifications with no image preview in grid mode */
        .vgen-grid-mode .notification:not(:has([class*="MediaElementBadge"], [class*="NotificationCoverImageContainer"])) {
            display: none !important;
        }


    `;

    if (autoRevealEnabled) {
        const notifAutoRevealStyle = document.createElement('style');
        notifAutoRevealStyle.innerHTML = `
        .blurContainer,
        .blurContainer > * {
            filter: none !important;
            -webkit-filter: none !important;
        }
        /* Auto-reveal: CSS baseline (covers cases without inline styles) */
        .vgen-auto-reveal [class*="MatureContent"],
        .vgen-auto-reveal [class*="SensitiveContent"],
        .vgen-auto-reveal [class*="ContentWarning"] {
            display: none !important;
        }
        /* JS-revealed: belt-and-suspenders for inline styles */
        .vgen-revealed,
        .vgen-revealed > * {
            filter: none !important;
            -webkit-filter: none !important;
        }
        `;
        document.head.appendChild(notifAutoRevealStyle);
    }

    document.head.appendChild(style);

    if (!gridNotificationDisplay) {
        const gridNotifStyle = document.createElement('style');
        gridNotifStyle.innerHTML = `#vgen-grid-toggle-btn { display: none !important; }`;
        document.head.appendChild(gridNotifStyle);
    }

    // --- 2. HELPERS & HIGH-SPEED SCRAPER ---
    function createSlug(str) {
        return (str || '').toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
    }

    function getVGenData(cardElement) {
        let fiberKey;
        for (const key in cardElement) {
            if (key.startsWith('__reactFiber$')) {
                fiberKey = key;
                break;
            }
        }
        if (!fiberKey) return null;

        let node = cardElement[fiberKey];

        for (let depth = 0; depth < 50; depth++) {
            if (!node) break;

            let p = node.memoizedProps;
            let rawData = p?.service || p?.product;

            if (rawData && (rawData.user || rawData.userModeration) && (rawData.serviceID || rawData.productID || rawData.id || rawData._id)) {
                return {
                    type: p.service ? 'service' : 'product',
                    mediaUrl: rawData.galleryItems?.[0]?.url || null,
                    price: rawData.basePrice || rawData.price,
                    username: rawData.user?.username || rawData.userModeration?.username,
                    slug: rawData.slug || createSlug(rawData.name || rawData.serviceName || rawData.title || rawData.productName),
                    id: rawData.serviceID || rawData.productID || rawData.id || rawData._id,
                    itemName: rawData.name || rawData.serviceName || rawData.title || rawData.productName,
                    currency: rawData.currency || 'USD',
                    licenseInfo: rawData.licenseInfo || null,
                    discounts: rawData.discounts || []
                };
            }
            node = node.return;
        }
        return null;
    }

    // --- 2B. NOTIFICATION GRID VIEW ---
    function toggleNotificationGridView() {
        const menu = document.querySelector('.menuContainer');
        if (!menu) return;

        const isGrid = menu.classList.toggle('vgen-grid-mode');
        menu.classList.toggle('vgen-auto-reveal', isGrid && autoRevealEnabled);

        const btn = document.getElementById('vgen-grid-toggle-btn');
        if (btn) {
            btn.querySelector('.text').textContent = isGrid ? '✕' : '⧉';
        }
    }

    function injectGridViewButton() {
        const upperBar = document.querySelector('.menuContainer .upper');
        if (!upperBar) return;
        if (document.getElementById('vgen-grid-toggle-btn')) return;

        const gridBtn = document.createElement('button');
        gridBtn.id = 'vgen-grid-toggle-btn';
        gridBtn.type = 'button';
        gridBtn.className = 'Button__ButtonElement';
        gridBtn.innerHTML = `<span class="centerContent"><span class="text">⧉</span></span>`;
        gridBtn.style.marginLeft = '8px';
        gridBtn.addEventListener('click', toggleNotificationGridView);

        const btnContainer = upperBar.querySelector('[class*="NotificationNavMenu__Container"]');
        if (btnContainer) {
            btnContainer.appendChild(gridBtn);
        } else {
            upperBar.appendChild(gridBtn);
        }
    }

    // Use MutationObserver to detect when the notification menu appears
    const notifObserver = new MutationObserver(function (mutations) {
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
                if (node.nodeType !== 1) continue;
                if (node.classList?.contains('menuContainer') || node.querySelector?.('.menuContainer')) {
                    setTimeout(injectGridViewButton, 50);
                    return;
                }
            }
        }
    });
    notifObserver.observe(document.body, { childList: true, subtree: true });

    // --- 2C. ARTIST USERNAME COPY BUTTON ---
    function getArtistUsername(container) {
        const identifier = container.querySelector('.userDetails p.identifier');
        if (identifier) return identifier.textContent.trim().replace(/^@/, '');

        // Orders show a display name, so read the username from the artist's shop link.
        const shopLink = container.closest('a.userLinkWrapper[href]');
        return shopLink?.pathname.match(/^\/([^/]+)\/shop\/?$/)?.[1] || '';
    }

    function injectUsernameCopyButtons(root = document) {
        const parentContainer = root.closest?.('.userDetailsContainer');
        const containers = parentContainer ? [parentContainer] : root.querySelectorAll('.userDetailsContainer');

        for (const container of containers) {
            const details = container.querySelector('.userDetails') || container.closest('a.userLinkWrapper[href]');
            if (!details || !getArtistUsername(container)) continue;
            if (details.parentElement.querySelector(':scope > .vgen-copy-username-btn')) continue;

            const copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'vgen-copy-username-btn';
            copyBtn.setAttribute('aria-live', 'polite');

            const setLabel = (text, description) => {
                copyBtn.textContent = text;
                copyBtn.title = description;
                copyBtn.setAttribute('aria-label', description);
            };
            setLabel('Copy', 'Copy artist username');

            let feedbackTimer;
            copyBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                // Read the current username in case React reuses the details container.
                const username = getArtistUsername(container);
                if (!username) return;

                clearTimeout(feedbackTimer);
                try {
                    GM_setClipboard(username, 'text');
                    setLabel('Copied!', `Copied ${username}`);
                } catch (error) {
                    setLabel('Retry', 'Could not copy artist username. Try again.');
                }
                feedbackTimer = setTimeout(() => setLabel('Copy', 'Copy artist username'), 1500);
            });

            // Keep the button outside profile/shop links and beside the existing controls.
            details.after(copyBtn);
        }
    }

    injectUsernameCopyButtons();
    const usernameObserver = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
                if (node.nodeType !== 1 || node.matches('.vgen-copy-username-btn')) continue;
                injectUsernameCopyButtons(node);
            }
        }
    });
    usernameObserver.observe(document.body, { childList: true, subtree: true });

    // --- 3. DOM CACHING & REVEAL LOGIC ---
    function getCardDOM(card) {
        if (!card.vgenDOM) {
            card.vgenDOM = {
                thumb: card.querySelector('.carouselContainer, [class*="ThumbnailContainer"]'),
                warning: card.querySelector('[class*="MatureContentWarning"]')
            };
        }
        return card.vgenDOM;
    }

    function executeImageReveal(card, vData, dom) {
        if (card.dataset.imageRevealed === "true" && dom.thumb?.querySelector('.vgen-revealed-media')) return;

        const matureWarning = dom.warning;
        if (!matureWarning || !dom.thumb || !vData.mediaUrl) return;

        matureWarning.style.transition = "opacity 0.2s ease-in-out";
        matureWarning.style.opacity = "0";

        const isVideo = vData.mediaUrl.endsWith('.webm') || vData.mediaUrl.endsWith('.mp4');
        let injectedMedia = isVideo ? document.createElement('video') : document.createElement('img');

        injectedMedia.src = vData.mediaUrl;
        if (isVideo) {
            injectedMedia.autoplay = true; injectedMedia.loop = true;
            injectedMedia.muted = true; injectedMedia.playsInline = true;
        }

        injectedMedia.className = "vgen-revealed-media";

        if (window.getComputedStyle(dom.thumb).position === 'static') {
            dom.thumb.style.position = 'relative';
        }
        dom.thumb.appendChild(injectedMedia);
        card.dataset.imageRevealed = "true";

        requestAnimationFrame(() => injectedMedia.style.opacity = "1");
        setTimeout(() => { if (matureWarning.parentNode) matureWarning.remove(); }, 200);
    }

    function createBadgeHTML(text, colorHex) {
        return `<span class="vgen-custom-badge" style="background: ${colorHex}22; color: ${colorHex}; border: 1px solid ${colorHex}55;">${text}</span>`;
    }

    function getCurrencyScale(currency) {
        const safeCurrency = currency || 'USD';

        try {
            const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: safeCurrency });
            const fractionDigits = formatter.resolvedOptions().maximumFractionDigits;
            return 10 ** fractionDigits;
        } catch (e) {
            return 100;
        }
    }

    function createCurrencyFormatter(currency) {
        const safeCurrency = currency || 'USD';

        try {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: safeCurrency });
        } catch (e) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
        }
    }

    function formatMinorCurrencyAmount(amount, currency) {
        const formatter = createCurrencyFormatter(currency);
        return formatter.format(amount / getCurrencyScale(currency));
    }

    // "From $25.00" plus an active discount label ("20% OFF", "-$5.00", "SALE"), if any.
    function getPriceInfo(vData) {
        if (!vData.price) return { priceText: "Custom Price", discountText: '' };

        const priceText = `From ${formatMinorCurrencyAmount(vData.price, vData.currency)}`;
        let discountText = '';

        if (vData.discounts && vData.discounts.length > 0) {
            const now = new Date();
            const activeDiscount = vData.discounts.find(d => {
                const start = d.startDate ? new Date(d.startDate) : new Date(0);
                const end = d.endDate ? new Date(d.endDate) : new Date(8640000000000000);
                return now >= start && now <= end;
            });

            if (activeDiscount) {
                discountText = 'SALE';
                if (activeDiscount.percentage) {
                    const pct = activeDiscount.percentage < 1 ? activeDiscount.percentage * 100 : activeDiscount.percentage;
                    discountText = `${pct}% OFF`;
                } else if (activeDiscount.amount) {
                    discountText = `-${formatMinorCurrencyAmount(activeDiscount.amount, vData.currency)}`;
                }
            }
        }

        return { priceText, discountText };
    }

    function executePriceBadge(card, vData, dom) {
        if (card.dataset.priceBadge === "true" || !dom.thumb) return;
        card.dataset.priceBadge = "true";

        if (window.getComputedStyle(dom.thumb).position === 'static') {
            dom.thumb.style.position = 'relative';
        }

        const { priceText, discountText } = getPriceInfo(vData);
        const badge = document.createElement('div');
        badge.className = "vgen-price-badge";
        badge.textContent = priceText;
        if (discountText) {
            const sale = document.createElement('span');
            sale.className = "vgen-price-badge-sale";
            sale.textContent = discountText;
            badge.appendChild(sale);
        }
        dom.thumb.appendChild(badge);

        const oldTag = card.querySelector('.injected-price-tag');
        if (oldTag) oldTag.remove();
    }

    function executePriceReveal(card, vData, dom) {
        if (card.dataset.priceRevealed === "true" || !dom.thumb) return;
        card.dataset.priceRevealed = "true";

        if (window.getComputedStyle(dom.thumb).position === 'static') {
            dom.thumb.style.position = 'relative';
        }

        let badgesHtml = '';

        if (vData.licenseInfo) {
            const comm = vData.licenseInfo.commercialContent;
            const merch = vData.licenseInfo.commercialMerchandising;

            if ((!comm || !comm.isEnabled) && (!merch || !merch.isEnabled)) {
                badgesHtml += createBadgeHTML("♥ PERSONAL USE ONLY", "#9ca3af");
            } else {
                badgesHtml += createBadgeHTML(comm?.isEnabled ? (comm.isExtraCost ? "$ COM: EXTRA" : "✓ COM: INCL") : "✕ COM", comm?.isEnabled ? (comm.isExtraCost ? "#facc15" : "#4ade80") : "#9ca3af");
                badgesHtml += createBadgeHTML(merch?.isEnabled ? (merch.isExtraCost ? "$ MERCH: EXTRA" : "✓ MERCH: INCL") : "✕ MERCH", merch?.isEnabled ? (merch.isExtraCost ? "#facc15" : "#4ade80") : "#9ca3af");
            }

            const standardKeys = ['personal', 'commercialContent', 'commercialMerchandising'];
            if (Object.keys(vData.licenseInfo).some(key => !standardKeys.includes(key))) {
                badgesHtml += createBadgeHTML("+ CUSTOM LICENSES", "#c084fc");
            }
        } else {
            badgesHtml += createBadgeHTML("? CUSTOM TERMS", "#c084fc");
        }

        const { priceText, discountText } = getPriceInfo(vData);
        const discountHtml = discountText
            ? `<span class="vgen-custom-badge" style="background:#ef4444;color:white;border:none;">${discountText}</span>`
            : '';

        const overlayDiv = document.createElement('div');
        overlayDiv.className = "vgen-price-overlay";
        overlayDiv.innerHTML = `
            <div style="display:flex; align-items:center; gap:8px; pointer-events:none;">
                <span class="vgen-price-text">${priceText}</span>
                ${discountHtml}
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:2px;">
                ${badgesHtml}
            </div>
        `;

        dom.thumb.appendChild(overlayDiv);

        const oldTag = card.querySelector('.injected-price-tag');
        if (oldTag) oldTag.remove();
    }

    // --- 4. ZERO-LAG DELEGATED EVENTS ---
    let currentHoveredCard = null;

    document.addEventListener('mouseover', function (e) {
        const card = e.target.closest('[class*="ServiceGridCard__GridCard"], [class*="ProductListing__Container"]');
        if (!card || card === currentHoveredCard) return;

        currentHoveredCard = card;

        if (!card.vgenData) {
            card.vgenData = getVGenData(card);
        }

        const vData = card.vgenData;
        if (!vData) return;

        const dom = getCardDOM(card);

        if (autoRevealEnabled) {
            executeImageReveal(card, vData, dom);
        }

        // In 'always' mode the corner badge is the price display, so hover adds no overlay.
        if (priceDisplayMode !== 'always' && card.matches('[class*="ServiceGridCard__GridCard"]') && card.dataset.priceRevealed !== "true") {
            card.hoverTimer = setTimeout(() => {
                if (currentHoveredCard === card && priceDisplayMode !== 'always') {
                    executePriceReveal(card, vData, dom);
                }
            }, 300);
        }
    });

    document.addEventListener('mouseout', function (e) {
        if (!currentHoveredCard) return;

        if (currentHoveredCard.contains(e.relatedTarget)) return;

        if (currentHoveredCard.hoverTimer) {
            clearTimeout(currentHoveredCard.hoverTimer);
            currentHoveredCard.hoverTimer = null;
        }
        currentHoveredCard = null;
    });

    // --- 4B. ALWAYS SHOW PRICES ---
    // In 'always' mode each service card gets a small corner price badge as it scrolls
    // near the viewport, so offscreen cards cost nothing.
    const serviceCardSelector = '[class*="ServiceGridCard__GridCard"]';

    // Returns true once the card has its badge (VGen's data can arrive after the card does).
    function revealPriceOnScroll(card) {
        if (card.dataset.priceBadge === "true") return true;
        if (!card.vgenData) card.vgenData = getVGenData(card);
        if (!card.vgenData) return false;
        executePriceBadge(card, card.vgenData, getCardDOM(card));
        return card.dataset.priceBadge === "true";
    }

    const priceViewObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (entry.isIntersecting && revealPriceOnScroll(entry.target)) {
                priceViewObserver.unobserve(entry.target);
            }
        }
    }, { rootMargin: '300px 0px' }); // Start just before cards scroll into view

    function watchServiceCards(root) {
        if (root.matches?.(serviceCardSelector)) priceViewObserver.observe(root);
        root.querySelectorAll?.(serviceCardSelector).forEach(card => priceViewObserver.observe(card));
    }

    // Picks up cards added later by infinite scroll or page navigation.
    const serviceCardObserver = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
                if (node.nodeType === 1) watchServiceCards(node);
            }
        }
    });

    // Swaps every card on the page to the current mode's look, so switching takes effect at once.
    function applyPriceDisplayMode() {
        if (priceDisplayMode === 'always') {
            document.querySelectorAll('.vgen-price-overlay').forEach(overlay => {
                const card = overlay.closest(serviceCardSelector);
                if (card) delete card.dataset.priceRevealed;
                overlay.remove();
            });
            watchServiceCards(document.body);
            serviceCardObserver.observe(document.body, { childList: true, subtree: true });
        } else {
            serviceCardObserver.disconnect();
            priceViewObserver.disconnect();
            document.querySelectorAll('.vgen-price-badge').forEach(badge => badge.remove());
            document.querySelectorAll('[data-price-badge]').forEach(card => delete card.dataset.priceBadge);
        }
    }
    applyPriceDisplayMode();

    // --- 5. CLICK HANDLER (Background Tab) ---
    const backgroundCardSelector = [
        '[class*="ProductListing"]',
        '[class*="ServiceGridCard__GridCard"]',
        '[class*="ServiceListProductGalleryCard__Container"]',
        '[class*="ServiceListServiceGallery__GalleryGrid"] > div',
        '[class*="ServiceListPreviewGallery__Container"] .serviceCard'
    ].join(', ');

    // Returns the URL to open in a background tab for this primary-button event, or null to leave it to VGen.
    function getBackgroundTabUrl(e) {
        if (!openInBackground || e.button !== 0) return null;
        if (!e.target || !e.target.closest) return null;

        const notificationLink = e.target.closest('a[href]');
        if (notificationLink?.closest('.notification, [class*="Notification__Container"]')) {
            const interactiveChild = e.target.closest('button, [role="button"]');
            if (interactiveChild && notificationLink.contains(interactiveChild) && interactiveChild !== notificationLink) return null;

            const href = notificationLink.getAttribute('href').trim();
            if (!href || href.startsWith('#')) return null;
            if (notificationLink.protocol !== 'http:' && notificationLink.protocol !== 'https:') return null;

            return notificationLink.href;
        }

        const card = e.target.closest(backgroundCardSelector);
        if (!card) return null;

        // EXCLUSION FILTER: Ignore secondary elements (bookmarks, carousel arrows, author links)
        const interactiveChild = e.target.closest('button, [role="button"], .bookmarkServiceBadgeContainer, .bookmarkBadgeContainer, [class*="BookmarkServiceBadge"], a, svg');

        // CRITICAL FIX: Ensure the interactive element isn't the card itself!
        // Product cards use role="button". If we don't check for (interactiveChild !== card),
        // the script accidentally excludes clicks on the main product card.
        if (interactiveChild && card.contains(interactiveChild) && interactiveChild !== card) {
            return null;
        }

        if (!card.vgenData) card.vgenData = getVGenData(card);
        const vData = card.vgenData;
        if (!vData || !vData.username || !vData.itemName || !vData.id) return null;

        // Construct the exact URL format: https://vgen.co/{username}/{type}/{slug}/{id}
        const itemType = vData.type === 'service' ? 'service' : 'product';
        return `https://vgen.co/${vData.username}/${itemType}/${vData.slug}/${vData.id}`;
    }

    // Window + capture runs before every document-level listener, and stopImmediatePropagation
    // ends the click there. That keeps VGen's quick-view modal from opening, and keeps any other
    // copy of this script (or the old standalone background-tab script) from opening a second tab.
    window.addEventListener('click', function (e) {
        const url = getBackgroundTabUrl(e);
        if (!url) return;

        e.preventDefault();
        e.stopImmediatePropagation();

        // Only a real click opens a tab; a script-made click is cancelled without opening one.
        if (e.isTrusted) GM_openInTab(url, { active: false, insert: true });
    }, true);

    // --- 6. ENABLE RIGHT CLICK ---
    // Ending the contextmenu event at window (capture) means none of VGen's handlers see it, so
    // nothing can cancel the browser's menu. Right-click doesn't fire 'click', so this never
    // touches the background-tab handler above (unlike a separate right-click script can).
    window.addEventListener('contextmenu', function (e) {
        if (!rightClickEnabled) return;
        e.stopImmediatePropagation();
        holdMediaForMenu(e);
    }, true);

    // VGen's images ignore the pointer or sit under other layers, so a right-click lands on
    // something else and the menu has no "Save Image As…". The right-button press comes before
    // 'contextmenu', so on that press make the image under the cursor the only thing there that
    // can be hit. The browser then builds its menu for the image.
    const pointerOverrides = [];

    function setPointerEvents(el, value) {
        pointerOverrides.push({
            el,
            value: el.style.getPropertyValue('pointer-events'),
            priority: el.style.getPropertyPriority('pointer-events')
        });
        el.style.setProperty('pointer-events', value, 'important');
    }

    function restorePointerEvents() {
        for (const { el, value, priority } of pointerOverrides.splice(0).reverse()) {
            el.style.setProperty('pointer-events', value, priority);
        }
    }

    const hasOwnText = (el) => [...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());

    // Returns the image/video painted at (x, y) and the elements covering it, or null when there
    // is none, it's already clickable, or the cursor is on text (which keeps the normal text menu).
    function findMediaUnderCursor(x, y) {
        const stack = document.elementsFromPoint(x, y);
        if (!stack.length || stack[0].matches('img, video')) return null;

        let best = null, bestIndex = -1, bestRank = Infinity;
        for (const media of document.querySelectorAll('img, video')) {
            if (media.closest('[inert]')) continue;
            const r = media.getBoundingClientRect();
            if (!r.width || !r.height || x < r.left || x > r.right || y < r.top || y > r.bottom) continue;

            // Media only counts if it's really shown here: it, or a close ancestor, is under the
            // cursor. This skips images clipped out of view, like other carousel slides.
            let index = -1;
            for (let el = media, depth = 0; el && depth < 5 && index < 0; el = el.parentElement, depth++) {
                index = stack.indexOf(el);
            }
            if (index < 0 || getComputedStyle(media).visibility === 'hidden') continue;

            // The topmost one wins. A revealed sensitive image always sits on top of its card.
            const rank = media.matches('.vgen-revealed-media') ? -1 : index;
            if (rank < bestRank) { best = media; bestIndex = index; bestRank = rank; }
        }
        if (!best) return null;

        const coveredBy = stack.slice(0, bestIndex).filter(el => !el.contains(best));
        if (coveredBy.some(hasOwnText)) return null;
        return { media: best, coveredBy };
    }

    let restoreTimer;
    let heldAt = null; // Where the menu opened, while the media is kept on top for it

    function releaseHeldMedia() {
        clearTimeout(restoreTimer);
        heldAt = null;
        restorePointerEvents();
    }

    // Chrome looks for the media under the cursor a second time when you pick some menu items:
    // "Save Video Frame As…", "Copy Video Frame", "Loop", "Picture in Picture" and "Copy Image".
    // So the media stays on top while the menu is open (the page gets no events then), and the
    // page goes back once you're done with it: the pointer moves away, or you press or scroll.
    function holdMediaForMenu(e) {
        if (!pointerOverrides.length) return;
        clearTimeout(restoreTimer); // Cancel the no-menu fallback below
        heldAt = { x: e.clientX, y: e.clientY };
    }

    window.addEventListener('pointermove', function (e) {
        if (!heldAt || Math.hypot(e.clientX - heldAt.x, e.clientY - heldAt.y) < 10) return;
        heldAt = null;
        restoreTimer = setTimeout(restorePointerEvents, 300); // Let a just-picked menu item run first
    }, true);

    for (const type of ['keydown', 'wheel', 'touchstart']) {
        window.addEventListener(type, () => { if (heldAt) releaseHeldMedia(); }, { capture: true, passive: true });
    }

    window.addEventListener('mousedown', function (e) {
        releaseHeldMedia(); // Undo anything left from an earlier right-click
        const isMacCtrlClick = e.button === 0 && e.ctrlKey && /Mac/.test(navigator.platform);
        if (!rightClickEnabled || (e.button !== 2 && !isMacCtrlClick)) return;

        const found = findMediaUnderCursor(e.clientX, e.clientY);
        if (!found) return;

        for (const el of found.coveredBy) setPointerEvents(el, 'none');
        setPointerEvents(found.media, 'auto');
        restoreTimer = setTimeout(restorePointerEvents, 3000); // Fallback if no menu follows
    }, true);


})();

# VGen Enhancements: UserScript Suite

A collection of specialized JavaScript injections designed to optimize the browsing experience on [VGen](https://vgen.co).

## ⚖️ Legal Disclaimer

**Please read carefully before installing:**

These scripts are provided for personal use and optimization purposes only.
1. **Age Requirement**: The "Auto Reveal Sensitive Content" script is intended for adult users only. By installing this script, you certify that you are at least **18 years of age** and that viewing mature content is legal in your jurisdiction.
2. **Responsibility**: The author of these scripts is not responsible for any content viewed, nor for any potential account actions taken by VGen.
3. **No Affiliation**: This suite is an independent project and is not affiliated with, endorsed by, or supported by VGen.co.

## 🐵 Combined Script

All features are bundled into a single ultra-optimized userscript (`combined.js`) with per-feature toggles via the Tampermonkey/Greasemonkey menu.

### Features

#### 1. Open Cards and Notification Links in Background Tabs
Modern web apps like VGen use "Single Page Application" (SPA) routing which often breaks the ability to middle-click or right-click products into background tabs without the main page also changing.

* **True Backgrounding**: Uses the `GM_openInTab` API to ensure new tabs stay in the background while you keep your scroll position on the main page.
* **One Tab per Click**: Stops the click before VGen or any other script sees it, so a click or Cmd/Ctrl+click opens exactly one background tab and VGen's quick-view stays closed.
* **Notification Links**: Opens notification links in background tabs in both the standard list and grid view, keeping the notification panel open.
* **Favorites and Collections**: Opens saved product and service cards in background tabs, including collection previews. Bookmark, carousel, artist-link, and cart controls keep their normal behavior.
* **Zero Lag**: Skips the client-side transition delay entirely.
* Toggle: `Background Tabs: ON/OFF`

#### 2. Price Revealer (Always or On Hover)
Shows prices on service cards, plus license info in On Hover mode. Shop cards keep the prices VGen already displays beneath their previews.

* **Always Show** (default): Every service card gets a small price badge in its bottom-left corner as it scrolls into view, including cards loaded by infinite scroll. The badge shows the starting price and any active sale, with no gradient or license badges.
* **Hover Intent**: Switch to `On Hover` to show the full overlay after hovering over a service card for **300ms**.
* **Currency Math Correction**: Automatically converts raw API integers into readable currency using each currency's minor-unit scale (e.g., `20000` USD → `$200.00`, `160000` JPY → `¥160,000`).
* **License Badges** (On Hover): Displays commercial use, merchandising, and custom license info as color-coded badges.
* **Discount Tags**: Shows active sale percentages directly on the card.
* **Persistent UI**: Revealed prices stay on the card until the page is refreshed. Switching modes swaps cards already on the page to the new look.
* Toggle: `Show Prices: Always/On Hover` (takes effect immediately)

#### 3. Auto Reveal Sensitive Content
Bypasses the "Sensitive Content" warning wall and blur filters automatically as you browse, ensuring a seamless gallery experience without manual clicks.

* **Virtual DOM Interception**: Bypasses VGen's React-based lazy loading by extracting high-res media URLs directly from the `__reactFiber$` memory state.
* **Shop Hover Reveal**: Reveals sensitive product previews on hover in the shop's carousel layout, while keeping bookmark and stock badges visible.
* **Pure CSS Blur Removal**: Overrides VGen's `filter: blur()` rules on `.blurContainer` elements with zero JavaScript overhead — works on shop cards, notification panels, and any scroll-loaded content automatically.
* **Zero-Action Bypass**: Removes the need for the "Are you sure?" confirmation modal.
* **Click-Through Transparency**: Uses strict `z-index` management and `pointer-events: none` on revealed layers to ensure the card's native links and the **Price Revealer** both remain fully functional.
* Toggle: `Auto-Reveal Sensitive: ON/OFF`

#### 4. Notification Grid View
Transforms VGen's notification dropdown into a full-page responsive grid for visual browsing of new commissions and products.

* **Full-Page Grid**: Expands the notification panel to fill the viewport with a responsive card grid layout.
* **Native Scroll Preserved**: Uses a CSS class toggle approach so all React functionality (infinite scroll, filters, click handlers) remains intact.
* **Smart Filtering**: Automatically hides notifications without image previews (e.g., broken vsona listings) using a pure CSS `:has()` selector — no JavaScript overhead.
* **Card Layout**: Product thumbnails and commission cover images display as full-width hero images with notification text below.
* Toggle: `Grid Notification Display: ON/OFF` (hides/shows the Grid View button)

#### 5. Copy Artist Username
Adds a **Copy** button beside the artist's user details in request and order views.

* **Username Only**: Copies the artist username without the leading `@` (e.g., `@bbunyee` → `bbunyee`).
* **Order Support**: Reads the artist's username from their shop link when only a display name is shown.
* **Copy Feedback**: Briefly shows **Copied!** after copying, or **Retry** if copying fails.
* **Dynamic Details**: Appears automatically when request or order details load or change without a full page reload.

#### 6. Hide Sold Items
Hides sold-out products in shop listings so only items you can still buy are shown.

* **No Gaps**: Removes the whole grid cell, so the remaining products close up instead of leaving empty spaces.
* **Instant Toggle**: Takes effect as soon as you flip it in the menu, with no page reload.
* **Infinite Scroll Support**: Sold products that load as you scroll are hidden too.
* Toggle: `Hide Sold Items: ON/OFF`

#### 7. Enable Right Click
Brings back the browser's normal right-click menu across VGen.

* **Site-Wide**: Stops VGen's handlers from seeing the right-click, so they can't cancel the menu.
* **Save Image As / Save Video Frame As**: Right-clicking an image or video reaches it, even when VGen layers something over it, so the menu offers Save Image As and Copy Image, or for videos Save Video Frame As, Copy Video Frame and Loop. The image or video stays reachable until you've picked a menu item, because Chrome looks it up again at that point. For revealed sensitive previews you get the revealed image or video. Text over an image keeps the normal text menu.
* **Background Tabs Safe**: Only handles right-clicks, so it doesn't interfere with background tabs the way a separate right-click script can.
* **Instant Toggle**: Takes effect as soon as you flip it in the menu, with no page reload.
* Toggle: `Enable Right Click: ON/OFF`

## ⚙️ Configuration

Browsing features can be toggled via the Violentmonkey/Tampermonkey/Greasemonkey extension menu:

| Toggle | Default | Description |
|---|---|---|
| Background Tabs | ON | Open cards and notification links in background tabs on click |
| Auto-Reveal Sensitive | ON | Remove blur filters and content warnings site-wide |
| Grid Notification Display | ON | Show the Grid View button in the notifications panel |
| Hide Sold Items | OFF | Hide sold-out products in shop listings |
| Enable Right Click | ON | Allow the browser's right-click menu everywhere on VGen |
| Show Prices | Always | Always show a small corner price badge, or show the full price overlay on hover |

## 🛠️ To Do
- [x] ~~Make VGen: Open Products in Background Tab work on products not on the shop page~~ Done!
- [x] ~~Implement non-destructive Mature Content auto-reveal~~ Done!
- [x] ~~Notification Grid View with full-page layout~~ Done!
- [x] ~~Pure CSS blur removal for notifications~~ Done!
- [x] ~~Hide broken/imageless notifications in grid mode~~ Done!
- [ ] Implement Stripe-exact currency minor-unit handling, including zero-decimal currencies and Stripe-specific special cases such as ISK and UGX.

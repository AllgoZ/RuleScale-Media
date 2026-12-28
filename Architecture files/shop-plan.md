# Shop (`/shop`): requirement and plan

Written 2026-12-28. **Status (2026-12-28): phases 1 and 2 are written, not committed.** Both
migrations (`..._add_shop`, `..._add_shop_orders`) are applied to the shared database.
No payment has been run yet, not even a test one. No About page was added. Policy text drafts:
`shop-policy-drafts.md`.

Product pages show the buy form only when the Razorpay keys, the R2 keys and at least one file are
present; otherwise they show "Ask to buy on WhatsApp". The live site never sells with test keys.
Buyers need an Indian mobile number.

### Razorpay setup (owner, in the Razorpay dashboard)

1. Create **test** keys and put `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `.env.local`.
2. Set payment capture to **automatic**.
3. When the shop is live, add a webhook for `https://www.rulescale.in/api/shop/webhook` with the events
   `order.paid` and `refund.processed`. Choose a secret and put it in `RAZORPAY_WEBHOOK_SECRET` in Vercel.
4. Add the keys in Vercel and redeploy: product pages read them when the site is built.

## 1. The requirement

- A shop at `rulescale.in/shop` for digital products now and physical products later.
- First product: the wall lamp. The buyer gets a PDF, 3D files and other materials.
- Buy flow: enter name and phone number, pay with Razorpay, download everything.
- Come back later with **phone number + an ID we give**.
- A device that has paid is remembered, so it can open the files at any time.
- Razorpay keys and other secrets are supplied by the owner in env files.

## 2. Buyer flow

1. `/shop` lists published products. `/shop/<slug>` shows photos, what is included (file names, types, sizes), price and licence terms.
2. **Buy** opens a small form: name, phone number.
3. The server reads the price from the database, creates a Razorpay order, and saves our order as `pending`. It also sets the device cookie now, not after payment.
4. Razorpay checkout opens with name and phone filled in.
5. After payment the server verifies Razorpay's signature, marks the order `paid` and shows the **access page**: the access ID, with copy and "save to my WhatsApp" buttons, and the downloads.
6. Later visits: the same device sees **Download** instead of **Buy**. Another device goes to `/shop/access` and enters phone + ID.

**If the browser closes during payment** (common when a UPI app takes over the phone): Razorpay's webhook still marks the order paid, and because the cookie was set at step 3, reopening the page on that device shows the downloads. If a `pending` order is found, the server also asks Razorpay for its status.

## 3. Decisions in this plan

| Topic | Choice | Why |
|---|---|---|
| Access ID | One per purchase, e.g. `RS-7K4M-9QXD`, random | Phone numbers are not verified (no OTP), so the ID is the real secret. One ID per phone would let someone buy under your number and see your purchases. |
| Wrong attempts | 5 per 15 minutes per phone and per IP | Stops guessing. |
| Device memory | Server-set, HttpOnly cookie, 400 days, renewed on visit; only a hash is stored | 400 days is the browser maximum. Clearing cookies or private mode means using phone + ID again. |
| Lost ID | Owner looks up the phone in admin and sends it on WhatsApp | No SMS or OTP cost. |
| File storage | **Private Cloudflare R2 bucket**; download links expire after about 10 minutes | Paid files must not sit on a public URL. See section 4. |
| "Download all" | Owner uploads one ZIP alongside the single files | Building ZIPs on the server is slow and fragile. |
| Test vs live | Every order records the Razorpay mode; a test order never unlocks files once live keys are in use | Otherwise a test card gets the product free. |

## 4. File storage

The site's Cloudinary uploads are public URLs, which is right for images and wrong for a paid product. Reported free-plan limits are also tight: 10 MB per raw file (3D files often exceed it) and PDF delivery blocked until switched on. These figures are from third-party sources; check before relying on them.

**Decided by the owner on 2026-12-28: a private Cloudflare R2 bucket** (reported free allowance: 10 GB, no download charges). Product photos stay on Cloudinary.

### R2 setup (owner, in the Cloudflare dashboard)

1. Open **R2 Object Storage** (it may ask for a payment card) and create a bucket, for example `rulescale-shop`. Leave public access **off**.
2. **Manage R2 API Tokens** → create a token with **Object Read & Write**, limited to that bucket. The secret is shown once.
3. In the bucket's **Settings → CORS policy**, add this so the admin panel can upload from the browser:

```json
[
  {
    "AllowedOrigins": ["https://www.rulescale.in", "https://rulescale.in", "http://localhost:3000"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["content-type"]
  }
]
```

4. Put `R2_ENDPOINT` (or `R2_ACCOUNT_ID`), `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET` in `.env.local`, and later in Vercel.

## 5. What gets built

**Admin (Payload)**
- `products`: name, slug, type (digital / physical), price in INR, photos, description, what is included, files (private storage keys), licence text, published.
- `orders`: product, price paid, name, phone, access ID, status (pending / paid / failed / refunded), mode (test / live), Razorpay order and payment IDs, dates. Admin only: it holds personal data.
- File upload field that sends files straight from the browser to the private bucket (same pattern as Demo Sites).
- Refunding: the owner refunds in Razorpay and the order becomes `refunded`, which removes access.

**Routes**
- Pages: `/shop`, `/shop/[slug]` (static with revalidation, indexed, in the sitemap, Product schema), `/shop/access` (noindex).
- API: `checkout`, `verify`, `webhook`, `access` (phone + ID), `download` (checks access, then redirects to a short-lived link), upload signing (admin only). All under `/api/shop/`.
- Checkout uses Razorpay's redirect mode in in-app browsers (Instagram, Facebook), where the popup often fails.

**Site**
- "Shop" in the header, hamburger menu and footer. The header will then have seven links, so check it at 1024px.
- Layout follows `CLAUDE.md`: with one product, one large feature composition, not a card grid.
- Policy pages: terms, privacy, refunds, shipping/delivery, and an About section. Razorpay asks for these before issuing live keys; the site has none today.

**Env vars** (put them in `.env.local` **and** in Vercel; never in chat or git)

```
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=
```

## 6. Phases

1. **Catalogue:** collections, migration, private storage and upload, `/shop` and product pages, policy pages. Needs R2 keys.
2. **Payment and access:** checkout, verify, webhook, access ID, device cookie, downloads. Needs Razorpay **test** keys.
3. **Go live:** end-to-end test on real phones, switch to live keys, set the webhook on the live URL, buy once for real and refund it.
4. **Physical products (later):** address, shipping fee, stock, packed / shipped status and tracking.

## 7. Needed from the owner

- [x] Storage choice: Cloudflare R2
- [ ] R2 bucket, API token and CORS rule (steps in section 4)
- [ ] Wall lamp: name, description, photos, price in INR, the files
- [ ] Licence: may buyers sell lamps made from these files, or personal use only?
- [ ] Refund policy (usual for digital files: no refunds after download, except failed or double payments)
- [ ] Business name, address and contact for the policy pages
- [ ] Razorpay account, test keys first
- [ ] Vercel plan: Vercel's Hobby plan is for non-commercial use only; selling needs Pro
- [ ] GST and invoicing: ask your accountant; the plan does not issue GST invoices

## 8. Cautions

- Local and production share one database, and builds apply pending migrations. The new tables reach production at the first build, and test orders are stored there too (marked `test`).
- Anyone who buys can pass the files, or their phone + ID, to others. The plan does not limit devices.
- Open option, not included: email a copy of the ID. It needs a buyer email field and a verified sending domain in Resend.

## Sources

- [Razorpay Standard Checkout](https://razorpay.com/docs/developer-tools/integrations/standard-checkout/)
- [Razorpay business website details](https://razorpay.com/docs/payments/dashboard/account-settings/business-website-details/)
- [Vercel Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines)
- [Cloudinary file size limits](https://support.cloudinary.com/hc/en-us/articles/202520592-Do-you-have-a-file-size-limit)

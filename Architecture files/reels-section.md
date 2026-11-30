# Homepage Reels section (2026-11-30)

## Plan (implemented)
1. Compress the source videos (H.264, 1080p max, faststart) and upload to Cloudinary (`rulescale-reels/`).
2. New `reels` Payload collection, separate from Portfolio, so existing pages and sections are unaffected.
3. Homepage section between Work and Services: a looping 9:16 centre stage on ink (replaced the first
   side-scrolling rail the same day).
4. Additive migration `20261130_071819_add_reels_collection` (applied to the shared database on 2026-11-30).

## Adding a reel
`/admin` → Reels → Create New: title, brand, upload video (MP4/MOV/WebM, up to 100 MB), views,
cover second, sort order (lower first). Save after the upload finishes. Untick "visible" to hide.
Cloudinary needs about a minute after saving to build the preview; until then the card may show
only its cover. The view count is typed by hand: use the platform's real figure or leave it empty.

## Behaviour
- One card on centre stage; the others are smaller, dimmed and fanned out behind it. The order loops
  endlessly. It does not advance on its own.
- Move with the arrows, swipe or drag, sideways trackpad scroll (one card per gesture), left/right keys,
  or by selecting a side card. Vertical scrolling is never captured.
- Only the centre card plays (silent 12 s preview on repeat, restarting from the cover on each visit),
  and only while the stage is on screen. Its two neighbours preload.
- Nothing downloads until the section is within 700 px of the screen.
- Reduced motion / data saver: covers only, no slide animation. A pause button stops the preview.
- Selecting the centre card plays the full video with sound (native `<dialog>`); closing it leaves the
  last watched reel in the centre.
- Placement is one function, `stageStyle` in `reel-stage.tsx` (spread per breakpoint: `--spread`).
  With fewer than 4 reels the fan is thin or uneven; 5 or more looks as designed.

## Phones (under 768 px wide)
- One flat, large 9:16 card (full width minus the gutters, or as tall as the screen allows), a sliver of
  the neighbours showing. A quick flick changes card as well as a longer drag.
- The card plays the full video (`fullUrl`, with audio) with sound; swiping stops and rewinds the
  previous one. Sound stops when less than 60% of the stage is on screen or the tab is hidden.
- Browsers refuse sound before the first interaction: the video then plays muted with "Tap for sound".
  The first tap, swipe or arrow turns sound on and primes every video (needed by iOS).
- Tap the card to pause or resume. A mute button sits beside the arrows; there is no separate pause
  button (it was covered by the floating WhatsApp button). The player dialog is not used, except
  under reduced motion / data saver, where nothing autoplays.
- The next reel preloads fully, the other neighbours only metadata. Full files are 4-8 MB each.
- Wide screens are unaffected: flat/fan is switched by `--tilt`, `--shrink`, `--gap`, `--spread`.

## Getting there
- Hamburger menu (<1024px) → "Videos" opens `/#reels` (`menuHref` in `lib/nav.ts`). The desktop bar's "Videos"
  still opens `/work/videos`.
- On phones the section has `max-md:-scroll-mt-20`, so that jump skips the top padding and enough of the video is
  on screen to play.
- Known, site-wide: tapping a hamburger in-page link again while the URL already has that hash does not scroll.

## Files
`sections/reels.tsx`, `components/video/reel-stage.tsx`, `lib/reels.ts`, `lib/reels-cloudinary.ts`,
`lib/cms/reels.ts`, `payload/collections/reels.ts`, `payload/admin-views/reel-video-upload-field.tsx`,
`app/(frontend)/api/reels/sign/route.ts`. Small registrations in `app/(frontend)/page.tsx`,
`payload.config.ts`, `lib/cache/tags.ts`, `lib/home-copy.ts` (heading copy), `lib/nav.ts` + `sections/header.tsx`
(menu link) and generated files.

## Open
- Replace or clear the five view counts: they were made up when the section was seeded.
- Confirm the brand names ("Thangam Clinic", "Hotel Haribhavan"), titles and client permission to be featured.
- Test sound and swiping on a real iPhone and Android phone; try one upload in `/admin` → Reels.
- Cloudinary free plan (25 credits a month, shared with all site images): estimated from file sizes, not measured,
  at very roughly 4,000 desktop or 2,000 phone visits to this section a month.
- The original videos are not in the repository (they were seeded from the local `videos/` folder, about 450 MB);
  Cloudinary holds compressed copies.

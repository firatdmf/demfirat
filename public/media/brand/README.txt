DEMFIRAT LOGO FILES
===================

Colors:  dark brown #3a2518    cream #f5f3ed

"cream" files are for dark backgrounds, "dark" files for light ones.
SVG stays sharp at any size: use it for print, signs and cutting.
PNG and JPG are for places that do not take SVG.


USED BY THE WEBSITE
-------------------
Do not rename or delete these. The site finds them through
src/lib/brandMedia.ts.

demfirat-swatch-linen.png      Product PDF, top right.
                               Logo on a linen swatch, clear background, 2000 px.
demfirat-link-linen.jpg        The picture shown when a page without its own
                               picture is shared (WhatsApp, Facebook, Telegram).
                               The same swatch on cream, 1200 x 630.
demfirat-logo-linen-512.png    The logo given to Google.
                               Double D on linen, 512 px.
demfirat-horizontal-cream.svg  Catalog PDF, in the brown header.
demfirat-email-logo.png        Top of the email that brings the catalog.
karven-logo-linen.webp         Home page, "Our Brands" section.
                               Karven logo in gold on charcoal linen, 1500 x 375.
pearlins-linen-logo.png        Same section. Pearlins Linen logo in navy (#151948),
                               clear background, 942 x 537. For light backgrounds.


NOT USED BY THE WEBSITE, READY FOR OTHER WORK
---------------------------------------------
Double D beside the name
  demfirat-horizontal-dark.svg   Letterheads, invoices, wide spaces.

Double D above the name
  demfirat-stacked-dark.svg      Labels, packaging, light backgrounds.
  demfirat-stacked-cream.svg     The same for dark backgrounds.
  demfirat-stacked-tile.svg      On a brown square.
  demfirat-stacked-tile.png      The same as a picture, 2000 px.
  demfirat-stacked-banner.svg    On a wide brown banner, 1200 x 630.

Double D alone
  demfirat-mark-dark.svg         Small spaces, stamps, light backgrounds.
  demfirat-mark-cream.svg        The same for dark backgrounds.
  demfirat-mark-tile.svg         On a brown square: profile pictures.
  demfirat-mark-tile.png         The same as a picture, 2000 px.
  demfirat-logo-512.png          The same as a picture, 512 px.

Name alone
  demfirat-wordmark-dark.svg     Light backgrounds.
  demfirat-wordmark-cream.svg    Dark backgrounds.

Swatch without the linen weave
  demfirat-swatch.svg            For print, clear background.
  demfirat-swatch.png            The same as a picture, 2000 px.
  demfirat-swatch-banner.svg     On a wide cream banner, 1200 x 630.


EARLIER SHARED-LINK PICTURES
----------------------------
Replaced by demfirat-link-linen.jpg. Kept because links shared before may
still point to them.

demfirat-link-preview.png      Logo on brown, first version.
demfirat-link-card.png         Logo on brown, second version.
demfirat-link-swatch.png       Logo on the plain swatch.


CHANGING A LOGO
---------------
1. Put the new file here under a new name. Browsers and apps remember a
   picture by its name, so the same name can keep showing the old one.
2. Change the name in src/lib/brandMedia.ts. Everything that uses that logo
   follows.
3. The linen swatch is two files: demfirat-swatch-linen.png and
   demfirat-link-linen.jpg. Change both.
4. Update this list.

The logo on the website's own pages (header, sign-in) is drawn in
src/components/BrandLogo.tsx, and the browser tab and phone icons are src/app/icon.ico and
src/app/apple-icon.png. They do not come from this folder.

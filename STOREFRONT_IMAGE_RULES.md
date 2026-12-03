# Storefront image rules

The rules every product photo on demfirat.com follows. Add new rules here as
they are agreed.

## Shape

- **Every image is square (1:1).** Product cards, the product page gallery and
  thumbnails all show square boxes, so a square photo is shown whole.
- A photo that is not square is cropped to fill the box. Its bottom edge is
  kept and the extra height is cropped from the top.
  Fix such a photo by re-cropping or re-shooting it square, not by giving the
  page a different shape.

## Sizes

| Use | Where it shows | Size |
|---|---|---|
| Main | Product page gallery | 2000 × 2000 px |
| Collection | Product cards in collection and category grids | 1200 × 1200 px |
| Thumbnail | Gallery thumbnails, small previews | 600 × 600 px |

## Format

- **AVIF first, with a JPEG fallback.** Browsers that cannot show AVIF get the
  JPEG. No WebP: JPEG covers every browser, and also works where WebP may not
  (emails, link previews, marketplaces and feeds).
- **AVIF quality: about 50–65** on most encoders (for example Squoosh or
  Photoshop). AVIF's scale isn't the same as JPEG's: around 60 looks close to
  JPEG at 85 while the file is much smaller.
- **Expected file sizes:** a 2000 px image comes out around 150–350 KB, a
  600 px thumbnail around 20–50 KB.

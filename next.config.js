// below is added for language localizations
const createNextIntlPlugin = require('next-intl/plugin');
const withNextIntl = createNextIntlPlugin('./src/i18n.ts');
/** @type {import('next').NextConfig} */

// console.log('HELLO' + process.env.NODE_PATH);
const nextConfig = {
  // below is added for language localizations
  // basePath:process.env.NODE_PATH || '',
  reactStrictMode: true,
  outputFileTracingRoot: __dirname,
  // -----

  // Performance optimizations
  poweredByHeader: false,
  compress: true,


  // I added these below myself. These prisma and bcrpyt are two libraries that we do not want to add
  // to our client bundle at all. Do not show them on the browser (no client side, only server side)
  serverExternalPackages: ["@prisma/client", "bcrypt"],

  // Cache headers.
  //
  // The catch-all HTML rule must NOT match static assets. Next applies every
  // matching rule, so a bare '/:path*' catch-all folded its s-maxage=300 into
  // the asset rules as well. That capped Cloudflare's edge TTL at 5 minutes and
  // made every PoP re-pull the full media payload from the origin twelve times
  // an hour. The negative lookahead keeps the two classes apart.
  async headers() {
    const ASSET_EXT = 'svg|jpg|jpeg|png|gif|ico|webp|avif|mp4|webm|woff|woff2|ttf|eot';
    const HTML_CACHE = 'public, max-age=0, s-maxage=300, stale-while-revalidate=600';
    const isProd = process.env.NODE_ENV === 'production';
    return [
      {
        // Files under public/ keep stable names across deploys, so they are
        // cached long but not 'immutable' — replacing one still takes effect
        // after a Cloudflare purge, which 'immutable' would ignore for a year.
        source: `/:all*(${ASSET_EXT})`,
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400' },
        ],
      },
      {
        // Content-hashed by the build — safe to pin forever. Only in production:
        // 'immutable' tells the browser never to revalidate, and dev chunk URLs
        // are reused as you edit, so a cached copy survives even a hard refresh
        // (Turbopack injects the stylesheet link from JS, which a hard reload
        // does not force-revalidate). no-store keeps dev edits visible.
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: isProd ? 'public, max-age=31536000, immutable' : 'no-store, must-revalidate',
          },
        ],
      },
      {
        // The bare root, which the parameterised pattern below cannot match.
        source: '/',
        headers: [{ key: 'Cache-Control', value: HTML_CACHE }],
      },
      {
        // Pages only: not /api/, whose answers are per visitor (the session,
        // the cart) or set their own Cache-Control. Under this rule the
        // browser kept serving a signed-out /api/auth/session after login,
        // until a hard refresh.
        source: `/:path((?!_next/static/)(?!api/)(?!.*\\.(?:${ASSET_EXT})$).*)`,
        headers: [{ key: 'Cache-Control', value: HTML_CACHE }],
      },
      {
        // A draft's preview link must show the draft as it is now, to the
        // editor only — never a copy held at the edge. Last rule wins.
        source: '/:locale/blog/:slug',
        has: [{ type: 'query', key: 'preview' }],
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        // The same, for the default language, which carries no prefix.
        source: '/blog/:slug',
        has: [{ type: 'query', key: 'preview' }],
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
    ];
  },
  images: {
    // unoptimized: true prevents Next.js from proxying images through Railway
    // This eliminates DOUBLE EGRESS (CDN→Railway→Client) and serves directly from CDN
    // BunnyCDN already serves optimized avif/webp images
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'app.nejum.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'demfiratkarven.b-cdn.net',
        port: '',
        pathname: '/**',
      },
    ],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 604800,
  },
  async redirects() {
    return [
      // The curtains listing used to live at the catch-all-sounding
      // /product/all. Keep old links, ads and indexed URLs working.
      {
        source: '/:locale(en|tr|ru)/product/all',
        destination: '/:locale/product/curtain',
        permanent: true,
      },
      {
        source: '/product/all',
        destination: '/product/curtain',
        permanent: true,
      },
      // The ERP's "bed" group was renamed "bedding" (C188, 2026-12-30).
      {
        source: '/:locale(en|tr|ru)/product/bed/:path*',
        destination: '/:locale/product/bedding/:path*',
        permanent: true,
      },
      {
        source: '/product/bed/:path*',
        destination: '/product/bedding/:path*',
        permanent: true,
      },
      // Fabrics had a second page at /curtain for the made-to-measure
      // wizard. It is gone; the query (?variant=…) is carried over.
      {
        source: '/:locale(en|tr|ru)/product/:category/:sku/curtain',
        destination: '/:locale/product/:category/:sku',
        permanent: true,
      },
      {
        source: '/product/:category/:sku/curtain',
        destination: '/product/:category/:sku',
        permanent: true,
      },
      // The retail distance sales contract is gone: the site sells to trade
      // buyers, on the terms of the policy page. Temporary, in case a trade
      // contract takes its place.
      {
        source: '/:locale(en|tr|ru)/legal/mesafeli-satis-sozlesmesi',
        destination: '/:locale/iade-sartlari',
        permanent: false,
      },
      {
        source: '/legal/mesafeli-satis-sozlesmesi',
        destination: '/iade-sartlari',
        permanent: false,
      },
      // One product per embroidery design (ERP catalog cleanup C139,
      // 2026-11-20): the crystal (T) and pearl (İ) versions became variants
      // of the plain design code. Kept 2026-11-21, so permanent (308).
      // Other renamed product codes join the list: ŞANTUK became SHANTUNG
      // (C162, 2026-11-29), then SHANTUNG-1200 (C185, 2026-12-29).
      ...[
        ['N1306T', 'N1306'],
        ['N1466T', 'N1466'],
        ['K25289%C4%B0', 'K25289'],
        ['K25318%C4%B0', 'K25318'],
        ['%C5%9EANTUK', 'SHANTUNG-1200'],
        ['SHANTUNG', 'SHANTUNG-1200'],
      ].flatMap(([from, to]) => [
        {
          source: `/:locale(en|tr|ru)/product/:category/${from}`,
          destination: `/:locale/product/:category/${to}`,
          permanent: true,
        },
        {
          source: `/product/:category/${from}`,
          destination: `/product/:category/${to}`,
          permanent: true,
        },
      ]),
    ];
  },
};

// module.exports = nextConfig
module.exports = withNextIntl(nextConfig);

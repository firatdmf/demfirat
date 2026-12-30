import createMiddleware from 'next-intl/middleware';
import type { NextRequest } from 'next/server';
import { VISITOR_COUNTRY_COOKIE } from '@/lib/visitorCountry';
// below is not added in this, I wonder if that would cause any problems in future but so far no problem.
// export {default} from 'next-auth/middleware'

const routing = {
    // A list of all locales that are supported
    locales: ['en','tr','ru'],

    // Used when no locale matches
    defaultLocale: 'en',
    localePrefix: 'as-needed' as const
};

const withLocale = createMiddleware(routing);

// Messaging and social apps fetch a link to draw its preview card, and WhatsApp
// passes on the sender's own language. The card is read by somebody else, so it
// follows the address: the plain one is English, /tr Turkish, /ru Russian.
const withLocaleOfAddress = createMiddleware({ ...routing, localeDetection: false });
const LINK_PREVIEW = /^WhatsApp\/|facebookexternalhit|Facebot|TelegramBot|Twitterbot|LinkedInBot|Slackbot|Discordbot|SkypeUriPreview|vkShare/i;

// Cloudflare names the visitor's country on every request. It is kept in a
// cookie the browser can read, so a page can show a US visitor inches.
export default function middleware(request: NextRequest) {
    const isLinkPreview = LINK_PREVIEW.test(request.headers.get('user-agent') || '');
    const response = (isLinkPreview ? withLocaleOfAddress : withLocale)(request);
    const country = (request.headers.get('cf-ipcountry') || '').toUpperCase();
    if (/^[A-Z]{2}$/.test(country) && request.cookies.get(VISITOR_COUNTRY_COOKIE)?.value !== country) {
        response.cookies.set(VISITOR_COUNTRY_COOKIE, country, { path: '/', maxAge: 60 * 60 * 24 * 30, sameSite: 'lax' });
    }
    return response;
}



export const config  = {matcher:[
    '/dashboard',
    '/app/:path*',
    
    '/products/:path*',
    
    // below is for locale, above is for next auth
    '/((?!api|static|.*\\..*|_next).*)',
    '/(tr|en|ru)/:path*'
]}

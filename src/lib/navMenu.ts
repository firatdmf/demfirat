// Single source of truth for navigation menu items.
// Used by Header (desktop + hamburger), MobileBottomNav, etc.

export type NavLink = { href: string; label: string };
export type NavSection = {
    title: string;
    href: string;
    image?: string;
    links: NavLink[];
};

export function getCurtainSections(locale: string): NavSection[] {
    // Fabric links no longer force ?intent=custom_curtain — the
    // made-to-measure wizard is off for the B2B pivot (see
    // CUSTOM_CURTAIN_ENABLED). Browsing fabric by the meter is still core
    // to the business, so these links stay, just pointed at plain listings.
    return [
        {
            title: locale === 'tr' ? 'Tül Perdeler' : locale === 'ru' ? 'Тюль' : 'Tulle Curtains',
            href: `/${locale}/product/fabric`,
            image: '/media/header_pictures/curtain_solid.avif',
            links: [
                { href: `/${locale}/product/fabric`, label: locale === 'tr' ? 'Tüm Tül Perdeler' : locale === 'ru' ? 'Весь тюль' : 'All Tulle Curtains' },
                { href: `/${locale}/product/fabric?fabric_type=embroidery`, label: locale === 'tr' ? 'Nakışlı Tül Perde' : locale === 'ru' ? 'Вышитый тюль' : 'Embroidered Tulle Curtains' },
                { href: `/${locale}/product/fabric?fabric_type=solid`, label: locale === 'tr' ? 'Düz Tül Perdeler' : locale === 'ru' ? 'Гладкий тюль' : 'Solid Tulle Curtains' },
            ],
        },
        {
            title: locale === 'tr' ? 'Fon Perdeler' : locale === 'ru' ? 'Шторы блэкаут' : 'Blackout Curtains',
            href: `/${locale}/product/fabric?fabric_type=blackout`,
            image: '/media/header_pictures/curtain_blackout.avif',
            links: [
                { href: `/${locale}/product/fabric?fabric_type=blackout`, label: locale === 'tr' ? 'Tüm Fon Perdeler' : locale === 'ru' ? 'Все шторы блэкаут' : 'All Blackout Curtains' },
            ],
        },
        {
            title: locale === 'tr' ? 'Rustik Perdeler' : locale === 'ru' ? 'Рустикальные шторы' : 'Rustic Curtains',
            href: `/${locale}/product/ready-made_curtain`,
            image: 'https://demfiratkarven.b-cdn.net/media/product_images/product_RK72010/rk72010gw-08-white-sheer-floral-dandelion-embroidered-curtain-grommet-header-installation-top.avif',
            links: [
                { href: `/${locale}/product/ready-made_curtain`, label: locale === 'tr' ? 'Tüm Rustik Perdeler' : locale === 'ru' ? 'Все рустикальные шторы' : 'All Rustic Curtains' },
            ],
        },
    ];
}

export type TopNavItem = { href: string; label: string };

export function getTopNavItems(locale: string): TopNavItem[] {
    return [
        { href: `/${locale}/product/bedding`, label: locale === 'tr' ? 'Yatak Odası' : locale === 'ru' ? 'Спальня' : 'Bedroom' },
    ];
}

import { titleCase } from '@/lib/functions';

// Single source of truth for product listing route keys (/product/<key>).
//
// Most keys are a real product category the API knows ('fabric', 'bedding', ...).
// A few are *groups*: one listing page that pulls several categories together.
// Anything that needs to know "does this key cover more than one category?"
// asks here instead of testing for a specific key, so adding a group later
// means adding a row below rather than hunting down `=== 'curtain'` checks.

export type CategoryGroup = {
    /** Real API categories this listing fetches, in display order. */
    categories: string[];
    /** Localized listing title; falls back to the generic label. */
    names?: Record<string, string>;
    /** Show the tulle / rustic tabs above the grid. */
    curtainTabs?: boolean;
};

export const CATEGORY_GROUPS: Record<string, CategoryGroup> = {
    // The top-menu "Perdeler / Curtains" landing page.
    curtain: {
        categories: ['fabric', 'ready-made_curtain'],
        names: { tr: 'Perdeler', en: 'Curtains', ru: 'Шторы', pl: 'Zasłony' },
        curtainTabs: true,
    },
    // Site search results — same catalogue, filtered client-side by ?search=.
    search: {
        categories: ['fabric', 'ready-made_curtain'],
    },
};

/** Localized titles for single-category listings. */
export const CATEGORY_NAMES: Record<string, Record<string, string>> = {
    fabric: {
        tr: 'Kumaşlar & Tül Perdeler',
        en: 'Fabrics & Tulle Curtains',
        ru: 'Ткани и Тюлевые Шторы',
        pl: 'Tkaniny i Firany',
    },
    'ready-made_curtain': {
        tr: 'Hazır Perdeler',
        en: 'Ready Made Curtains',
        ru: 'Готовые Шторы',
        pl: 'Gotowe Zasłony',
    },
    bedding: {
        tr: 'Nevresim Takımları',
        en: 'Bedding',
        ru: 'Постельное бельё',
        pl: 'Pościel',
    },
    throw: {
        tr: 'Battaniyeler',
        en: 'Throws',
        ru: 'Пледы',
        pl: 'Narzuty i Koce',
    },
};

/** One short line per category, shown on the category cards. */
export const CATEGORY_DESCRIPTIONS: Record<string, Record<string, string>> = {
    curtain: {
        tr: 'Tül, fon ve hazır perdeler bir arada.',
        en: 'Tulle, blackout and ready-made curtains.',
        ru: 'Тюль, блэкаут и готовые шторы.',
        pl: 'Firany, zasłony zaciemniające i gotowe.',
    },
    fabric: {
        tr: 'Metreyle nakışlı, düz ve fon perdelik kumaşlar.',
        en: 'Embroidered, solid and blackout fabrics by the metre.',
        ru: 'Вышитые, гладкие ткани и блэкаут на метраж.',
        pl: 'Tkaniny haftowane, gładkie i zaciemniające na metry.',
    },
    'ready-made_curtain': {
        tr: 'Dikişi tamamlanmış, asmaya hazır perdeler.',
        en: 'Fully finished curtains, ready to hang.',
        ru: 'Полностью готовые шторы — осталось только повесить.',
        pl: 'W pełni wykończone zasłony, gotowe do zawieszenia.',
    },
    throw: {
        tr: 'Koltuk ve yatak için yumuşak battaniyeler.',
        en: 'Soft throws for the sofa, armchair and bed.',
        ru: 'Мягкие пледы для дивана, кресла и кровати.',
        pl: 'Miękkie narzuty i koce na sofę, fotel i łóżko.',
    },
    bedding: {
        tr: 'Yatak odanız için saten nevresim takımları.',
        en: 'Sateen duvet cover sets for the bedroom.',
        ru: 'Комплекты постельного белья из сатина для спальни.',
        pl: 'Satynowe komplety pościeli do sypialni.',
    },
};

/** True when the key is a listing that mixes several categories. */
export function isCategoryGroup(key?: string | null): boolean {
    return !!key && key in CATEGORY_GROUPS;
}

/** The API categories a listing page should fetch for this key. */
export function resolveCategories(key: string): string[] {
    return CATEGORY_GROUPS[key]?.categories ?? [key];
}

/** Localized title for a listing key; a key without one shows as readable words. */
export function getCategoryName(key: string | null | undefined, locale: string): string {
    const names = key ? CATEGORY_GROUPS[key]?.names ?? CATEGORY_NAMES[key] : undefined;
    return names?.[locale] ?? names?.en ?? (key ? titleCase(key.replace(/_/g, ' ')) : 'Products');
}

/** Localized card description for a listing key; empty when it has none. */
export function getCategoryDescription(key: string, locale: string): string {
    const descriptions = CATEGORY_DESCRIPTIONS[key];
    return descriptions?.[locale] ?? descriptions?.en ?? '';
}

/** Whether the tulle / rustic tabs belong above this listing's grid. */
export function hasCurtainTabs(key?: string | null): boolean {
    return !!key && !!CATEGORY_GROUPS[key]?.curtainTabs;
}

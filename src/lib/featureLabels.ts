// How a product's features read in the shopper's language. The product page
// and the catalog PDF both word them from here, so they say the same thing.
import { translateTextSync } from '@/lib/translate';

type Words = { en: string; tr: string; ru: string; pl: string };

const word = (words: Words, locale: string) => words[locale as keyof Words] ?? words.en;

const NO_IRON: Words = { en: 'No Iron Needed', tr: 'Ütü Gerektirmez', ru: 'Не требует глажки', pl: 'Nie wymaga prasowania' };
const WRINKLE_FREE: Words = { en: 'Wrinkle Free', tr: 'Kırışmaz', ru: 'Не мнётся', pl: 'Nie gniecie się' };
const SHIPS_IN_24H: Words = { en: 'Ships in 24h', tr: 'Ertesi Gün Kargoda', ru: 'Отправка за 24 часа', pl: 'Wysyłka w 24h' };

const YEARS: Record<string, Partial<Record<Intl.LDMLPluralRule, string>>> = {
  en: { one: 'Year', other: 'Years' },
  tr: { other: 'Yıl' },
  ru: { one: 'год', few: 'года', many: 'лет', other: 'года' },
  pl: { one: 'rok', few: 'lata', many: 'lat', other: 'roku' },
};

/** "2" → "2 Years", "2 Yıl", "2 года"; anything but a number is worded as it is. */
function yearsLabel(value: string, locale: string): string {
  const years = Number(value);
  if (!value.trim() || !Number.isFinite(years)) return translateTextSync(value, locale);
  const lang = YEARS[locale] ? locale : 'en';
  return `${years} ${YEARS[lang][new Intl.PluralRules(lang).select(years)] ?? YEARS[lang].other}`;
}

function warrantyBadge(value: string, locale: string): string {
  const years = yearsLabel(value, locale);
  if (locale === 'tr') return `${years} Garanti`;
  if (locale === 'ru') return `${years} гарантии`;
  if (locale === 'pl') return `${years} gwarancji`;
  return `${value} Year Warranty`;
}

function sheernessLabel(value: string, locale: string): string {
  const level = parseInt(value);
  const key = ['sheer', 'semi-sheer', 'light filtering', 'blackout'][level - 1];
  return translateTextSync(key ?? value.toLowerCase(), locale);
}

function panelTypeLabel(value: string, locale: string, short?: boolean): string {
  // "rod pocket", or "rod_pocket" as older values spell it.
  const v = value.toLowerCase().trim().replace(/\s+/g, '_');
  if (v === 'grommet') {
    return word({ en: 'Grommet', tr: short ? 'Halkalı' : 'Halkalı (Grommet)', ru: 'Люверсы', pl: short ? 'Oczka' : 'Oczka (Grommet)' }, locale);
  }
  if (v === 'rod_pocket') {
    return word({ en: 'Rod Pocket', tr: short ? 'Büzgülü' : 'Büzgülü (Rod Pocket)', ru: 'Кулиска', pl: short ? 'Tunel' : 'Tunel (Rod Pocket)' }, locale);
  }
  return translateTextSync(value, locale);
}

function numberOfPanelsLabel(value: string, locale: string, short?: boolean): string {
  if (value !== '2') return translateTextSync(value, locale);
  return short
    ? word({ en: '2 Panels', tr: '2 Kanat', ru: '2 панели', pl: '2 panele' }, locale)
    : word({ en: '2 Panels (Pair)', tr: '2 Kanat', ru: '2 панели (пара)', pl: '2 panele (para)' }, locale);
}

/** The words under a feature's icon, which stand without the feature's name: "2 Year Warranty". */
export function featureBadgeLabel(name: string, value: string, locale: string): string {
  const n = name.toLowerCase();
  if (n === 'sheerness_level') return sheernessLabel(value, locale);
  if (n === 'panel_type' || n === 'header') return panelTypeLabel(value, locale, true);
  if (n === 'number_of_panels' || n === 'number_of_panel') return numberOfPanelsLabel(value, locale, true);
  if (n === 'care' && value.toLowerCase().includes('none iron')) return word(NO_IRON, locale);
  if (n === 'wrinkle_resistance') return word(WRINKLE_FREE, locale);
  if (n === 'fast_shipping') return word(SHIPS_IN_24H, locale);
  if (n === 'warranty') return warrantyBadge(value, locale);
  return value;
}

/** A feature's value as it reads beside the feature's name: "Warranty: 2 Years". */
export function featureValueLabel(name: string, value: string, locale: string): string {
  const n = name.toLowerCase();
  const yes = value.toLowerCase() === 'yes';
  if (n === 'sheerness_level') return sheernessLabel(value, locale);
  if (n === 'panel_type' || n === 'header') return panelTypeLabel(value, locale);
  if (n === 'number_of_panels' || n === 'number_of_panel') return numberOfPanelsLabel(value, locale);
  if (n === 'warranty') return yearsLabel(value, locale);
  const plain = translateTextSync(value, locale);
  const spelledOut = !yes ? null : n === 'fast_shipping' ? word(SHIPS_IN_24H, locale)
    : n === 'wrinkle_resistance' ? word(WRINKLE_FREE, locale) : null;
  // Where the feature's name already says it ("Kırışmaz"), a plain yes follows.
  return spelledOut && spelledOut !== translateTextSync(name, locale) ? spelledOut : plain;
}

// What a visitor reads when a request fails, in the language of the page.
// Our own API routes answer with a code ('server'); the ERP answers with a
// fixed English sentence. Both are looked up here, and anything else (a stack
// trace, a sentence in some other language) gives way to the page's own words.

type Words = { en: string; tr: string; ru: string; pl: string };

const SERVER: Words = {
  en: 'Something went wrong on our side. Please try again.',
  tr: 'Bir hata oluştu. Lütfen tekrar deneyin.',
  ru: 'Произошла ошибка на нашей стороне. Пожалуйста, попробуйте ещё раз.',
  pl: 'Wystąpił błąd po naszej stronie. Spróbuj ponownie.',
};
const EMAIL_TAKEN: Words = {
  en: 'This email address is already registered.',
  tr: 'Bu e-posta adresi zaten kayıtlı.',
  ru: 'Этот адрес электронной почты уже зарегистрирован.',
  pl: 'Ten adres e-mail jest już zarejestrowany.',
};
const LINK_EXPIRED: Words = {
  en: 'This link is invalid or has expired.',
  tr: 'Bu bağlantı geçersiz veya süresi dolmuş.',
  ru: 'Ссылка недействительна или срок её действия истёк.',
  pl: 'Ten link jest nieprawidłowy lub wygasł.',
};

const text: Record<string, Words> = {
  // Codes our API routes answer with
  server: SERVER,
  bot: {
    en: 'This looked like automated activity. Please try again.',
    tr: 'Bot aktivitesi tespit edildi. Lütfen tekrar deneyin.',
    ru: 'Запрос похож на автоматический. Пожалуйста, попробуйте ещё раз.',
    pl: 'Zapytanie wygląda na automatyczne. Spróbuj ponownie.',
  },
  unverified: {
    en: 'We could not verify the request. Please refresh the page and try again.',
    tr: 'Doğrulama başarısız. Sayfayı yenileyip tekrar deneyin.',
    ru: 'Не удалось проверить запрос. Обновите страницу и попробуйте ещё раз.',
    pl: 'Nie udało się zweryfikować zapytania. Odśwież stronę i spróbuj ponownie.',
  },
  order_lookup_failed: {
    en: 'We could not look up the order. Please try again.',
    tr: 'Sipariş sorgulanamadı. Lütfen tekrar deneyin.',
    ru: 'Не удалось найти информацию о заказе. Попробуйте ещё раз.',
    pl: 'Nie udało się sprawdzić zamówienia. Spróbuj ponownie.',
  },
  no_picture: {
    en: 'The picture could not be made. Try a photo of a room with a window.',
    tr: 'Görsel oluşturulamadı. Pencereli bir oda fotoğrafı deneyin.',
    ru: 'Не удалось создать изображение. Попробуйте фото комнаты с окном.',
    pl: 'Nie udało się utworzyć obrazu. Spróbuj zdjęcia pokoju z oknem.',
  },

  'Invalid or expired token': LINK_EXPIRED,
  'Invalid token type': LINK_EXPIRED,

  // Sentences the ERP answers with
  'Email already registered': EMAIL_TAKEN,
  // The site signs people up with their email as the username.
  'Username already taken': EMAIL_TAKEN,
  'This email address is already registered': EMAIL_TAKEN,
  'This phone number is already registered': {
    en: 'This phone number is already registered.',
    tr: 'Bu telefon numarası zaten kayıtlı.',
    ru: 'Этот номер телефона уже зарегистрирован.',
    pl: 'Ten numer telefonu jest już zarejestrowany.',
  },
  'Invalid email address': {
    en: 'Please enter a valid email address.',
    tr: 'Geçerli bir e-posta adresi girin.',
    ru: 'Введите действительный адрес электронной почты.',
    pl: 'Podaj prawidłowy adres e-mail.',
  },
  'Invalid phone number': {
    en: 'Please enter a valid phone number.',
    tr: 'Geçerli bir telefon numarası girin.',
    ru: 'Введите действительный номер телефона.',
    pl: 'Podaj prawidłowy numer telefonu.',
  },
  'Current password is incorrect': {
    en: 'The current password is incorrect.',
    tr: 'Mevcut şifre yanlış.',
    ru: 'Текущий пароль указан неверно.',
    pl: 'Aktualne hasło jest nieprawidłowe.',
  },
  'You must purchase this product before leaving a review': {
    en: 'You can review a product once you have bought it.',
    tr: 'Bir ürünü değerlendirmek için önce satın almış olmanız gerekir.',
    ru: 'Оставить отзыв можно только после покупки товара.',
    pl: 'Opinię można dodać dopiero po zakupie produktu.',
  },
  'You have already reviewed this product': {
    en: 'You have already reviewed this product.',
    tr: 'Bu ürünü zaten değerlendirdiniz.',
    ru: 'Вы уже оставили отзыв об этом товаре.',
    pl: 'Ten produkt został już przez Ciebie oceniony.',
  },
};

// The ERP words sign-up errors in Turkish for a visitor on the Turkish pages.
text['Bu e-posta adresi zaten kayıtlı'] = text['This email address is already registered'];
text['Bu telefon numarası zaten kayıtlı'] = text['This phone number is already registered'];
text['Geçersiz e-posta adresi'] = text['Invalid email address'];
text['Geçersiz telefon numarası'] = text['Invalid phone number'];

/** `error` in the page's language; `fallback` (already in it) when unknown. */
export function errorText(error: unknown, locale: string, fallback?: string): string {
  const words = typeof error === 'string' && Object.hasOwn(text, error) ? text[error] : undefined;
  const pick = (w: Words) => w[locale as keyof Words] ?? w.en;
  return words ? pick(words) : fallback ?? pick(SERVER);
}

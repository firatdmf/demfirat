// The emails of signing up and of a forgotten password, in the language the
// visitor was using the site in. Their links open the page in that language.

const text = {
  en: {
    verifySubject: 'Verify Your Email',
    verifyHeading: 'Welcome to DEMFIRAT!',
    verifyBody: 'Please verify your email address by clicking the link below:',
    verifyExpiry: 'This link will expire in 24 hours.',
    resetSubject: 'Reset Your Password',
    hello: 'Hello',
    resetBody: 'You requested a password reset.',
    username: 'Your username:',
    resetLink: 'Click the link below to reset your password:',
    resetExpiry: 'This link will expire in 1 hour.',
  },
  tr: {
    verifySubject: 'E-posta Adresinizi Doğrulayın',
    verifyHeading: "DEMFIRAT'a hoş geldiniz!",
    verifyBody: 'E-posta adresinizi doğrulamak için aşağıdaki bağlantıya tıklayın:',
    verifyExpiry: 'Bu bağlantı 24 saat geçerlidir.',
    resetSubject: 'Şifrenizi Sıfırlayın',
    hello: 'Merhaba',
    resetBody: 'Şifre sıfırlama talebinde bulundunuz.',
    username: 'Kullanıcı adınız:',
    resetLink: 'Şifrenizi sıfırlamak için aşağıdaki bağlantıya tıklayın:',
    resetExpiry: 'Bu bağlantı 1 saat geçerlidir.',
  },
  ru: {
    verifySubject: 'Подтвердите адрес электронной почты',
    verifyHeading: 'Добро пожаловать в DEMFIRAT!',
    verifyBody: 'Чтобы подтвердить адрес электронной почты, перейдите по ссылке:',
    verifyExpiry: 'Ссылка действительна 24 часа.',
    resetSubject: 'Сброс пароля',
    hello: 'Здравствуйте',
    resetBody: 'Вы запросили сброс пароля.',
    username: 'Ваше имя пользователя:',
    resetLink: 'Чтобы задать новый пароль, перейдите по ссылке:',
    resetExpiry: 'Ссылка действительна 1 час.',
  },
  pl: {
    verifySubject: 'Potwierdź swój adres e-mail',
    verifyHeading: 'Witamy w DEMFIRAT!',
    verifyBody: 'Aby potwierdzić adres e-mail, kliknij poniższy link:',
    verifyExpiry: 'Link jest ważny przez 24 godziny.',
    resetSubject: 'Zresetuj hasło',
    hello: 'Dzień dobry',
    resetBody: 'Otrzymaliśmy prośbę o zresetowanie hasła.',
    username: 'Twoja nazwa użytkownika:',
    resetLink: 'Aby zresetować hasło, kliknij poniższy link:',
    resetExpiry: 'Link jest ważny przez 1 godzinę.',
  },
};

type Lang = keyof typeof text;

function langOf(locale: unknown): Lang {
  return locale === 'tr' || locale === 'ru' || locale === 'pl' ? locale : 'en';
}

/** What a visitor typed, safe to place inside the email's HTML. */
function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// English is the site's default language and carries no prefix.
function pageUrl(page: string, token: string, lang: Lang): string {
  return `${process.env.NEXT_PUBLIC_BASE_URL}${lang === 'en' ? '' : `/${lang}`}/${page}?token=${token}`;
}

export function verifyEmail(token: string, locale: unknown) {
  const lang = langOf(locale);
  const t = text[lang];
  const url = pageUrl('verify-email', token, lang);
  return {
    subject: t.verifySubject,
    html: `
        <h1>${t.verifyHeading}</h1>
        <p>${t.verifyBody}</p>
        <a href="${url}">${url}</a>
        <p>${t.verifyExpiry}</p>
      `,
  };
}

export function resetPasswordEmail(user: { name: string; username: string }, token: string, locale: unknown) {
  const lang = langOf(locale);
  const t = text[lang];
  const url = pageUrl('reset-password', token, lang);
  return {
    subject: t.resetSubject,
    html: `
        <p>${t.hello} <strong>${escapeHtml(user.name)}</strong>,</p>
        <p>${t.resetBody}</p>
        <p><strong>${t.username}</strong> ${escapeHtml(user.username)}</p>
        <p>${t.resetLink}</p>
        <a href="${url}">${url}</a>
        <p>${t.resetExpiry}</p>
      `,
  };
}

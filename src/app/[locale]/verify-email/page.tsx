"use client";
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { errorText } from '@/lib/errorText';
import { FaCheckCircle, FaTimesCircle } from 'react-icons/fa';

const text = {
    en: {
        working: "Verifying...",
        badLink: "Invalid verification link.",
        doneTitle: "Verified!",
        done: "Email verified successfully! You can now log in.",
        goToLogin: "Go to Login",
        failedTitle: "Verification Failed",
        failed: "We could not verify your email address.",
        back: "Back to Login",
        error: "An error occurred. Please try again.",
    },
    tr: {
        working: "Doğrulanıyor...",
        badLink: "Geçersiz doğrulama bağlantısı.",
        doneTitle: "Doğrulandı!",
        done: "E-posta adresiniz doğrulandı! Artık giriş yapabilirsiniz.",
        goToLogin: "Giriş Yap",
        failedTitle: "Doğrulama Başarısız",
        failed: "E-posta adresiniz doğrulanamadı.",
        back: "Girişe Dön",
        error: "Bir hata oluştu. Lütfen tekrar deneyin.",
    },
    ru: {
        working: "Проверяем...",
        badLink: "Недействительная ссылка для подтверждения.",
        doneTitle: "Подтверждено!",
        done: "Адрес электронной почты подтверждён! Теперь вы можете войти.",
        goToLogin: "Перейти ко входу",
        failedTitle: "Не удалось подтвердить",
        failed: "Не удалось подтвердить адрес электронной почты.",
        back: "Вернуться ко входу",
        error: "Произошла ошибка. Попробуйте ещё раз.",
    },
    pl: {
        working: "Weryfikacja...",
        badLink: "Nieprawidłowy link weryfikacyjny.",
        doneTitle: "Potwierdzono!",
        done: "Adres e-mail został potwierdzony! Możesz się teraz zalogować.",
        goToLogin: "Przejdź do logowania",
        failedTitle: "Weryfikacja nie powiodła się",
        failed: "Nie udało się potwierdzić adresu e-mail.",
        back: "Powrót do logowania",
        error: "Wystąpił błąd. Spróbuj ponownie.",
    },
};

export default function VerifyEmailPage() {
    const locale = useLocale();
    const t = text[locale as keyof typeof text] || text.en;
    const searchParams = useSearchParams();
    const router = useRouter();
    const token = searchParams.get('token');
    const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (!token) {
            setStatus('error');
            setMessage(t.badLink);
            return;
        }

        const verify = async () => {
            try {
                const res = await fetch('/api/auth/verify-email', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ token }),
                });

                const data = await res.json();

                if (res.ok) {
                    setStatus('success');
                    setMessage(t.done);
                } else {
                    setStatus('error');
                    setMessage(errorText(data.error, locale, t.failed));
                }
            } catch (error) {
                setStatus('error');
                setMessage(t.error);
            }
        };

        verify();
    }, [token, locale, t]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-xl shadow-lg text-center">
                {status === 'loading' && (
                    <div className="animate-pulse">
                        <h2 className="text-2xl font-bold text-gray-900">{t.working}</h2>
                    </div>
                )}

                {status === 'success' && (
                    <div>
                        <FaCheckCircle className="mx-auto h-16 w-16 text-green-500 mb-4" />
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t.doneTitle}</h2>
                        <p className="text-gray-600 mb-6">{message}</p>
                        <Link
                            href={`/${locale}/login`}
                            className="inline-flex items-center justify-center px-5 py-3 border border-transparent text-base font-medium rounded-md text-white bg-gold hover:bg-gold-dark transition-colors"
                        >
                            {t.goToLogin}
                        </Link>
                    </div>
                )}

                {status === 'error' && (
                    <div>
                        <FaTimesCircle className="mx-auto h-16 w-16 text-red-500 mb-4" />
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t.failedTitle}</h2>
                        <p className="text-gray-600 mb-6">{message}</p>
                        <Link
                            href={`/${locale}/login`}
                            className="text-gold hover:text-gold-dark font-medium"
                        >
                            {t.back}
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}

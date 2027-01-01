"use client";
import BrandLogo from '@/components/BrandLogo';
import { useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { errorText } from '@/lib/errorText';
import { FaLock, FaEye, FaEyeSlash } from 'react-icons/fa';
import classes from './page.module.css';

const text = {
    en: {
        badTitle: "Invalid Link",
        badText: "This password reset link is invalid or missing.",
        goToLogin: "Go to Login",
        mismatch: "Passwords do not match",
        tooShort: "Password must be at least 6 characters",
        done: "Password reset successfully!",
        redirecting: "Redirecting to login...",
        failed: "Failed to reset password",
        title: "Reset Password",
        subtitle: "Enter your new password below",
        newPassword: "New Password",
        confirmPassword: "Confirm New Password",
        resetting: "Resetting...",
        submit: "Reset Password",
        error: "An error occurred. Please try again.",
    },
    tr: {
        badTitle: "Geçersiz Bağlantı",
        badText: "Bu şifre sıfırlama bağlantısı geçersiz veya eksik.",
        goToLogin: "Giriş Yap",
        mismatch: "Şifreler eşleşmiyor",
        tooShort: "Şifre en az 6 karakter olmalıdır",
        done: "Şifreniz başarıyla sıfırlandı!",
        redirecting: "Giriş sayfasına yönlendiriliyorsunuz...",
        failed: "Şifre sıfırlanamadı",
        title: "Şifre Sıfırlama",
        subtitle: "Yeni şifrenizi aşağıya girin",
        newPassword: "Yeni Şifre",
        confirmPassword: "Yeni Şifreyi Onayla",
        resetting: "Sıfırlanıyor...",
        submit: "Şifreyi Sıfırla",
        error: "Bir hata oluştu. Lütfen tekrar deneyin.",
    },
    ru: {
        badTitle: "Недействительная ссылка",
        badText: "Ссылка для сброса пароля недействительна или отсутствует.",
        goToLogin: "Перейти ко входу",
        mismatch: "Пароли не совпадают",
        tooShort: "Пароль должен содержать не менее 6 символов",
        done: "Пароль успешно изменён!",
        redirecting: "Переходим на страницу входа...",
        failed: "Не удалось сбросить пароль",
        title: "Сброс пароля",
        subtitle: "Введите новый пароль",
        newPassword: "Новый пароль",
        confirmPassword: "Подтвердите новый пароль",
        resetting: "Сохранение...",
        submit: "Сбросить пароль",
        error: "Произошла ошибка. Попробуйте ещё раз.",
    },
    pl: {
        badTitle: "Nieprawidłowy link",
        badText: "Ten link do resetowania hasła jest nieprawidłowy lub niepełny.",
        goToLogin: "Przejdź do logowania",
        mismatch: "Hasła nie są takie same",
        tooShort: "Hasło musi mieć co najmniej 6 znaków",
        done: "Hasło zostało zresetowane!",
        redirecting: "Przekierowujemy do logowania...",
        failed: "Nie udało się zresetować hasła",
        title: "Resetowanie hasła",
        subtitle: "Wpisz poniżej nowe hasło",
        newPassword: "Nowe hasło",
        confirmPassword: "Potwierdź nowe hasło",
        resetting: "Resetowanie...",
        submit: "Zresetuj hasło",
        error: "Wystąpił błąd. Spróbuj ponownie.",
    },
};

export default function ResetPasswordPage() {
    const locale = useLocale();
    const t = text[locale as keyof typeof text] || text.en;
    const searchParams = useSearchParams();
    const router = useRouter();
    const token = searchParams.get('token');

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');

    if (!token) {
        return (
            <div className={classes.loginContainer}>
                <div className={classes.loginCard}>
                    <div className={classes.logoSection}>
                        <span className={classes.logoText}><BrandLogo stacked /></span>
                        <h1 className={classes.title} style={{ color: 'var(--error)' }}>{t.badTitle}</h1>
                        <p className={classes.subtitle}>{t.badText}</p>
                    </div>
                    <div className={classes.footer}>
                        <Link href={`/${locale}/login`} className={classes.backLink}>
                            {t.goToLogin}
                        </Link>
                    </div>
                </div>
                <div className={classes.backgroundPattern}></div>
            </div>
        );
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            setStatus('error');
            setMessage(t.mismatch);
            return;
        }

        if (password.length < 6) {
            setStatus('error');
            setMessage(t.tooShort);
            return;
        }

        setStatus('loading');
        setMessage('');

        try {
            const res = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, password }),
            });

            const data = await res.json();

            if (res.ok) {
                setStatus('success');
                setMessage(t.done);
                setTimeout(() => {
                    router.push(`/${locale}/login`);
                }, 3000);
            } else {
                setStatus('error');
                setMessage(errorText(data.error, locale, t.failed));
            }
        } catch (error) {
            setStatus('error');
            setMessage(t.error);
        }
    };

    return (
        <div className={classes.loginContainer}>
            <div className={classes.loginCard}>
                {/* Logo Section */}
                <div className={classes.logoSection}>
                    <span className={classes.logoText}><BrandLogo stacked /></span>
                    <h1 className={classes.title}>{t.title}</h1>
                    <p className={classes.subtitle}>{t.subtitle}</p>
                </div>

                {/* Messages */}
                {status === 'success' && (
                    <div className={classes.successMessage}>
                        <p>{message}</p>
                        <p style={{ fontSize: '13px', marginTop: '4px', opacity: 0.8 }}>{t.redirecting}</p>
                    </div>
                )}

                {status === 'error' && (
                    <div className={classes.errorMessage}>
                        {message}
                    </div>
                )}

                {status !== 'success' && (
                    <form onSubmit={handleSubmit} className={classes.form}>
                        <div className={classes.inputGroup}>
                            <div className={classes.inputWrapper}>
                                <FaLock className={classes.inputIcon} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder={t.newPassword}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className={classes.input}
                                    required
                                    disabled={status === 'loading'}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className={classes.togglePassword}
                                    tabIndex={-1}
                                >
                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                        </div>

                        <div className={classes.inputGroup}>
                            <div className={classes.inputWrapper}>
                                <FaLock className={classes.inputIcon} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder={t.confirmPassword}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className={classes.input}
                                    required
                                    disabled={status === 'loading'}
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className={classes.submitButton}
                            disabled={status === 'loading'}
                        >
                            {status === 'loading' ? t.resetting : t.submit}
                        </button>
                    </form>
                )}
            </div>

            {/* Background Decoration */}
            <div className={classes.backgroundPattern}></div>
        </div>
    );
}

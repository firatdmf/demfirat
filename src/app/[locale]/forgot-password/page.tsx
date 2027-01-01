"use client";
import BrandLogo from '@/components/BrandLogo';
import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { errorText } from '@/lib/errorText';
import { FaEnvelope, FaArrowLeft } from 'react-icons/fa';
import classes from './page.module.css';

const text = {
    en: {
        title: "Forgot Password?",
        subtitle: "Enter your email to reset your password",
        placeholder: "Enter your email address",
        sending: "Sending...",
        submit: "Send Reset Link",
        sent: "If an account exists for this address, we have sent it a reset link.",
        back: "← Back to Login",
        error: "An error occurred. Please try again.",
    },
    tr: {
        title: "Şifrenizi mi Unuttunuz?",
        subtitle: "Şifrenizi sıfırlamak için e-posta adresinizi girin",
        placeholder: "E-posta adresinizi girin",
        sending: "Gönderiliyor...",
        submit: "Sıfırlama Bağlantısı Gönder",
        sent: "Bu adrese ait bir hesap varsa sıfırlama bağlantısını gönderdik.",
        back: "← Girişe Dön",
        error: "Bir hata oluştu. Lütfen tekrar deneyin.",
    },
    ru: {
        title: "Забыли пароль?",
        subtitle: "Введите адрес электронной почты, чтобы сбросить пароль",
        placeholder: "Введите адрес электронной почты",
        sending: "Отправка...",
        submit: "Отправить ссылку",
        sent: "Если для этого адреса есть аккаунт, мы отправили на него ссылку для сброса пароля.",
        back: "← Вернуться ко входу",
        error: "Произошла ошибка. Попробуйте ещё раз.",
    },
    pl: {
        title: "Nie pamiętasz hasła?",
        subtitle: "Podaj swój e-mail, aby zresetować hasło",
        placeholder: "Podaj swój adres e-mail",
        sending: "Wysyłanie...",
        submit: "Wyślij link",
        sent: "Jeśli istnieje konto z tym adresem, wysłaliśmy na niego link do zresetowania hasła.",
        back: "← Powrót do logowania",
        error: "Wystąpił błąd. Spróbuj ponownie.",
    },
};

export default function ForgotPasswordPage() {
    const locale = useLocale();
    const t = text[locale as keyof typeof text] || text.en;
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus('loading');
        setMessage('');

        try {
            const res = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, locale }),
            });

            const data = await res.json();

            if (res.ok) {
                setStatus('success');
                setMessage(t.sent);
            } else {
                setStatus('error');
                setMessage(errorText(data.error, locale, t.error));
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
                    </div>
                )}

                {status === 'error' && (
                    <div className={classes.errorMessage}>
                        {message}
                    </div>
                )}

                {status === 'success' ? (
                    <div className={classes.footer}>
                        <Link href={`/${locale}/login`} className={classes.backLink}>
                            {t.back}
                        </Link>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className={classes.form}>
                        <div className={classes.inputGroup}>
                            <div className={classes.inputWrapper}>
                                <FaEnvelope className={classes.inputIcon} />
                                <input
                                    type="email"
                                    placeholder={t.placeholder}
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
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
                            {status === 'loading' ? t.sending : t.submit}
                        </button>

                        <div className={classes.footer}>
                            <Link href={`/${locale}/login`} className={classes.backLink}>
                                {t.back}
                            </Link>
                        </div>
                    </form>
                )}
            </div>

            {/* Background Decoration */}
            <div className={classes.backgroundPattern}></div>
        </div>
    );
}

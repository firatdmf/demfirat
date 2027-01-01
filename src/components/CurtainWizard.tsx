'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useLocale, useTranslations } from 'next-intl';
import { Product, ProductVariant } from '@/lib/interfaces';
import { trackEnterMeasurements, trackSelectPleat } from '@/lib/tracking';
import classes from './CurtainWizard.module.css';

type PleatType = 'flat' | 'kanun' | 'pipe' | 'water_wave' | 'american';

interface CurtainWizardProps {
    product: Product;
    selectedVariant?: ProductVariant;
    unitPrice: number;
    onAddToCart: (data: any, totalPrice: number, quantity: number, isBuyNow: boolean) => void;
    selectedAttributes?: { [key: string]: string };
    forceOpen?: boolean;
    hideHeader?: boolean;
    isFavorite?: boolean;
    onToggleFavorite?: (e: React.MouseEvent) => void;
    onSizeGuideClick?: () => void;
    onPleatGuideClick?: () => void;
    /** Display unit for the width/height dropdowns — driven by the same
     *  IN/CM toggle shown above the wizard on the product page. Measurements
     *  are always stored and priced in cm internally; only the dropdown
     *  labels/steps change. Defaults by locale when not supplied. */
    sizeUnit?: 'cm' | 'in';
}

export default function CurtainWizard({
    product, selectedVariant, unitPrice, onAddToCart, selectedAttributes = {},
    isFavorite = false, onToggleFavorite, onSizeGuideClick, onPleatGuideClick, sizeUnit
}: CurtainWizardProps) {
    const locale = useLocale();
    const t = useTranslations('CustomCurtain');
    const { convertPrice } = useCurrency();
    const unit: 'cm' | 'in' = sizeUnit ?? (locale === 'tr' ? 'cm' : 'in');
    const cmToInch = (cm: number) => cm / 2.54;
    const inchToCm = (inch: number) => inch * 2.54;

    const [width, setWidth] = useState('');
    const [height, setHeight] = useState('');
    const [toast, setToast] = useState<string | null>(null);
    const toastTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
    const [dimMissing, setDimMissing] = useState(false);
    const showToast = (msg: string) => {
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        setToast(msg);
        toastTimeoutRef.current = setTimeout(() => setToast(null), 3500);
    };

    // Default config: Düz Pile (flat), Sık Pile (1x3)
    const [pleatType, setPleatType] = useState<PleatType>('flat');
    const [pleatDensity, setPleatDensity] = useState<string>('1x3');

    // Mounting Type
    const [mountingType, setMountingType] = useState<'cornice' | 'rustic'>('cornice');

    const [quantity, setQuantity] = useState<number>(1);
    const handleIncrement = () => setQuantity(prev => prev + 1);
    const handleDecrement = () => setQuantity(prev => (prev > 1 ? prev - 1 : 1));

    const [showAdvanced, setShowAdvanced] = useState(false);

    const [heightError, setHeightError] = useState<string | null>(null);
    const [stockError, setStockError] = useState<string | null>(null);

    // Max height from attributes
    const maxHeight = useMemo(() => {
        const heightKey = Object.keys(selectedAttributes).find(k =>
            ['height', 'boy', 'yükseklik'].includes(k.toLowerCase())
        );
        let maxH = 320; // Default max height
        if (heightKey) {
            const m = selectedAttributes[heightKey].match(/(\d+(\.\d+)?)/);
            if (m) maxH = parseFloat(m[0]);
        }
        return maxH;
    }, [selectedAttributes]);

    useEffect(() => {
        if (!height) { setHeightError(null); return; }
        setHeightError(parseFloat(height) > maxHeight
            ? t('maxHeightError', { max: maxHeight })
            : null);
    }, [height, maxHeight, t]);

    // Width/height dropdown options — values are always cm (used for the
    // fabric/price math below), only the displayed label + step changes
    // between whole centimeters and whole inches.
    const widthOptions = useMemo(() => {
        if (unit === 'in') {
            const minIn = Math.round(cmToInch(50));
            const maxIn = Math.round(cmToInch(1000));
            return Array.from({ length: maxIn - minIn + 1 }, (_, i) => minIn + i).map(inch => ({
                value: inchToCm(inch).toFixed(1),
                label: `${inch}″`,
            }));
        }
        return Array.from({ length: 951 }, (_, i) => 50 + i).map(w => ({ value: String(w), label: `${w} cm` }));
    }, [unit]);

    const heightOptions = useMemo(() => {
        if (unit === 'in') {
            const minIn = Math.round(cmToInch(50));
            const maxIn = Math.floor(cmToInch(maxHeight));
            return Array.from({ length: Math.max(0, maxIn - minIn + 1) }, (_, i) => minIn + i).map(inch => ({
                value: inchToCm(inch).toFixed(1),
                label: `${inch}″`,
            }));
        }
        return Array.from({ length: Math.max(0, maxHeight - 49) }, (_, i) => 50 + i)
            .filter(h => h <= maxHeight)
            .map(h => ({ value: String(h), label: `${h} cm` }));
    }, [unit, maxHeight]);

    // Toggling the unit changes the option strings (e.g. "127" cm vs "127.0"
    // from an inch step), so a previously-picked value can stop matching any
    // <option> and the <select> would appear to blank out. Snap the stored
    // cm value to the nearest option in the new list so the pick survives
    // the toggle. Deliberately keyed only on `unit` — not on maxHeight
    // changes, which already surface as heightError instead of clamping.
    const prevUnitRef = useRef(unit);
    useEffect(() => {
        if (prevUnitRef.current === unit) return;
        prevUnitRef.current = unit;
        const snapToNearest = (currentCm: string, options: { value: string }[]) => {
            if (!currentCm || options.length === 0) return currentCm;
            const current = parseFloat(currentCm);
            if (isNaN(current)) return currentCm;
            let best = options[0].value;
            let bestDiff = Infinity;
            for (const opt of options) {
                const diff = Math.abs(parseFloat(opt.value) - current);
                if (diff < bestDiff) { bestDiff = diff; best = opt.value; }
            }
            return best;
        };
        setWidth(w => snapToNearest(w, widthOptions));
        setHeight(h => snapToNearest(h, heightOptions));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [unit]);

    // Price and Fabric Calculation (Mounting=Cornice, Wing=Single fixed implicitly)
    const densityMult = useMemo(() => {
        if (!pleatDensity || pleatDensity === '0') return 1;
        const p = pleatDensity.split('x');
        return p.length === 2 ? parseFloat(p[1]) : 1;
    }, [pleatDensity]);

    const fabricNeededPerCurtain = useMemo(() => {
        if (!width) return 0;
        const wm = parseFloat(width) / 100;
        return wm * densityMult;
    }, [width, densityMult]);

    const totalFabricNeeded = fabricNeededPerCurtain * quantity;

    const unitPricePerCurtain = useMemo(() => {
        if (!width || !height) return 0;
        const fabricCost = fabricNeededPerCurtain * unitPrice;

        let pleatCost = 0;
        if (pleatType) {
            const rate = ['american', 'water_wave'].includes(pleatType) ? 2.5 : (pleatDensity === '0' ? 0 : 2);
            pleatCost = fabricNeededPerCurtain * rate;
        }
        return fabricCost + pleatCost;
    }, [width, height, pleatType, pleatDensity, fabricNeededPerCurtain, unitPrice]);

    const totalPrice = unitPricePerCurtain * quantity;

    // Stock check
    useEffect(() => {
        if (!width || !height) { setStockError(null); return; }
        let avail = 0;
        if (selectedVariant?.variant_quantity) avail = Number(selectedVariant.variant_quantity);
        else if (product.available_quantity) avail = Number(product.available_quantity) / 100;
        else if (product.quantity) avail = Number(product.quantity) / 100;
        setStockError(totalFabricNeeded > avail
            ? t('insufficientStock', { required: totalFabricNeeded.toFixed(1), available: avail.toFixed(1) })
            : null);
    }, [totalFabricNeeded, width, height, selectedVariant, product, t]);

    const canSubmit = !!(width && height && !heightError && !stockError && totalPrice > 0);

    const handleFabricOnly = () => {
        if (!width || !height) {
            setDimMissing(true);
            showToast(locale === 'tr' ? 'Lütfen perde enini ve boyunu seçiniz.' : locale === 'ru' ? 'Выберите ширину и высоту шторы.' : locale === 'pl' ? 'Wybierz szerokość i wysokość zasłony.' : 'Please select curtain width and height.');
            return;
        }
        setDimMissing(false);
        // Fabric only: per curtain meters + 20cm fire (0.20m)
        const metersPerCurtain = fabricNeededPerCurtain + 0.20;
        const totalMeters = metersPerCurtain * quantity;
        const fabricOnlyPrice = totalMeters * unitPrice;

        onAddToCart({
            mountingType: 'none',
            pleatType: null,
            pleatDensity: '0',
            width,
            height,
            wingType: 'single',
            isCustomCurtain: false,
            isFabricOnly: true,
            fabricMeters: Number(totalMeters.toFixed(2)),
        }, fabricOnlyPrice, totalMeters, false);
    };

    const handleSubmit = (isBuyNow: boolean) => {
        if (!width || !height) {
            setDimMissing(true);
            showToast(locale === 'tr' ? 'Lütfen perde enini ve boyunu seçiniz.' : locale === 'ru' ? 'Выберите ширину и высоту шторы.' : locale === 'pl' ? 'Wybierz szerokość i wysokość zasłony.' : 'Please select curtain width and height.');
            return;
        }
        setDimMissing(false);
        if (heightError) {
            showToast(heightError);
            return;
        }
        if (stockError) {
            showToast(stockError);
            return;
        }
        if (totalPrice <= 0) return;

        trackEnterMeasurements(Number(width), Number(height), 'cornice');

        onAddToCart({
            mountingType,
            pleatType,
            pleatDensity,
            width,
            height,
            wingType: 'single',
            isCustomCurtain: true,
            fabricMeters: Number(fabricNeededPerCurtain.toFixed(2)) // Meters per curtain
        }, unitPricePerCurtain, quantity, isBuyNow);
    };

    const handleBasicPleatSelect = (density: string) => {
        setPleatDensity(density);
        setPleatType('flat'); // base pleat type for these
    };

    const handleAdvancedPleatSelect = (pType: PleatType) => {
        setPleatType(pType);
        // Force valid density for advanced pleat
        if (pType === 'american') setPleatDensity('1x3.5');
        else if (pType === 'water_wave') setPleatDensity('1x3');
        else if (['1x2', '1x2.5', '1x3'].includes(pleatDensity) === false) setPleatDensity('1x2.5');
    };

    const isBasicActive = (density: string) => pleatDensity === density && pleatType === 'flat';

    return (
        <div className={classes.simpleWizardWrapper}>
            {toast && (
                <div style={{
                    position: 'fixed', top: '50%', right: '24px', transform: 'translateY(-50%)',
                    zIndex: 9999, padding: '14px 24px', borderRadius: '12px',
                    background: 'var(--error-bg)', border: '1px solid var(--error-line)', color: 'var(--error)',
                    fontFamily: "'Montserrat', Arial, sans-serif", fontSize: '0.875rem', fontWeight: 600,
                    boxShadow: '0 8px 30px rgba(0,0,0,0.12)', display: 'flex', alignItems: 'center', gap: '10px',
                    maxWidth: 'min(380px, 90vw)', animation: 'toastSlide 0.3s ease-out',
                    cursor: 'pointer',
                }} onClick={() => setToast(null)}>
                    <span>⚠️</span>{toast}
                </div>
            )}
            <style>{`@keyframes toastSlide { from { opacity: 0; transform: translateY(-50%) translateX(20px); } to { opacity: 1; transform: translateY(-50%) translateX(0); } }`}</style>
            {/* Step 1: Dimensions */}
            <div className={classes.wizardSection}>
                <div className={classes.sectionTitleContainer}>
                    <div className={classes.sectionTitle}>
                        {locale === 'tr' ? 'Perde Eninizi ve Boyunuzu Seçiniz' : t('enterDimensions')}
                    </div>
                    {onSizeGuideClick && (
                        <span className={classes.sizeGuideLink} onClick={onSizeGuideClick}>
                            ({locale === 'tr' ? 'Ölçü Rehberi' : locale === 'ru' ? 'Таблица размеров' : locale === 'pl' ? 'Przewodnik po rozmiarach' : 'Size Guide'})
                        </span>
                    )}
                </div>
                <div className={classes.dimRowSelect}>
                    <div className={classes.dimGroup}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px', fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-dark)' }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                                <line x1="2" y1="12" x2="22" y2="12"></line>
                                <polygon points="6,8 2,12 6,16"></polygon>
                                <polygon points="18,8 22,12 18,16"></polygon>
                            </svg>
                            {unit === 'in'
                                ? (locale === 'tr' ? 'En Ölçüsü (inç)' : locale === 'ru' ? 'Ширина (дюймы)' : locale === 'pl' ? 'Szerokość (cale)' : 'Width (in)')
                                : (locale === 'tr' ? 'En Ölçüsü (cm)' : locale === 'ru' ? 'Ширина (см)' : locale === 'pl' ? 'Szerokość (cm)' : 'Width (cm)')}
                        </label>
                        <select className={`${classes.dimSelect} ${dimMissing && !width ? classes.dimInputError : ''}`} value={width} onChange={e => { setWidth(e.target.value); if (e.target.value) setDimMissing(false); }}>
                            <option value="" disabled>
                                {locale === 'tr' ? 'En Seçiniz'
                                    : locale === 'ru' ? (unit === 'in' ? 'Выберите ширину (дюймы)' : 'Выберите ширину (см)')
                                    : locale === 'pl' ? (unit === 'in' ? 'Wybierz szerokość (cale)' : 'Wybierz szerokość (cm)')
                                    : (unit === 'in' ? 'Select Width (in)' : 'Select Width (cm)')}
                            </option>
                            {widthOptions.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                    </div>
                    <div className={classes.dimGroup}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px', fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-dark)' }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                                <line x1="12" y1="2" x2="12" y2="22"></line>
                                <polygon points="8,6 12,2 16,6"></polygon>
                                <polygon points="8,18 12,22 16,18"></polygon>
                            </svg>
                            {unit === 'in'
                                ? (locale === 'tr' ? 'Boy Ölçüsü (inç)' : locale === 'ru' ? 'Высота (дюймы)' : locale === 'pl' ? 'Wysokość (cale)' : 'Height (in)')
                                : (locale === 'tr' ? 'Boy Ölçüsü (cm)' : locale === 'ru' ? 'Высота (см)' : locale === 'pl' ? 'Wysokość (cm)' : 'Height (cm)')}
                        </label>
                        <select className={`${classes.dimSelect} ${(heightError || (dimMissing && !height)) ? classes.dimInputError : ''}`} value={height} onChange={e => { setHeight(e.target.value); if (e.target.value) setDimMissing(false); }}>
                            <option value="" disabled>
                                {locale === 'tr' ? 'Boy Seçiniz'
                                    : locale === 'ru' ? (unit === 'in' ? 'Выберите высоту (дюймы)' : 'Выберите высоту (см)')
                                    : locale === 'pl' ? (unit === 'in' ? 'Wybierz wysokość (cale)' : 'Wybierz wysokość (cm)')
                                    : (unit === 'in' ? 'Select Height (in)' : 'Select Height (cm)')}
                            </option>
                            {heightOptions.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
                {heightError && <div className={classes.errText}>{heightError}</div>}
            </div>

            {/* Step 2: Pleat Density */}
            <div className={classes.wizardSection}>
                <div className={classes.sectionTitleContainer} style={{ marginTop: '0.5rem' }}>
                    <div className={classes.sectionTitle}>
                        {locale === 'tr' ? 'Pile Sıklığını Seçiniz' : t('choosePleatDensity')}
                    </div>
                    {onPleatGuideClick && (
                        <span className={classes.sizeGuideLink} onClick={onPleatGuideClick}>
                            ({locale === 'tr' ? 'Pile Rehberi' : locale === 'ru' ? 'Руководство по складкам' : locale === 'pl' ? 'Przewodnik po fałdach' : 'Pleat Guide'})
                        </span>
                    )}
                </div>
                <div
                    className={classes.densityGrid}
                    style={{
                        opacity: mountingType === 'rustic' ? 0.5 : 1,
                        pointerEvents: mountingType === 'rustic' ? 'none' : 'auto',
                        transition: 'opacity 0.2s'
                    }}
                >
                    <button className={`${classes.densityBtn} ${isBasicActive('0') ? classes.densityActive : ''}`}
                        onClick={() => handleBasicPleatSelect('0')}>
                        <span className={classes.densName}>{locale === 'tr' ? 'Düz Pile' : t('noPleat')}</span>
                    </button>
                    <button className={`${classes.densityBtn} ${isBasicActive('1x2') ? classes.densityActive : ''}`}
                        onClick={() => handleBasicPleatSelect('1x2')}>
                        <span className={classes.densName}>{locale === 'tr' ? 'Seyrek Pile' : locale === 'ru' ? 'Редкие складки' : locale === 'pl' ? 'Rzadkie fałdy' : 'Light'}</span>
                        <span className={classes.densRatio}>1x2</span>
                    </button>
                    <button className={`${classes.densityBtn} ${isBasicActive('1x2.5') ? classes.densityActive : ''}`}
                        onClick={() => handleBasicPleatSelect('1x2.5')}>
                        <span className={classes.densName}>{locale === 'tr' ? 'Normal Pile' : locale === 'ru' ? 'Обычные складки' : locale === 'pl' ? 'Normalne fałdy' : 'Normal'}</span>
                        <span className={classes.densRatio}>1x2.5</span>
                    </button>
                    <button className={`${classes.densityBtn} ${isBasicActive('1x3') ? classes.densityActive : ''}`}
                        style={{ position: 'relative' }}
                        onClick={() => handleBasicPleatSelect('1x3')}>
                        <span style={{
                            position: 'absolute', top: '-8px', right: '-6px',
                            background: 'var(--brand-dark)',
                            color: 'white', fontSize: '0.55rem', fontWeight: 700,
                            padding: '2px 6px', borderRadius: '10px',
                            letterSpacing: '0.02em', whiteSpace: 'nowrap',
                            boxShadow: '0 2px 4px color-mix(in srgb, var(--brand-dark) 30%, transparent)',
                        }}>
                            {locale === 'tr' ? 'ÖNERİLEN' : locale === 'ru' ? 'РЕКОМЕНДУЕТСЯ' : locale === 'pl' ? 'POLECANE' : 'RECOMMENDED'}
                        </span>
                        <span className={classes.densName}>{locale === 'tr' ? 'Sık Pile' : locale === 'ru' ? 'Частые складки' : locale === 'pl' ? 'Gęste fałdy' : 'Dense'}</span>
                        <span className={classes.densRatio}>1x3</span>
                    </button>
                </div>
            </div>

            {/* Advanced Toggle */}
            <div className={classes.advancedToggleWrapper} style={{ marginTop: '1rem' }}>
                <button className={classes.advancedToggleBtn} onClick={() => setShowAdvanced(!showAdvanced)}>
                    {showAdvanced ? '-' : '+'} {locale === 'tr' ? 'Ek Pile Özellikleri Ekle' : locale === 'ru' ? 'Дополнительные параметры складок' : locale === 'pl' ? 'Dodatkowe opcje fałd' : 'Advanced Pleat Options'}
                </button>
            </div>

            {
                showAdvanced && (
                    <div className={classes.advancedPleatsPanel}>
                        {/* 1. Pile Tipleri */}
                        <div
                            style={{
                                marginBottom: '1.5rem',
                                opacity: mountingType === 'rustic' ? 0.5 : 1,
                                pointerEvents: mountingType === 'rustic' ? 'none' : 'auto',
                                transition: 'opacity 0.2s'
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                                <div style={{ background: 'var(--brand-dark)', color: 'white', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 'bold' }}>1</div>
                                <span style={{ fontFamily: "var(--font-body, 'Montserrat', sans-serif)", fontSize: '0.9rem', fontWeight: 600 }}>{locale === 'tr' ? 'Pile Tipleri' : locale === 'ru' ? 'Типы складок' : locale === 'pl' ? 'Rodzaje fałd' : 'Pleat Types'}</span>
                            </div>
                            <div className={classes.imageGrid3}>
                                {([
                                    { v: 'flat' as PleatType, src: '/media/curtain-options/pleat-flat.jpg', alt: 'Flat', label: t('flat') },
                                    { v: 'kanun' as PleatType, src: '/media/curtain-options/pleat-kanun.jpg', alt: 'Kanun', label: t('kanun') },
                                    { v: 'pipe' as PleatType, src: '/media/curtain-options/pleat-pipe.jpg', alt: 'Pipe', label: t('pipe') },
                                    { v: 'water_wave' as PleatType, src: '/media/curtain-options/pleat-water-wave.jpg', alt: 'W.Wave', label: t('water_wave') },
                                    { v: 'american' as PleatType, src: '/media/curtain-options/pleat-american.jpg', alt: 'American', label: t('american') },
                                ]).map(opt => (
                                    <button
                                        key={opt.v}
                                        className={`${classes.imgCard} ${pleatType === opt.v ? classes.imgCardSelected : ''}`}
                                        onClick={() => handleAdvancedPleatSelect(opt.v)}
                                    >
                                        <div className={classes.imgWrap}>
                                            <img src={opt.src} alt={opt.alt} onError={e => { (e.currentTarget as HTMLImageElement).src = '/media/placeholder-curtain.jpg'; }} />
                                        </div>
                                        <span className={classes.imgLabel}>{opt.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* 2. Montaj Tipi (Rustik Checkbox) */}
                        <div style={{ pointerEvents: 'auto', opacity: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                                <div style={{ background: 'var(--brand-dark)', color: 'white', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 'bold' }}>2</div>
                                <span style={{ fontFamily: "var(--font-body, 'Montserrat', sans-serif)", fontSize: '0.9rem', fontWeight: 600 }}>{locale === 'tr' ? 'Montaj Tipi' : locale === 'ru' ? 'Тип крепления' : locale === 'pl' ? 'Typ montażu' : 'Mounting Type'}</span>
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', background: 'var(--primary-beige)', padding: '0.75rem', borderRadius: '8px', border: mountingType === 'rustic' ? '1px solid var(--brand-dark)' : '1px solid transparent' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontFamily: "var(--font-body, 'Montserrat', sans-serif)", fontSize: '0.85rem', fontWeight: 600, flex: 1 }}>
                                    <input
                                        type="checkbox"
                                        checked={mountingType === 'rustic'}
                                        onChange={(e) => {
                                            setMountingType(e.target.checked ? 'rustic' : 'cornice');
                                            if (e.target.checked) {
                                                setPleatDensity('0');
                                                setPleatType('flat');
                                            }
                                        }}
                                        style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--brand-dark)' }}
                                    />
                                    {locale === 'tr' ? 'Montaj Tipi Rustik Olsun' : locale === 'ru' ? 'Крепление «Рустик»' : locale === 'pl' ? 'Montaż rustykalny' : 'Use Rustic Mounting'}
                                </label>

                                {/* Decorative Mini Rustic Image */}
                                <div style={{ width: '80px', height: '80px', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--secondary-beige)', flexShrink: 0 }}>
                                    <img src="/media/curtain-options/rustic-mounting.jpg" alt="Rustic Mounting" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Total and Submit */}
            <div className={classes.wizardFooter}>
                {totalPrice > 0 && (
                    <div className={classes.priceBox}>
                        <div className={classes.priceRow}>
                            <span>{t('fabricUsage')}</span>
                            <span>{(fabricNeededPerCurtain * quantity).toFixed(2)} m (+20 cm)</span>
                        </div>
                        <div className={classes.priceTotalRow}>
                            <span>{locale === 'tr' ? 'Dikim dahil toplam fiyat' : locale === 'ru' ? 'Общая цена с пошивом' : locale === 'pl' ? 'Cena całkowita z szyciem' : 'Total Price (sewing included)'}</span>
                            <span className={classes.priceAmount}>{convertPrice(totalPrice)}</span>
                        </div>
                        <div style={{ textAlign: 'right', marginTop: '0.35rem' }}>
                            <span
                                onClick={handleFabricOnly}
                                style={{
                                    fontFamily: "'Montserrat', sans-serif",
                                    fontSize: '0.75rem',
                                    color: 'var(--brand-dark)',
                                    textDecoration: 'underline',
                                    cursor: 'pointer',
                                    fontWeight: 500,
                                }}
                            >
                                {locale === 'tr' ? 'Dikimsiz sadece kumaşı satın al' : locale === 'ru' ? 'Купить только ткань (без пошива)' : locale === 'pl' ? 'Kup tylko tkaninę (bez szycia)' : 'Buy fabric only (no sewing)'}
                            </span>
                        </div>
                    </div>
                )}

                {stockError && <div className={classes.errText}>{stockError}</div>}

                <div className={classes.actionRowTop}>
                    <button className={classes.buyNowBtn} onClick={() => handleSubmit(true)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={classes.buyNowIcon}>
                            <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                        {locale === 'tr' ? 'Şimdi Al' : locale === 'ru' ? 'Купить сейчас' : locale === 'pl' ? 'Kup teraz' : 'Buy Now'}
                    </button>
                </div>

                <div className={classes.actionRowBottom}>
                    <div className={classes.quantityWrapper}>
                        <div className={classes.quantitySelector}>
                            <button type="button" onClick={handleDecrement} className={classes.quantityBtn}>
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8H13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                            </button>
                            <input type="text" readOnly value={quantity} className={classes.quantityInput} />
                            <button type="button" onClick={handleIncrement} className={classes.quantityBtn}>
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                            </button>
                        </div>
                    </div>

                    <button className={classes.addToCartBtn} onClick={() => handleSubmit(false)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0" />
                        </svg>
                        {locale === 'tr' ? 'Sepete Ekle' : t('addToCart')}
                    </button>

                    <button
                        type="button"
                        className={`${classes.favBtn} ${isFavorite ? classes.favActive : ''}`}
                        onClick={onToggleFavorite}
                        aria-label="Add to Favorites"
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill={isFavorite ? "var(--brand-dark)" : "none"} stroke={isFavorite ? "var(--brand-dark)" : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
                        </svg>
                    </button>
                </div>

            </div>
        </div >
    );
}

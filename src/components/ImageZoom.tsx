'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import styles from './ImageZoom.module.css';

interface ImageZoomProps {
    src: string;
    alt: string;
    onLoad?: () => void;
}

export default function ImageZoom({ src, alt, onLoad }: ImageZoomProps) {
    const imageWrapperRef = useRef<HTMLDivElement>(null);

    // Crossfade: keep previous image visible until new one loads
    const [displayedSrc, setDisplayedSrc] = useState(src);
    const [nextSrc, setNextSrc] = useState<string | null>(null);
    const [nextReady, setNextReady] = useState(false);

    useEffect(() => {
        if (src !== displayedSrc && src !== nextSrc) {
            setNextSrc(src);
            setNextReady(false);
        }
    }, [src, displayedSrc, nextSrc]);

    // When next image is loaded, promote it to displayed
    useEffect(() => {
        if (nextReady && nextSrc) {
            setDisplayedSrc(nextSrc);
            setNextSrc(null);
            setNextReady(false);
        }
    }, [nextReady, nextSrc]);

    const handleNextLoad = () => {
        setNextReady(true);
        onLoad?.();
    };

    const handleFirstLoad = () => {
        onLoad?.();
    };

    // Hover zoom, as on large shop sites: a lens follows the pointer over
    // the photo and a pane beside it shows that part magnified. Only where
    // there is a mouse and room for the pane beside the photo.
    const ZOOM = 2.5;
    const LENS = 1 / ZOOM; // the lens covers this fraction of each side
    const [lens, setLens] = useState<{ x: number; y: number } | null>(null);

    const canZoom = () =>
        typeof window !== 'undefined' &&
        window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)').matches;

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!imageWrapperRef.current || !canZoom()) return;
        const rect = imageWrapperRef.current.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        // Lens top-left corner, kept inside the photo
        const clamp = (v: number) => Math.max(0, Math.min(1 - LENS, v - LENS / 2));
        setLens({ x: clamp(px), y: clamp(py) });
    };

    const handleMouseLeave = () => setLens(null);

    return (
        <div className={styles.zoomContainer}>
            <div
                ref={imageWrapperRef}
                className={`${styles.imageWrapper} ${lens ? styles.zooming : ''}`}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
            >
                {/* Current displayed image - always visible */}
                <Image
                    key={displayedSrc}
                    src={displayedSrc}
                    alt={alt}
                    className={styles.mainImage}
                    onLoad={handleFirstLoad}
                    draggable={false}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 640px"
                    priority
                />
                {/* Next image loading on top - hidden until loaded, then replaces current */}
                {nextSrc && nextSrc !== displayedSrc && (
                    <Image
                        key={nextSrc}
                        src={nextSrc}
                        alt={alt}
                        className={styles.mainImage}
                        onLoad={handleNextLoad}
                        draggable={false}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 640px"
                        priority
                        style={{
                            opacity: nextReady ? 1 : 0,
                            transition: 'opacity 0.15s ease',
                        }}
                    />
                )}
                {lens && (
                    <span
                        className={styles.lens}
                        style={{
                            left: `${lens.x * 100}%`,
                            top: `${lens.y * 100}%`,
                            width: `${LENS * 100}%`,
                            height: `${LENS * 100}%`,
                        }}
                        aria-hidden="true"
                    />
                )}
            </div>
            {lens && (
                <div
                    className={styles.zoomPane}
                    style={{
                        backgroundImage: `url(${displayedSrc})`,
                        backgroundSize: `${ZOOM * 100}% ${ZOOM * 100}%`,
                        backgroundPosition: `${(lens.x / (1 - LENS)) * 100}% ${(lens.y / (1 - LENS)) * 100}%`,
                    }}
                    aria-hidden="true"
                />
            )}
        </div>
    );
}

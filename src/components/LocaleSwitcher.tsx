"use client";
import React, { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { FiCheck } from "react-icons/fi";
import classes from "./LocaleSwitcher.module.css";

// Each language under its own name, so a visitor who can't read the current
// page still finds theirs; `flag` names a file in public/flags.
const LANGUAGES = [
  { code: "en", name: "English", flag: "US" },
  { code: "tr", name: "Türkçe", flag: "TR" },
  { code: "ru", name: "Русский", flag: "RU" },
];
const LOCALES = LANGUAGES.map((l) => l.code);
const DEFAULT_LOCALE = "en";

// An image, not an emoji flag: Windows shows those as two letters.
const Flag = ({ code }: { code: string }) => (
  <img src={`/flags/${code}.svg`} alt="" width={22} height={16} className={classes.flag} />
);

/** `align`: the side of the button the list lines up with. */
export default function LocaleSwitcher({ align = "left" }: { align?: "left" | "right" }) {
  const [isPending, setIsPending] = useState(false);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const locale = useLocale();
  const active = LANGUAGES.find((l) => l.code === locale) ?? LANGUAGES[0];

  // Opening puts the focus on the current language; a click elsewhere closes.
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const onPointerDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") {
      setOpen(false);
      button.current?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const options = Array.from(list.current?.querySelectorAll<HTMLElement>("button") ?? []);
      const step = e.key === "ArrowDown" ? 1 : -1;
      const next = options.indexOf(document.activeElement as HTMLElement) + step;
      options[(next + options.length) % options.length]?.focus();
    }
  };

  const choose = (nextLocale: string) => {
    setOpen(false);
    if (nextLocale === locale) {
      button.current?.focus();
      return;
    }
    const { pathname, search, hash } = window.location;

    const segments = pathname.split("/");
    const rest = LOCALES.includes(segments[1]) ? "/" + segments.slice(2).join("/") : pathname;
    // The default language is served without a prefix.
    const prefix = nextLocale === DEFAULT_LOCALE ? "" : `/${nextLocale}`;
    const target = rest === "/" ? prefix || "/" : `${prefix}${rest}`;

    // An address without a prefix is answered in the language this cookie
    // names, so it has to change before the page is asked for. And the page
    // is loaded afresh: the router keeps an earlier answer for the same
    // address, which could land the visitor back in the language they left.
    document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=31536000; samesite=lax`;
    setIsPending(true);
    window.location.assign(`${target}${search}${hash}`);
  };

  return (
    <div ref={root} className={classes.switcher} onKeyDown={onKeyDown}>
      <button
        ref={button}
        type="button"
        className={classes.button}
        onClick={() => setOpen(!open)}
        disabled={isPending}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={active.name}
      >
        <Flag code={active.flag} />
        {active.code.toUpperCase()}
        <svg className={`${classes.arrow} ${open ? classes.arrowOpen : ""}`} width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
          <path d="M6 9L1 4h10z" />
        </svg>
      </button>
      {open && (
        <div ref={list} role="menu" className={`${classes.menu} ${classes[align]}`}>
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              role="menuitemradio"
              aria-checked={l.code === active.code}
              lang={l.code}
              className={`${classes.option} ${l.code === active.code ? classes.active : ""}`}
              onClick={() => choose(l.code)}
            >
              <Flag code={l.flag} />
              {l.name}
              {l.code === active.code && <FiCheck className={classes.check} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

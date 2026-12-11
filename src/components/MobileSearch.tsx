'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useMounted, useOverlay } from '@/lib/hooks/useOverlay';
import { KIND_LABELS, useSearchRows } from '@/lib/hooks/useSearch';

import { Icon } from './Icons';
import styles from './MobileSearch.module.css';

const SPRING = { type: 'spring', stiffness: 420, damping: 36 } as const;

/** Full-screen search for phones, opened from the app bar's search button. */
export function MobileSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const mounted = useMounted();
  const overlayRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const { rows, searching } = useSearchRows(query, open);

  const close = useCallback(() => {
    inputRef.current?.blur();
    setQuery('');
    onClose();
  }, [onClose]);
  useOverlay(open, close);

  // Prevent background/viewport touch-scroll bleed on iOS Safari & Android Chrome (even with keyboard open).
  useEffect(() => {
    if (!open) return;
    const overlay = overlayRef.current;
    if (!overlay) return;

    let startY = 0;
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 1) {
        startY = event.touches[0].clientY;
      }
    };

    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const body = bodyRef.current;
      const target = event.target as Node | null;

      // Swiping outside the results list (e.g. header / backdrop) must never scroll the page.
      if (!body || !target || !body.contains(target)) {
        event.preventDefault();
        return;
      }

      const canScroll = body.scrollHeight > body.clientHeight + 1;
      if (!canScroll) {
        event.preventDefault();
        return;
      }

      const deltaY = event.touches[0].clientY - startY;
      const atTop = body.scrollTop <= 0;
      const atBottom = body.scrollTop + body.clientHeight >= body.scrollHeight - 1;
      if ((atTop && deltaY > 0) || (atBottom && deltaY < 0)) {
        event.preventDefault();
      }
    };

    overlay.addEventListener('touchstart', onTouchStart, { passive: true });
    overlay.addEventListener('touchmove', onTouchMove, { passive: false });

    const vv = window.visualViewport;
    const syncViewport = () => {
      if (!vv || !overlayRef.current) return;
      overlayRef.current.style.setProperty('--vvh', `${vv.height}px`);
      overlayRef.current.style.setProperty('--vvt', `${vv.offsetTop}px`);
    };
    syncViewport();
    vv?.addEventListener('resize', syncViewport);
    vv?.addEventListener('scroll', syncViewport);

    return () => {
      overlay.removeEventListener('touchstart', onTouchStart);
      overlay.removeEventListener('touchmove', onTouchMove);
      vv?.removeEventListener('resize', syncViewport);
      vv?.removeEventListener('scroll', syncViewport);
    };
  }, [open]);

  const go = (href: string) => {
    close();
    router.push(href);
  };

  const trimmed = query.trim();

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={overlayRef}
          className={styles.overlay}
          role="dialog"
          aria-modal="true"
          aria-label="جستجو"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          <motion.form
            className={styles.head}
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0 }}
            transition={SPRING}
            onSubmit={event => {
              event.preventDefault();
              if (rows[0]) go(rows[0].href);
            }}
          >
            <label className={styles.field}>
              <img src="/icons/search.webp" alt="" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                enterKeyHint="search"
                placeholder="بازی، محصول یا تورنومنت…"
                aria-label="جستجوی بازی‌ها، محصولات و تورنومنت‌ها"
                autoComplete="off"
                autoFocus
                value={query}
                onChange={event => setQuery(event.target.value)}
              />
              {query && (
                <button type="button" className={styles.clear} aria-label="پاک کردن" onClick={() => setQuery('')}>
                  <Icon name="x" />
                </button>
              )}
            </label>
            <button type="button" className={styles.cancel} onClick={close}>
              انصراف
            </button>
          </motion.form>

          <div ref={bodyRef} className={styles.body}>
            <h5>{trimmed ? 'نتایج' : 'پیشنهادهای محبوب'}</h5>
            <ul className={styles.list}>
              {rows.map((row, index) => (
                <motion.li
                  key={row.key}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SPRING, delay: 0.04 * index }}
                >
                  <button type="button" className={styles.row} onClick={() => go(row.href)}>
                    <span className={`${styles.kind} ${styles[row.kind]}`}>{KIND_LABELS[row.kind]}</span>
                    <span className={styles.title}>{row.title}</span>
                    <Icon name="chev" className={styles.chev} />
                  </button>
                </motion.li>
              ))}
            </ul>
            {!searching && trimmed && rows.length === 0 && (
              <p className={styles.empty}>نتیجه‌ای برای «{trimmed}» پیدا نشد.</p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

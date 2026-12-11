'use client';

import { useEffect, useSyncExternalStore } from 'react';

let locks = 0;
let savedScrollY = 0;
let savedPathname = '';

/** While `active`: lock page scroll (nesting-safe, iOS/Android touch-safe) and close on Escape. */
export function useOverlay(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return;
    if (typeof document !== 'undefined' && locks === 0) {
      savedScrollY = window.scrollY;
      savedPathname = window.location.pathname;
      const scrollbarGap = window.innerWidth - document.documentElement.clientWidth;

      document.body.setAttribute('data-overlay-open', 'true');
      window.dispatchEvent(new CustomEvent('titan:overlay-change', { detail: { open: true } }));

      const htmlStyle = document.documentElement.style;
      const bodyStyle = document.body.style;
      htmlStyle.overflow = 'hidden';
      htmlStyle.overscrollBehavior = 'none';
      bodyStyle.overflow = 'hidden';
      bodyStyle.overscrollBehavior = 'none';
      bodyStyle.position = 'fixed';
      bodyStyle.top = `-${savedScrollY}px`;
      bodyStyle.left = '0';
      bodyStyle.right = '0';
      bodyStyle.width = '100%';
      if (scrollbarGap > 0) {
        bodyStyle.paddingRight = `${scrollbarGap}px`;
      }
    }
    locks += 1;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      locks -= 1;
      if (locks <= 0) {
        locks = 0;
        if (typeof document !== 'undefined') {
          const htmlStyle = document.documentElement.style;
          const bodyStyle = document.body.style;
          htmlStyle.overflow = '';
          htmlStyle.overscrollBehavior = '';
          bodyStyle.overflow = '';
          bodyStyle.overscrollBehavior = '';
          bodyStyle.position = '';
          bodyStyle.top = '';
          bodyStyle.left = '';
          bodyStyle.right = '';
          bodyStyle.width = '';
          bodyStyle.paddingRight = '';

          document.body.removeAttribute('data-overlay-open');
          window.dispatchEvent(new CustomEvent('titan:overlay-change', { detail: { open: false } }));

          if (window.location.pathname === savedPathname) {
            window.scrollTo({ top: savedScrollY, left: 0, behavior: 'instant' });
          }
        }
      }
      window.removeEventListener('keydown', onKey);
    };
  }, [active, onClose]);
}

/** True after hydration, so portals into document.body never render on the server. */
export function useMounted() {
  return useSyncExternalStore(subscribeNever, () => true, () => false);
}

const subscribeNever = () => () => {};

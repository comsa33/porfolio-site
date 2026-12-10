'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './IntroThreads.module.css';
import { createIntro } from '@/lib/introThreads';

/**
 * The opening sequence, over the first screen of the home page.
 *
 * Whether it plays is decided before first paint by the inline script in
 * layout.tsx, which puts data-intro="playing" on <html> — so the page is never
 * shown and then covered. This component only runs what was promised there:
 *
 *   playing  → the page is held back (globals.css) while the threads run
 *   landing  → the page is uncovered while the dot is still flying to the mark
 *   (absent) → done; "intro:done" tells TravelingDot it may write its line
 *
 * Any scroll, key or press ends it at once. It plays once per session.
 */
export default function IntroThreads() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const canvas = ref.current;
    if (!canvas) return;
    if (root.getAttribute('data-intro') !== 'playing') {
      // Not this time (a later visit, reduced motion, a deep link): the empty
      // canvas is simply put away.
      canvas.hidden = true;
      return;
    }
    root.setAttribute('data-intro-started', '');

    const intro = createIntro(canvas, document.querySelector<HTMLElement>('[data-dot-home]'), {
      onReveal: () => root.setAttribute('data-intro', 'landing'),
      onDone: () => {
        try {
          sessionStorage.setItem('intro', '1');
        } catch {
          // Storage unavailable; it will simply play again next visit.
        }
        root.removeAttribute('data-intro');
        window.dispatchEvent(new Event('intro:done'));
        setGone(true);
      },
    });

    const skip = () => intro.skip();
    const opts = { passive: true } as const;
    window.addEventListener('wheel', skip, opts);
    window.addEventListener('touchstart', skip, opts);
    window.addEventListener('pointerdown', skip, opts);
    window.addEventListener('keydown', skip);
    // Restored to somewhere down the page: there is no first screen to open.
    if (window.scrollY > 8) intro.skip();

    return () => {
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchstart', skip);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      intro.destroy();
    };
  }, []);

  if (gone) return null;
  return <canvas ref={ref} className={styles.canvas} aria-hidden="true" />;
}

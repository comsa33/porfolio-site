import type { Metadata } from 'next';
import { JetBrains_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';

/*
 * Body type is Pretendard (variable, dynamic subset) so Korean and Latin share
 * one design instead of a Latin display face falling back to a system Gothic
 * mid-sentence. Mono is meant for Latin/numeric metadata, but company names,
 * roles and statuses on those lines are Korean, and JetBrains Mono has no
 * Hangul. A Mac fills it in from the system; the PDF renderer (serverless
 * Chromium) has no Korean system font and printed tofu. So the mono stack
 * falls back to Pretendard, a webfont, before any system font.
 */
const PRETENDARD_CSS =
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
  fallback: ['Pretendard Variable', 'Pretendard', 'ui-monospace', 'SFMono-Regular', 'monospace'],
});

export const metadata: Metadata = {
  title: 'Ruo Lee — AI Engineer',
  description:
    'AI engineer building LLM agent platforms — execution runtime, orchestration, memory, and quality evaluation — with published research on RAG and LLM agents.',
};

/**
 * Resolves the theme before first paint so a dark-mode visitor never sees a
 * light flash. Explicit choice (localStorage) wins; otherwise follow the OS.
 */
const THEME_INIT = `(function(){try{var s=localStorage.getItem('theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;var t=s==='dark'||s==='light'?s:(d?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

/**
 * Decides, before first paint, whether the opening sequence will play, so the
 * page is held back from the start instead of being shown and then covered.
 * Home page only, once per session, never for reduced motion, and never when
 * the URL points somewhere (a hash or a query). Not on phones either: a long
 * word across 390px leaves too few pixels for the threads to draw its strokes. If the component that runs it
 * has not claimed it within 2.5s, the page is released anyway.
 */
const INTRO_INIT = `(function(){try{var d=document.documentElement;if(location.pathname!=='/'||location.hash||location.search)return;if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(window.innerWidth<700)return;if(sessionStorage.getItem('intro')==='1')return;d.setAttribute('data-intro','playing');setTimeout(function(){if(d.getAttribute('data-intro')==='playing'&&!d.hasAttribute('data-intro-started'))d.removeAttribute('data-intro');},2500);}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={jetbrainsMono.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        <script dangerouslySetInnerHTML={{ __html: INTRO_INIT }} />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="stylesheet" href={PRETENDARD_CSS} />
        {/* Serif, for what a project achieved and for the prose in its detail
            sheet — nowhere else. Weight 500 is all the emphasis needs, so no
            700 is fetched. Google serves the face as unicode-range subsets, so
            a page pulls only the slices its own characters need. */}
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* The rule warns about a font added to a single page; this is the root
            layout, so it is on every one. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;500&display=swap"
        />
      </head>
      <body>
        {children}
        {/* Page views, counted without cookies — so the page that a recruiter
            opens does not greet them with a consent banner. */}
        <Analytics />
      </body>
    </html>
  );
}

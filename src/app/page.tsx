'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  FileDown,
  Github,
  Linkedin,
  Mail,
  X,
} from 'lucide-react';
import styles from './page.module.css';
import BrandIcon from '@/components/BrandIcon';
import Timeline from '@/components/Timeline';
import Publications from '@/components/Publications';
import ProjectCard from '@/components/ProjectCard';
import TravelingDot from '@/components/TravelingDot';
import ExportSheet from '@/components/ExportSheet';
import JdMatch from '@/components/JdMatch';
import IntroThreads from '@/components/IntroThreads';
import { matchLevel, type MatchResult, type MatchScore } from '@/lib/jdMatch';
import { portfolioData as data } from '@/data';
import { countProjectsForSkill, projectMatchesSkill } from '@/data/skillMatch';
import { getCareerIntro, LEDE_KEYWORDS } from '@/lib/career';

const SECTION_TITLES = {
  projects: { ko: '프로젝트', en: 'Projects' },
  research: { ko: '연구', en: 'Research' },
  journey: { ko: '여정', en: 'Journey' },
  contact: { ko: '연락처', en: 'Contact' },
} as const;

const NAV_ITEMS = [
  { id: 'projects', label: SECTION_TITLES.projects },
  { id: 'research', label: SECTION_TITLES.research },
  { id: 'journey', label: SECTION_TITLES.journey },
  { id: 'contact', label: SECTION_TITLES.contact },
] as const;

/** Splits text so listed keywords render as <em> (full ink) inside grey prose. */
function emphasize(text: string, keywords: readonly string[]) {
  if (keywords.length === 0) return text;
  const pattern = new RegExp(
    `(${keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
  );
  return text
    .split(pattern)
    .map((part, i) =>
      keywords.includes(part) ? <em key={i}>{part}</em> : <span key={i}>{part}</span>,
    );
}

/*
 * Theme lives on <html data-theme>, set before paint by layout.tsx. React only
 * observes it (for the toggle icon) rather than owning it, so there's no
 * light-flash and no hydration mismatch.
 */
type Theme = 'light' | 'dark';

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

function readTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function setDocumentTheme(next: Theme, origin: DOMRect) {
  const root = document.documentElement;

  // The new theme spreads from the button that was pressed (globals.css,
  // themeSpread), so the transition needs to know where that was and how far
  // the farthest corner is.
  const x = origin.left + origin.width / 2;
  const y = origin.top + origin.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty('--theme-x', `${Math.round(x)}px`);
  root.style.setProperty('--theme-y', `${Math.round(y)}px`);
  root.style.setProperty('--theme-r', `${Math.ceil(far)}px`);

  // Suppress interaction transitions while the document switches, otherwise
  // every hover-tuned transition on the page fires at once.
  root.setAttribute('data-theme-switching', '');

  const apply = () => {
    root.setAttribute('data-theme', next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Storage unavailable; the choice just won't persist.
    }
  };

  if (typeof document.startViewTransition === 'function') {
    document
      .startViewTransition(apply)
      .finished.finally(() => root.removeAttribute('data-theme-switching'));
  } else {
    apply();
    requestAnimationFrame(() => root.removeAttribute('data-theme-switching'));
  }
}

/** True once the page has scrolled past the top; drives the header hairline. */
function useScrolled(threshold = 8) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);
  return scrolled;
}

/** Tracks which section is in view so the nav underline can follow the reader. */
function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (els.length === 0) return;

    // Nothing is active while the reader is still above the first section.
    const update = () => {
      const line = window.innerHeight * 0.4;
      let current: string | null = null;
      for (const el of els) {
        if (el.getBoundingClientRect().top <= line) current = el.id;
      }
      // At the very end of the page the last section may be too short to
      // reach the line; it is still what the reader is looking at.
      const atEnd =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      if (atEnd) current = els[els.length - 1].id;
      setActive(current);
    };

    let frame = 0;
    const onScroll = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          update();
        });
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ids]);

  return active;
}

const SECTION_IDS = NAV_ITEMS.map((n) => n.id);

export default function Home() {
  const [lang, setLang] = useState<'ko' | 'en'>('ko');
  const [timelineFilter, setTimelineFilter] = useState<
    'all' | 'education' | 'career' | 'certification' | 'other'
  >('career');
  const [projectFilter, setProjectFilter] = useState<'featured' | 'all' | 'company' | 'personal'>(
    'featured',
  );
  const [researchFilter, setResearchFilter] = useState<
    'featured' | 'all' | 'journal' | 'conference' | 'patent'
  >('featured');
  // Set by clicking a skill in the hero; narrows the project list to that tech.
  const [techFilter, setTechFilter] = useState<string | null>(null);
  const [certModalImage, setCertModalImage] = useState<string | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [openProjectId, setOpenProjectId] = useState<string | null>(null);
  // Scores against a pasted job posting; while set, the project list is in that order.
  const [matches, setMatches] = useState<MatchScore[] | null>(null);
  // The same posting's verdict on the skill index and the research list.
  const [matchSkills, setMatchSkills] = useState<string[] | null>(null);
  const [researchMatches, setResearchMatches] = useState<MatchScore[] | null>(null);
  const [exportSeed, setExportSeed] = useState<string[] | null>(null);
  const [matchExpanded, setMatchExpanded] = useState(false);

  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => 'light' as Theme);
  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) =>
    setDocumentTheme(theme === 'dark' ? 'light' : 'dark', e.currentTarget.getBoundingClientRect());
  const toggleLang = () => setLang((prev) => (prev === 'ko' ? 'en' : 'ko'));
  const activeSection = useActiveSection(SECTION_IDS);
  const scrolled = useScrolled();

  /**
   * A mailto: link does nothing at all when the visitor has no mail client
   * registered. Copy on click as well: whichever of the two works, they end
   * up with the address.
   */
  const handleEmailClick = async () => {
    try {
      await navigator.clipboard.writeText(data.profile.email);
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2200);
    } catch {
      // Clipboard unavailable — the mailto still fires.
    }
  };

  const parseStart = (date: string): number => {
    const m = date.match(/(\d{4})\.(\d{2})/);
    return m ? parseInt(m[1], 10) * 100 + parseInt(m[2], 10) : 0;
  };
  const sortedTimeline = [...data.timeline].sort((a, b) => parseStart(b.date) - parseStart(a.date));

  // Bootcamps live under "Other" rather than "Education"
  const bootcampIds = ['edu-kcci', 'edu-codestates'];

  const filteredTimeline = sortedTimeline.filter((item) => {
    if (item.foldInto) return false; // shown inside its host entry instead
    if (timelineFilter === 'all') return true;
    if (timelineFilter === 'education')
      return item.type === 'Education' && !bootcampIds.includes(item.id);
    if (timelineFilter === 'career') return ['Dev', 'Career'].includes(item.type);
    if (timelineFilter === 'certification') return item.type === 'Certification';
    if (timelineFilter === 'other')
      return ['Design', 'Travel'].includes(item.type) || bootcampIds.includes(item.id);
    return false;
  });

  const timelineFilters = [
    { key: 'all', label: { ko: '전체', en: 'All' } },
    { key: 'education', label: { ko: '학력', en: 'Education' } },
    { key: 'career', label: { ko: '경력', en: 'Career' } },
    { key: 'certification', label: { ko: '자격', en: 'Certs' } },
    { key: 'other', label: { ko: '기타', en: 'Other' } },
  ] as const;

  const sortByOrder = (a: (typeof data.projects)[0], b: (typeof data.projects)[0]) =>
    (a.order ?? 999) - (b.order ?? 999);

  const projectFilters = [
    { key: 'featured', label: { ko: '주요', en: 'Featured' } },
    { key: 'all', label: { ko: '전체', en: 'All' } },
    { key: 'company', label: { ko: '회사', en: 'Work' } },
    { key: 'personal', label: { ko: '개인', en: 'Personal' } },
  ] as const;

  const matchedIds = matches?.filter((m) => matchLevel(m.score)).map((m) => m.id) ?? [];
  // Each list follows the posting only if the posting fits something in it; a
  // research posting that fits a paper and no project leaves the projects be.
  const projectsMatched = matchedIds.length > 0;
  const levelOf = (id: string) => {
    const m = matches?.find((x) => x.id === id);
    return m ? matchLevel(m.score) : null;
  };

  const handleMatched = (result: MatchResult) => {
    setMatches(result.matches);
    setMatchSkills(result.skills);
    setMatchShown(false);
    setResearchMatches(result.research);
    setMatchExpanded(false);
    setTechFilter(null);
    setOpenProjectId(null);
  };

  // "전체 보기": the whole page back as it was, in one press, wherever it is.
  const clearMatch = () => {
    setMatches(null);
    setMatchSkills(null);
    setMatchShown(false);
    setResearchMatches(null);
    setExportSeed(null);
    setTechFilter(null);
  };

  // Scroll once the matched list is committed — the panel has closed by then,
  // so the jump is not short by its height. An effect rather than a frame
  // callback: frames do not run in a background tab, effects do. No behavior
  // is passed, so the page's own scroll-behavior decides — smooth, or instant
  // under reduced motion. Focus follows the eye to the result line, so a
  // keyboard is not left at the top of a page it has moved away from.
  const matchSummaryRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!matches) return;
    const fitsProjects = matches.some((m) => matchLevel(m.score));
    document.getElementById(fitsProjects ? 'projects' : 'research')?.scrollIntoView({
      block: 'start',
    });
    if (fitsProjects) matchSummaryRef.current?.focus({ preventScroll: true });
  }, [matches]);

  // "더 보기" hands focus to the first row it revealed.
  const projectListRef = useRef<HTMLOListElement>(null);
  const revealMore = () => {
    flushSync(() => setMatchExpanded(true));
    projectListRef.current
      ?.querySelector<HTMLElement>(`:scope > li:nth-child(${MATCH_PREVIEW + 1}) :is(button, a)`)
      ?.focus({ preventScroll: true });
  };

  // A matched list is only the matches, best fit first; "전체 보기" brings the
  // rest back. Past three rows the list stops being a shortlist, so the tail
  // waits behind one button.
  const MATCH_PREVIEW = 3;
  const matchedProjects = matchedIds
    .map((id) => data.projects.find((p) => p.id === id))
    .filter((p): p is (typeof data.projects)[number] => Boolean(p));
  // A skill pressed while matched narrows the matches rather than replacing
  // them; its chip's × widens back to the posting's list.
  const narrowedProjects = techFilter
    ? matchedProjects.filter((p) => projectMatchesSkill(p, techFilter))
    : matchedProjects;
  const matchHidden =
    narrowedProjects.length > MATCH_PREVIEW && !matchExpanded
      ? narrowedProjects.length - MATCH_PREVIEW
      : 0;
  const visibleProjects = projectsMatched
    ? narrowedProjects.slice(0, narrowedProjects.length - matchHidden)
    : data.projects
        .filter((p) => {
          if (techFilter) return projectMatchesSkill(p, techFilter);
          if (projectFilter === 'all') return true;
          if (projectFilter === 'featured') return p.featured === true;
          return p.scope === projectFilter;
        })
        .sort(sortByOrder);

  const selectSkill = (skill: string) => {
    setTechFilter(skill);
    setMatchExpanded(false);
    // Behaviour left to CSS, so reduced motion jumps instead of gliding.
    document.getElementById('projects')?.scrollIntoView({ block: 'start' });
  };

  // The skill index draws its underlines once, left to right — the one pass
  // that says "these are links" without a word; after it they simply rest.
  // It waits its turn: not while the dot is still writing the opening line
  // (the eye is there), and not while the reader is scrolling (the eye is
  // moving). Once the opening is over, the index is in view and the page has
  // been still for a moment, it plays after a half-second breath, and never
  // again: a thing seen often should move less. Reduced motion skips it.
  const skillsRef = useRef<HTMLDivElement>(null);

  // The posting's marks on the skill index are drawn where they can be seen:
  // after a match the page has scrolled away to the projects, so the underlines
  // wait for the index to come back into view, then ink in left to right on
  // the sweep's own 70ms step.
  const [matchShown, setMatchShown] = useState(false);
  useEffect(() => {
    const el = skillsRef.current;
    if (!matchSkills?.length || !el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMatchShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [matchSkills]);
  useEffect(() => {
    const el = skillsRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.dataset.sweep = 'done';
      return;
    }

    let opened = document.documentElement.dataset.opening === 'done';
    let inView = false;
    let still = true;
    let idleTimer = 0;
    let breathTimer = 0;
    let doneTimer = 0;
    let played = false;

    const play = async () => {
      played = true;
      teardown();
      await Promise.all(el.getAnimations().map((a) => a.finished.catch(() => undefined)));
      el.dataset.sweep = 'run';
      const n = el.querySelectorAll('[data-k]').length;
      doneTimer = window.setTimeout(() => (el.dataset.sweep = 'done'), n * 70 + 700);
    };

    const consider = () => {
      window.clearTimeout(breathTimer);
      if (played || !opened || !inView || !still) return;
      breathTimer = window.setTimeout(() => {
        if (opened && inView && still) play();
      }, 500);
    };

    const onOpened = () => {
      opened = true;
      consider();
    };
    const onScroll = () => {
      still = false;
      window.clearTimeout(breathTimer);
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        still = true;
        consider();
      }, 200);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        consider();
      },
      { threshold: 0.4 },
    );

    const teardown = () => {
      io.disconnect();
      window.removeEventListener('dot:opened', onOpened);
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(idleTimer);
      window.clearTimeout(breathTimer);
    };

    window.addEventListener('dot:opened', onOpened);
    window.addEventListener('scroll', onScroll, { passive: true });
    io.observe(el);
    return () => {
      teardown();
      window.clearTimeout(doneTimer);
    };
  }, []);

  const skillGroups = (['backend', 'ai', 'system'] as const).map((key) => ({
    key,
    title: data.profile.coreSkills[key].title[lang],
    skills: data.profile.coreSkills[key].skills
      .map((name) => ({ name, count: countProjectsForSkill(data.projects, name) }))
      .sort((a, b) => b.count - a.count),
  }));

  const researchFilters = [
    { key: 'featured', label: { ko: '주요', en: 'Featured' } },
    { key: 'all', label: { ko: '전체', en: 'All' } },
    { key: 'journal', label: { ko: '저널', en: 'Journals' } },
    { key: 'conference', label: { ko: '학회', en: 'Conferences' } },
    { key: 'patent', label: { ko: '특허', en: 'Patents' } },
  ] as const;
  // A kind gets its own filter only once there are two of it: a filter that
  // leaves a single row is a control with nothing to do. When a second paper
  // of a kind lands, its filter appears on its own.
  const shownResearchFilters = researchFilters.filter(
    (f) =>
      f.key === 'featured' ||
      f.key === 'all' ||
      data.publications.filter((p) => p.category === f.key).length >= 2,
  );

  // Research follows the projects: while matched, only the papers the posting
  // fits, best first. A posting no paper fits leaves the list as it was rather
  // than empty.
  const researchMatchedIds =
    researchMatches?.filter((m) => matchLevel(m.score)).map((m) => m.id) ?? [];
  const researchMatched = researchMatchedIds.length > 0;
  const researchLevels = Object.fromEntries(
    (researchMatches ?? []).map((m) => [m.id, matchLevel(m.score)]),
  );
  const visiblePublications = researchMatched
    ? researchMatchedIds
        .map((id) => data.publications.find((p) => p.id === id))
        .filter((p): p is (typeof data.publications)[number] => Boolean(p))
    : data.publications.filter((p) => {
        if (researchFilter === 'all') return true;
        // Featured: settled work only, and not the early conference talk.
        if (researchFilter === 'featured')
          return p.status !== 'under-review' && p.category !== 'conference';
        return p.category === researchFilter;
      });

  const rise = (i: number) => ({ '--i': i }) as React.CSSProperties;

  const replayIntro = () => {
    try {
      sessionStorage.removeItem('intro');
    } catch {
      // Storage unavailable: it was never marked as seen, so it plays anyway.
    }
    // The intro only opens a first screen, so drop any hash and come back to
    // the top instead of to wherever the reader was.
    window.history.scrollRestoration = 'manual';
    window.history.replaceState(null, '', window.location.pathname);
    window.scrollTo(0, 0);
    window.location.reload();
  };

  const closingLine =
    lang === 'ko'
      ? '무엇을 만들었는지보다 왜 그렇게 정했는지가 궁금하시다면'
      : "If you'd rather hear why than what";

  return (
    <>
      <IntroThreads />
      <header className={styles.header} data-scrolled={scrolled}>
        <div className={styles.headerInner}>
          {/* The dot's home. On the page below, the travelling dot starts
              here and covers this exactly; once it leaves, what stays behind
              is the ring (see .wordmarkDot). */}
          <a href="#top" className={styles.wordmark}>
            <span className={styles.wordmarkDot} data-dot-home aria-hidden />
            {data.profile.name[lang]}
          </a>
          <nav className={styles.nav} aria-label="Sections">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={styles.navLink}
                data-active={activeSection === item.id}
              >
                {item.label[lang]}
              </a>
            ))}
            {/*
              The blog is a separate site, so it gets a rule and an arrow to
              set it apart from the in-page anchors beside it. It mirrors the
              "포트폴리오" link in the blog's own header.
            */}
            {data.profile.blog && (
              <>
                <span className={styles.navSep} aria-hidden />
                <a
                  href={data.profile.blog}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${styles.navLink} ${styles.navExternal}`}
                >
                  <span>{lang === 'ko' ? '블로그' : 'Blog'}</span>
                  <ArrowUpRight size={12} strokeWidth={1.75} />
                </a>
              </>
            )}
            {/*
              Third site in the series. Desktop only in the header: the phone
              nav is sized for exactly five items, and on every width the
              journey's world-trip entry links to it.
            */}
            {data.profile.worldtrip && (
              <a
                href={data.profile.worldtrip}
                target="_blank"
                rel="noopener noreferrer"
                className={`${styles.navLink} ${styles.navExternal} ${styles.navWorldtrip}`}
              >
                <span>{lang === 'ko' ? '세계일주' : 'World Trip'}</span>
                <ArrowUpRight size={12} strokeWidth={1.75} />
              </a>
            )}
          </nav>
          <div className={styles.controls}>
            <button onClick={toggleLang} className={styles.ctrlBtn} aria-label="Toggle language">
              {lang === 'ko' ? 'EN' : 'KO'}
            </button>
            {/* Language and theme are two different kinds of switch — one
                changes what the page says, the other how it looks — so a rule
                divides them, as it does in the blog's header. */}
            <span className={styles.navSep} aria-hidden />
            {/* The same control the blog carries: the mark itself, filled in
                the light theme and hollow in the dark one. */}
            <button
              onClick={toggleTheme}
              className={`${styles.ctrlBtn} ${styles.themeBtn}`}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? '○' : '●'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className={styles.frame}>
        <TravelingDot active={activeSection} />
        {/* Hero — the intro sentence is the headline */}
        <section className={styles.hero}>
          {/* The name is in the header, on the mark the dot comes from; saying
              it again here was the same word twice. What is left is the role,
              and that one line is the dot's first stop off the mark — the lede
              below wraps to four lines, and a slot opening in a paragraph
              moves more type than it marks. */}
          <p className={`${styles.eyebrow} rise`} style={rise(0)}>
            {/* The dot writes this line on its way in — see TravelingDot. It is
                clipped rather than absent, so the words are in the document
                whether or not anything animates; without JavaScript the rule
                below simply uncovers them. */}
            <span
              className={styles.eyebrowTitle}
              data-dot="hero"
              data-dot-write="open"
              style={{ '--hide': '100%' } as React.CSSProperties}
            >
              {data.profile.title}
            </span>
            <noscript>
              <style>{`[data-dot-write]{--hide:0px !important}[data-dot-char]{opacity:1 !important}`}</style>
            </noscript>
          </p>
          <h1 className={`${styles.lede} rise`} style={rise(1)}>
            {emphasize(getCareerIntro(lang, data.profile.intro[lang]), LEDE_KEYWORDS[lang])}
          </h1>

          <div className="rise" style={rise(2)}>
            <JdMatch lang={lang} onMatched={handleMatched} />
          </div>

          <div className={`${styles.contact} ${styles.contactAfterFork} rise`} style={rise(2)}>
            <a href={`mailto:${data.profile.email}`} className={styles.contactLink}>
              <Mail size={14} strokeWidth={1.75} />
              <span>{data.profile.email}</span>
            </a>
            <a
              href={data.profile.github}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.contactLink}
            >
              <Github size={14} strokeWidth={1.75} />
              <span>GitHub</span>
            </a>
            {data.profile.linkedin && (
              <a
                href={data.profile.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.contactLink}
              >
                <Linkedin size={14} strokeWidth={1.75} />
                <span>LinkedIn</span>
              </a>
            )}
            {/*
              Sits with the links rather than in the header: the phone nav is
              already sized for exactly five items, and this belongs next to
              the other ways of taking something away from the page.
            */}
            <button
              type="button"
              className={styles.contactLink}
              onClick={() => setExportOpen(true)}
            >
              <FileDown size={14} strokeWidth={1.75} />
              <span>{lang === 'ko' ? '이력서 · 경력기술서' : 'Résumé · Experience'}</span>
            </button>
          </div>

          {/*
            Skills double as a project index: the count is how many projects
            use the skill, and clicking one filters the list below.
          */}
          <div
            ref={skillsRef}
            className={`${styles.skills} rise`}
            style={rise(3)}
            data-lang={lang}
            data-sweep="pending"
            data-match={matchShown ? 'on' : undefined}
            suppressHydrationWarning
          >
            {skillGroups.map((group, g) => (
              <div key={group.key} className={styles.skillRow}>
                <h2 className={styles.skillLabel}>{group.title}</h2>
                <ul className={styles.skillTokens}>
                  {group.skills.map(({ name, count }, j) => (
                    <li
                      key={name}
                      data-k=""
                      style={
                        {
                          '--k':
                            skillGroups.slice(0, g).reduce((n, x) => n + x.skills.length, 0) + j,
                        } as React.CSSProperties
                      }
                    >
                      <button
                        type="button"
                        className={`${styles.skillToken} ${techFilter === name ? styles.skillTokenActive : ''} ${matchSkills?.includes(name) ? styles.skillTokenMatch : ''}`}
                        onClick={() => selectSkill(name)}
                        title={
                          lang === 'ko'
                            ? `${name} 사용 프로젝트 ${count}개 보기`
                            : `Show ${count} project${count === 1 ? '' : 's'} using ${name}`
                        }
                      >
                        <span>{name}</span>
                        <sup className={styles.skillCount}>{count}</sup>
                        {matchSkills?.includes(name) && (
                          <span className={styles.visuallyHidden}>
                            {lang === 'ko' ? ' (공고 요구)' : ' (asked for)'}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Projects */}
        <section id="projects" className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle} data-dot="projects">
              {SECTION_TITLES.projects[lang]}
              {techFilter && (
                <button
                  type="button"
                  className={styles.techChip}
                  onClick={() => setTechFilter(null)}
                  aria-label={lang === 'ko' ? '기술 필터 해제' : 'Clear tech filter'}
                >
                  {techFilter}
                  <X size={12} strokeWidth={2} />
                </button>
              )}
            </h2>
            {/* The filters do not apply to a matched list, which shows every project. */}
            {!projectsMatched && (
              <div
                className={`${styles.filterGroup} ${techFilter ? styles.filterGroupMuted : ''}`}
                role="tablist"
                aria-label="Project filter"
              >
                {projectFilters.map((f) => (
                  <button
                    key={f.key}
                    role="tab"
                    aria-selected={!techFilter && projectFilter === f.key}
                    className={`${styles.filterChip} ${!techFilter && projectFilter === f.key ? styles.filterActive : ''}`}
                    onClick={() => {
                      setTechFilter(null);
                      setProjectFilter(f.key);
                    }}
                  >
                    {f.label[lang]}
                  </button>
                ))}
              </div>
            )}
          </div>
          {projectsMatched && (
            <div className={styles.matchBar}>
              <p ref={matchSummaryRef} className={styles.matchSummary} role="status" tabIndex={-1}>
                {/* JdMatch never hands over a result with no match in it. */}
                {lang === 'ko' ? (
                  <>
                    채용 공고 기준 · 프로젝트 {data.projects.length}개 중{' '}
                    <strong>{matchedIds.length}개 일치</strong>
                  </>
                ) : (
                  <>
                    Ordered by the job posting ·{' '}
                    <strong>
                      {matchedIds.length} of {data.projects.length} match
                    </strong>
                  </>
                )}
              </p>
              <div className={styles.matchActions}>
                <button type="button" className={styles.matchReset} onClick={clearMatch}>
                  {lang === 'ko' ? '전체 보기' : 'Show all'}
                </button>
                <button
                  type="button"
                  className={styles.matchExport}
                  onClick={() => {
                    setExportSeed([...matchedIds, ...researchMatchedIds]);
                    setExportOpen(true);
                  }}
                >
                  <FileDown size={16} strokeWidth={1.75} />
                  {lang === 'ko' ? '맞춤 이력서 PDF' : 'Tailored résumé PDF'}
                </button>
              </div>
            </div>
          )}
          {/* Keyed on the filter so a change remounts the rows and replays the stagger. */}
          <ol
            ref={projectListRef}
            className={styles.projectList}
            key={projectsMatched ? `matched-${techFilter ?? ''}` : (techFilter ?? projectFilter)}
          >
            {visibleProjects.map((project, i) => (
              <ProjectCard
                key={project.id}
                project={project}
                lang={lang}
                index={i}
                match={levelOf(project.id)}
                expanded={openProjectId === project.id}
                onToggle={() =>
                  setOpenProjectId((prev) => (prev === project.id ? null : project.id))
                }
              />
            ))}
          </ol>
          {projectsMatched && techFilter && narrowedProjects.length === 0 && (
            <p className={styles.matchEmpty}>{lang === 'ko' ? '없음' : 'None'}</p>
          )}
          {matchHidden > 0 && (
            <button type="button" className={styles.matchMore} onClick={revealMore}>
              {lang === 'ko'
                ? `일치 프로젝트 ${matchHidden}개 더 보기`
                : `${matchHidden} more matching project${matchHidden === 1 ? '' : 's'}`}
              <ChevronDown size={14} strokeWidth={1.75} />
            </button>
          )}
        </section>

        {/* Research */}
        <section id="research" className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle} data-dot="research">
              {SECTION_TITLES.research[lang]}
            </h2>
            {researchMatched ? (
              <button type="button" className={styles.matchReset} onClick={clearMatch}>
                {lang === 'ko' ? '전체 보기' : 'Show all'}
              </button>
            ) : (
              <div className={styles.filterGroup} role="tablist" aria-label="Research filter">
                {shownResearchFilters.map((f) => (
                  <button
                    key={f.key}
                    role="tab"
                    aria-selected={researchFilter === f.key}
                    className={`${styles.filterChip} ${researchFilter === f.key ? styles.filterActive : ''}`}
                    onClick={() => setResearchFilter(f.key)}
                  >
                    {f.label[lang]}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className={styles.listWrap} key={researchMatched ? 'matched' : researchFilter}>
            <Publications
              items={visiblePublications}
              lang={lang}
              matchLevels={researchMatched ? researchLevels : undefined}
            />
          </div>
          {/* The full record lives on ORCID; the list above is what is settled. */}
          {data.profile.orcid && (
            <div className={styles.researchFoot}>
              <a
                href={data.profile.orcid}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.contactLink}
              >
                <BrandIcon url={data.profile.orcid} size={14} />
                <span>ORCID</span>
                <ArrowUpRight size={12} strokeWidth={1.75} />
              </a>
            </div>
          )}
        </section>

        {/* Journey */}
        <section id="journey" className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle} data-dot="journey">
              {SECTION_TITLES.journey[lang]}
            </h2>
            <div className={styles.filterGroup} role="tablist" aria-label="Timeline filter">
              {timelineFilters.map((f) => (
                <button
                  key={f.key}
                  role="tab"
                  aria-selected={timelineFilter === f.key}
                  className={`${styles.filterChip} ${timelineFilter === f.key ? styles.filterActive : ''}`}
                  onClick={() => setTimelineFilter(f.key)}
                >
                  {f.label[lang]}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.listWrap} key={timelineFilter}>
            <Timeline
              items={filteredTimeline}
              folded={data.timeline.filter((t) => t.foldInto)}
              lang={lang}
              onCertClick={setCertModalImage}
            />
          </div>
        </section>

        <footer id="contact" className={styles.footer}>
          {/* The sentence ends without a full stop of its own: the dot that
              has been following the reader down the page is the full stop,
              and this seat is its last move.

              It also ends without finishing — the two ways out below it are
              what completes it, which is why the mark lands on an open clause
              and blinks there. The line is the blog's own, on purpose: the two
              sites are the same person, and this is the seam between them. */}
          {/* The dot types this one too, so it arrives a character at a time.
              A clip cannot do it — the sentence wraps — so each character is
              its own span and the caret reads its position from them, which is
              what lets the caret turn the line with the text. The words are all
              in the document; only their paint waits. */}
          <p className={styles.footerText} data-dot-write="close">
            {Array.from(closingLine).map((ch, i) => (
              <span key={i} className={styles.footerChar} data-dot-char="">
                {ch}
              </span>
            ))}
            <span className={styles.endDot} data-dot="contact" data-dot-end aria-hidden />
          </p>
          <div className={styles.footerActions}>
            <a
              href={`mailto:${data.profile.email}`}
              className={`${styles.footerCta} ${emailCopied ? styles.copied : ''}`}
              onClick={handleEmailClick}
              title={data.profile.email}
            >
              <span className={styles.footerCtaLabel}>
                {emailCopied ? (
                  <>
                    <Check size={15} strokeWidth={2} />
                    {lang === 'ko' ? '주소 복사됨' : 'Address copied'}
                  </>
                ) : (
                  <>
                    <Mail size={15} strokeWidth={1.75} />
                    {lang === 'ko' ? '이메일 보내기' : 'Send an email'}
                  </>
                )}
              </span>
              <ArrowUpRight size={15} strokeWidth={1.75} />
            </a>
            <button
              type="button"
              className={styles.footerSecondary}
              onClick={() => setExportOpen(true)}
            >
              <FileDown size={15} strokeWidth={1.75} />
              <span>{lang === 'ko' ? '문서로 내려받기' : 'Take it as a document'}</span>
              <span className={styles.footerTag}>PDF</span>
            </button>
          </div>
          <p className={styles.copyright}>
            © {new Date().getFullYear()} {data.profile.name[lang]}
            {/* The opening plays once per session; this is the way back to it.
                A reload rather than a restart in place, so the dot's own
                opening line is written again by the dot that lands. */}
            <button type="button" className={styles.replayIntro} onClick={replayIntro}>
              {lang === 'ko' ? '인트로 다시 보기' : 'Replay the intro'}
            </button>
          </p>
        </footer>
      </main>

      <ExportSheet
        lang={lang}
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        seedProjects={exportSeed}
      />

      {certModalImage && (
        <div className={styles.certModal} onClick={() => setCertModalImage(null)}>
          <div className={styles.certModalContent} onClick={(e) => e.stopPropagation()}>
            <button
              className={styles.certModalClose}
              onClick={() => setCertModalImage(null)}
              aria-label="Close"
            >
              <X size={20} strokeWidth={1.75} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={certModalImage} alt="Certificate" className={styles.certModalImage} />
          </div>
        </div>
      )}
    </>
  );
}

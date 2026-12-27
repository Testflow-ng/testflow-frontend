import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  Check,
  Flag,
  FlaskConical,
  GraduationCap,
  Languages,
  ListChecks,
  Sigma,
  Sprout,
  Timer,
  TrendingUp,
} from 'lucide-react';
import LandingNav from '../components/landing/LandingNav.jsx';
import LandingFooter from '../components/landing/LandingFooter.jsx';
import HeroConsole from '../components/landing/home/HeroConsole.jsx';
import QuizDemo from '../components/landing/home/QuizDemo.jsx';
import RevealOnScroll from '../components/landing/RevealOnScroll.jsx';
import { Counter, Magnetic, Parallax, ScrollProgress, SplitHeading, Tilt } from '../components/landing/motion.jsx';
import { useCountdown, useHeroStage, useSpotlight } from '../components/landing/motionHooks.js';
import { publicApi } from '../api/public.js';
import { REGISTER_PATH } from '../features/auth/paths.js';
import { cn } from '../utils/cn.js';
import './landing.css';
import './home.css';

const MARQUEE = [
  { code: 'MTH101', name: 'Elementary Mathematics' },
  { code: 'GST101', name: 'Use of English' },
  { code: 'BIO101', name: 'General Biology' },
  { code: 'CHM101', name: 'General Chemistry' },
  { code: 'PHY101', name: 'General Physics' },
  { code: 'CSC101', name: 'Intro to Computing' },
  { code: 'ECO101', name: 'Principles of Economics' },
  { code: 'STA111', name: 'Statistics for Science' },
];

const CAPABILITIES = [
  'Timed CBT practice',
  'Instant scoring and explanations',
  'Course-by-course progress',
  'Works on any phone',
];

const STEPS = [
  { Icon: Flag, title: 'Pick a course', text: 'Start from the paper on your timetable.' },
  { Icon: CalendarDays, title: 'Sit it timed', text: 'The clock runs like the hall.' },
  { Icon: Timer, title: 'Read the marking', text: 'Every answer explained.' },
  { Icon: TrendingUp, title: 'Close the gap', text: 'Your readiness moves by course.' },
];

const COURSES = [
  { code: 'MTH101', name: 'Elementary Mathematics I', topics: ['Algebra', 'Calculus', 'Statistics'], Icon: Sigma, tone: 'indigo' },
  { code: 'GST101', name: 'Use of English', topics: ['Grammar', 'Comprehension', 'Usage'], Icon: Languages, tone: 'lime' },
  { code: 'BIO101', name: 'General Biology I', topics: ['Cells', 'Genetics', 'Ecology'], Icon: Sprout, tone: 'sage' },
  { code: 'CHM101', name: 'General Chemistry I', topics: ['Atoms', 'Reactions', 'Equations'], Icon: FlaskConical, tone: 'lavender' },
];

const FAQS = [
  ['How does Testflow help me prepare for my university exams?', 'Practise your courses topic by topic, try timed CBT questions and learn from clear explanations. Your progress page shows where to focus next.'],
  ['How much time should I study each day?', 'Start with 15–20 focused minutes. Short, regular sessions are easier to build into your day; you can adjust as exams get closer.'],
  ['Can I practise on my phone?', 'Yes. Study in your mobile browser, on a tablet or on a laptop. No download is needed, so your next session can fit around lectures, labs and life.'],
  ['Can my school or tutorial centre use Testflow?', 'Yes. Testflow for Everyone gives schools, colleges and tutorial centres their own branded CBT portal with student management, Live CBT and optional paid exams. Explore it from the “For schools” link in the navigation.'],
  ['What if I’m starting from scratch?', 'That’s a good place to begin. Start with the basics, use the explanations to close gaps and build up at your own pace. You don’t need to know it all already.'],
];

const READINESS_BARS = [
  ['MTH101', 78],
  ['GST101', 64],
  ['BIO101', 52],
];

const MARK_ROWS = [
  { ok: true, label: 'Question 7', note: '+2', answer: '10' },
  { ok: true, label: 'Question 8', note: '+2', answer: '6x − 2' },
  { ok: false, label: 'Question 9', note: '0', answer: 'Answer: +6' },
];

const NAV_GRID = ['on', 'on', 'on', 'on', 'on', 'on', 'now', '', '', 'flag', '', '', 'on', '', '', '', '', ''];

const PHOTOS = [
  { src: '/photos/study-notes.webp', alt: 'Open notebooks and revision notes on a desk', time: '21:40', label: 'Night revision', tone: 'ink' },
  { src: '/photos/student.webp', alt: 'Student holding a folder', time: '06:15', label: 'Before the 8am paper', tone: 'warm' },
  { src: '/photos/graduate.webp', alt: 'Graduate in cap and gown', time: '11:00', label: 'The walk out', tone: 'lime' },
];

function HomePage() {
  const { hash } = useLocation();
  const [openFaq, setOpenFaq] = useState(0);
  const heroRef = useRef(null);
  const stage = useHeroStage(heroRef);
  const spotlight = useSpotlight();
  const clock = useCountdown(12 * 60 + 48);

  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  const { data: publicStats } = useQuery({
    queryKey: ['public', 'stats'],
    queryFn: publicApi.getStats,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const number = (value) => new Intl.NumberFormat('en-NG').format(Number(value) || 0);
  const stats = publicStats
    ? [
        [number(publicStats.totalQuestions), 'Questions in the bank'],
        [number(publicStats.totalStudents), 'Students practising'],
        [number(publicStats.totalExams), 'Exams completed'],
        [number(publicStats.totalSubjects), 'Courses covered'],
      ]
    : null;

  return (
    <>
      <div className="tfl tfl-page ed-landing">
        <ScrollProgress />
        <LandingNav tone="night" />

        <main>
          {/* ------------------------------------------------------------ hero */}
          <section className="hm-hero" ref={heroRef}>
            <span className="hm-hero-mark" aria-hidden="true">testflow</span>
            <span className="hm-hero-glow" aria-hidden="true" />

            <motion.div
              className="container hm-hero-copy"
              style={stage ? { opacity: stage.copyOpacity, y: stage.copyY } : undefined}
            >
              <p className="hm-eyebrow" style={{ '--d': '30ms' }}>
                <i aria-hidden="true" /> CBT practice <b>· built for Nigerian universities</b>
              </p>
              <h1 style={{ '--d': '90ms' }}>
                <SplitHeading
                  delay={0.25}
                  parts={[{ text: 'Do the exam ' }, { text: 'before', accent: true }, { text: ' the exam.' }]}
                />
              </h1>
              <p className="lead" style={{ '--d': '170ms' }}>
                Timed papers on your real course content, marked the second you submit, with a readiness
                score that names what to fix next.
              </p>
              <div className="hm-actions" style={{ '--d': '240ms' }}>
                <Link to={REGISTER_PATH} className="btn btn-primary">
                  Start practising — free <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
                <a href="#try" className="btn btn-ghost">
                  Sit a demo paper
                </a>
              </div>
              <div className="hm-proof" style={{ '--d': '320ms' }}>
                <span><Check size={13} aria-hidden="true" /> No card to start</span>
                <span><Check size={13} aria-hidden="true" /> Works on any phone</span>
                <span><Check size={13} aria-hidden="true" /> Marked instantly</span>
              </div>
            </motion.div>

            <div className="container hm-stage">
              <span className="hm-stage-tag is-a" aria-hidden="true">Marked in one tap</span>
              <span className="hm-stage-tag is-b" aria-hidden="true">40 questions · 45 min</span>
              <motion.div
                className="hm-console-scroll"
                style={stage ? { rotateX: stage.rotateX, scale: stage.scale, y: stage.y } : undefined}
              >
                <motion.div
                  className="hm-console"
                  initial={{ opacity: 0, y: 28, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.9, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
                >
                  <HeroConsole />
                </motion.div>
              </motion.div>
            </div>
          </section>

          {/* ------------------------------------------------------------ cream sheet */}
          <div className="hm-body">
            <RevealOnScroll className="container hm-statement">
              <p className="hm-section-label is-centred">01 <b>The loop</b></p>
              <h2>
                Answer it. Get marked. <em>Understand why.</em>
              </h2>
              <p>
                That loop is the whole product. No videos to sit through and no waiting for results — just
                the next question, marked, with the reason attached.
              </p>
            </RevealOnScroll>

            <div className="hm-marquee" aria-hidden="true">
              <div className="hm-marquee-track">
                {[...MARQUEE, ...MARQUEE].map(({ code, name }, i) => (
                  <span key={`${code}-${i}`}>
                    <b>{code}</b> {name} <i />
                  </span>
                ))}
              </div>
            </div>

            <section className="hm-figures" aria-label="Testflow in numbers">
              <div className="container hm-figures-grid">
                {stats
                  ? stats.map(([value, label]) => (
                      <div key={label} className="hm-figure">
                        <b>{value}</b>
                        <span>{label}</span>
                      </div>
                    ))
                  : CAPABILITIES.map((label) => (
                      <div key={label} className="hm-figure">
                        <span className="hm-figure-note">
                          <Check size={14} aria-hidden="true" /> {label}
                        </span>
                      </div>
                    ))}
              </div>
            </section>

            <ol id="how-it-works" className="container hm-steps">
              {STEPS.map(({ Icon, title, text }, i) => (
                <RevealOnScroll as="li" key={title} className="hm-step" delay={i * 60}>
                  <span className="hm-step-n">0{i + 1}</span>
                  <span className="hm-step-ic"><Icon size={16} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </RevealOnScroll>
              ))}
            </ol>

            {/* ---------------------------------------------------------- inside a paper */}
            <section id="approach" className="hm-panel-wrap">
              <div className="container">
                <RevealOnScroll className="hm-panel" onPointerMove={spotlight.onPointerMove}>
                  <motion.span className="hm-panel-spot" style={{ background: spotlight.background }} aria-hidden="true" />
                  <span className="hm-panel-glow is-one" aria-hidden="true" />
                  <span className="hm-panel-glow is-two" aria-hidden="true" />
                  <header className="hm-panel-head">
                    <div>
                      <p className="hm-section-label is-night">02 <b>Inside a paper</b></p>
                      <h2>
                        The interface is the rehearsal. <em>Not a film of one.</em>
                      </h2>
                    </div>
                    <p className="side">
                      Everything you meet in practice is what you meet in the hall: the clock, the question
                      map, the marking, the explanation.
                    </p>
                  </header>

                  <div className="hm-panel-grid">
                    <article className="hm-cell is-wide is-lavender">
                      <span className="hm-tag"><ListChecks size={13} aria-hidden="true" /> Marking</span>
                      <h3>Marked the second you submit.</h3>
                      <p>Every question scored, right or wrong, with the reason written out.</p>
                      <div className="hm-markstrip">
                        {MARK_ROWS.map((row) => (
                          <div key={row.label} className="hm-markrow">
                            <span className={row.ok ? 'ok' : 'no'} aria-hidden="true">
                              {row.ok ? <Check size={11} /> : <span style={{ fontSize: 10 }}>×</span>}
                            </span>
                            <b>{row.label}</b>
                            <span className="hm-markrow-answer">{row.answer}</span>
                            <span className="hm-markrow-note">{row.note}</span>
                          </div>
                        ))}
                      </div>
                    </article>

                    <article className="hm-cell is-wide is-readiness">
                      <span className="hm-tag"><TrendingUp size={13} aria-hidden="true" /> Readiness</span>
                      <h3>A score you can act on.</h3>
                      <p>Built from recent papers and broken down by course, so the next session has a target.</p>
                      <div className="hm-readiness">
                        <div className="hm-ring">
                          <div>
                            <Counter value={75} suffix="%" />
                            <small>Readiness</small>
                          </div>
                        </div>
                        <div className="hm-bars">
                          {READINESS_BARS.map(([code, pct], i) => (
                            <div key={code} className="hm-bar">
                              <div><span>{code}</span><span>{pct}%</span></div>
                              <b>
                                <u style={{ '--w': `${pct}%`, '--d': `${i * 110}ms` }} />
                              </b>
                            </div>
                          ))}
                        </div>
                      </div>
                    </article>

                    <article className="hm-cell is-timer">
                      <span className="hm-tag"><Timer size={13} aria-hidden="true" /> Timing</span>
                      <h3>The clock is the exam’s.</h3>
                      <p>Server-owned, unpausable.</p>
                      <div className="hm-timerface" aria-hidden="true">
                        <b>{clock}</b>
                        <span>Time remaining</span>
                      </div>
                    </article>

                    <article className="hm-cell is-nav">
                      <span className="hm-tag"><Flag size={13} aria-hidden="true" /> Navigator</span>
                      <h3>Jump, flag, come back.</h3>
                      <p>Answer, flag the hard ones, return with time left.</p>
                      <div className="hm-navgrid" aria-hidden="true">
                        {NAV_GRID.map((state, i) => (
                          <i key={i} className={state ? `is-${state}` : ''} />
                        ))}
                      </div>
                    </article>

                    <article className="hm-cell is-streak">
                      <span className="hm-tag"><CalendarDays size={13} aria-hidden="true" /> Consistency</span>
                      <h3>Streaks that mean something.</h3>
                      <p>Small sessions, honestly counted.</p>
                      <div>
                        <div className="hm-streak" aria-hidden="true">
                          {[1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 'today'].map((v, i) => (
                            <i key={i} className={v === 'today' ? 'today' : v ? 'on' : ''} />
                          ))}
                        </div>
                        <div className="hm-streak-key">
                          <span>21-day view</span>
                          <span>18 active</span>
                        </div>
                      </div>
                    </article>
                  </div>
                </RevealOnScroll>
              </div>
            </section>

            {/* ---------------------------------------------------------- try it */}
            <section id="try" className="hm-try">
              <span className="hm-try-glow" aria-hidden="true" />
              <div className="container hm-try-grid">
                <RevealOnScroll className="hm-try-copy">
                  <p className="hm-section-label">03 <b>Try it now</b></p>
                  <h2>
                    Three questions. <em>No account.</em>
                  </h2>
                  <p>
                    This is the loop, exactly as it works inside the product — a timer, one tap to answer,
                    instant marking and the explanation underneath.
                  </p>
                  <ul className="hm-try-list">
                    <li><Check size={16} aria-hidden="true" /> Real paper questions, marked on the spot</li>
                    <li><Check size={15} aria-hidden="true" /> An explanation for every answer, right or wrong</li>
                    <li><Check size={15} aria-hidden="true" /> A score at the end that tells you what to revisit</li>
                  </ul>
                  <p className="hm-try-note">Sample questions · nothing is stored until you have an account</p>
                </RevealOnScroll>

                <RevealOnScroll delay={110}>
                  <QuizDemo />
                </RevealOnScroll>
              </div>
            </section>

            {/* ---------------------------------------------------------- courses */}
            <section id="subjects" className="hm-courses">
              <div className="container">
                <RevealOnScroll className="hm-courses-head">
                  <div>
                    <p className="hm-section-label">04 <b>Your courses</b></p>
                    <h2>
                      Practise what’s on <em>your</em> list.
                    </h2>
                  </div>
                  <p className="side">
                    Build a stronger foundation, one topic at a time. Choose a course and find your next step.
                  </p>
                </RevealOnScroll>

                <div className="hm-course-grid">
                  {COURSES.map(({ code, name, topics, Icon, tone }, i) => (
                    <RevealOnScroll key={code} delay={i * 70}>
                      <Tilt className="hm-course-tilt">
                      <Link to={REGISTER_PATH} className={cn('hm-course', `tone-${tone}`)}>
                        <div className="hm-course-top">
                          <span className="hm-course-code">{code}</span>
                          <span className="hm-course-icon"><Icon size={19} aria-hidden="true" /></span>
                        </div>
                        <h3>{name}</h3>
                        <div className="hm-course-topics">
                          {topics.map((topic) => <span key={topic}>{topic}</span>)}
                        </div>
                        <span className="hm-course-go">
                          Start this course <ArrowUpRight size={13} aria-hidden="true" />
                        </span>
                      </Link>
                      </Tilt>
                    </RevealOnScroll>
                  ))}
                </div>
              </div>
            </section>

            {/* ---------------------------------------------------------- photo band */}
            <section className="hm-photos">
              <div className="container hm-photos-head">
                <p className="hm-section-label">05 <b>The hours nobody sees</b></p>
                <h2>
                  Practice looks <em>like this.</em>
                </h2>
              </div>
              <div className="hm-photo-row">
                {PHOTOS.map(({ src, alt, time, label, tone }, i) => (
                  <Parallax key={src} distance={i === 1 ? 60 : 34} className="hm-photo-parallax">
                    <figure className={cn('hm-photo', `tone-${tone}`)} style={{ '--d': `${i * 90}ms` }}>
                      <img src={src} alt={alt} loading="lazy" />
                      <figcaption>
                        <b>{time}</b>
                        <span>{label}</span>
                      </figcaption>
                    </figure>
                  </Parallax>
                ))}
              </div>
            </section>

            {/* ---------------------------------------------------------- paths */}
            <section id="paths" className="container hm-paths-wrap">
              <RevealOnScroll className="hm-paths-head">
                <p className="hm-section-label">06 <b>Two ways in</b></p>
                <h2>
                  Built for independent study <em>and</em> whole institutions.
                </h2>
              </RevealOnScroll>

              <div className="hm-paths">
                <RevealOnScroll className="hm-path">
                  <span className="hm-path-tag"><GraduationCap size={13} aria-hidden="true" /> For students</span>
                  <h3>Study on your own terms.</h3>
                  <p>Create an account, practise your courses at your own pace, sit timed papers and see exactly where to improve.</p>
                  <ul>
                    <li><Check size={15} aria-hidden="true" /> Course-by-course practice</li>
                    <li><Check size={15} aria-hidden="true" /> Timed CBT with instant results</li>
                    <li><Check size={15} aria-hidden="true" /> Progress, history and review</li>
                  </ul>
                  <Link to={REGISTER_PATH} className="btn btn-ghost">
                    Start as a student <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                </RevealOnScroll>

                <RevealOnScroll className="hm-path is-ink" delay={100}>
                  <span className="hm-path-figure" aria-hidden="true" />
                  <span className="hm-path-tag"><Building2 size={13} aria-hidden="true" /> For schools &amp; centres</span>
                  <h3>Run your own branded CBT.</h3>
                  <p>Your own exam portal with student management, Live CBT and optional paid exams — on your name, your logo and your address.</p>
                  <ul>
                    <li><Check size={15} aria-hidden="true" /> Anytime and Live CBT exams</li>
                    <li><Check size={15} aria-hidden="true" /> Question banks, results and CSV exports</li>
                    <li><Check size={15} aria-hidden="true" /> Plans for schools, centres and educators</li>
                  </ul>
                  <Link to="/everybody" className="btn btn-lime">
                    Explore Testflow for Everyone <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                </RevealOnScroll>
              </div>
            </section>

            {/* ---------------------------------------------------------- quote */}
            <section className="container hm-quote-wrap">
              <RevealOnScroll className="hm-quote">
                <div className="hm-quote-media">
                  <img src="/photos/hero-student.webp" alt="Student studying with a laptop" loading="lazy" />
                </div>
                <div className="hm-quote-body">
                  <p className="hm-section-label">Why we built it</p>
                  <blockquote>
                    “I used to revise everything and hope for the best. Now I know what to focus on. By exam
                    week, I feel <em>prepared, not panicked.</em>”
                  </blockquote>
                  <p className="hm-quote-who"><i aria-hidden="true" /> A student’s next chapter</p>
                  <small>Illustrative student story — send yours and be the first real one on this page.</small>
                </div>
              </RevealOnScroll>
            </section>

            {/* ---------------------------------------------------------- faq */}
            <section id="faq" className="hm-faq-wrap">
              <div className="container hm-faq">
                <RevealOnScroll className="hm-faq-side">
                  <p className="hm-section-label">07 <b>Questions</b></p>
                  <h2>
                    Good questions. <em>Clear answers.</em>
                  </h2>
                  <p>Getting started shouldn’t feel like another test. Here’s what you need to know.</p>
                  <a className="hm-faq-link" href="mailto:hello@testflow.com.ng">
                    Still have a question? Get in touch <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </RevealOnScroll>

                <RevealOnScroll className="hm-qa" delay={90}>
                  {FAQS.map(([q, a], i) => {
                    const open = openFaq === i;
                    return (
                      <div key={q} className={cn('hm-qa-item', open && 'is-open')}>
                        <h3>
                          <button
                            type="button"
                            className="hm-qa-btn"
                            aria-expanded={open}
                            aria-controls={`faq-panel-${i}`}
                            id={`faq-button-${i}`}
                            onClick={() => setOpenFaq(open ? -1 : i)}
                          >
                            <span className="hm-qa-n">0{i + 1}</span>
                            <span className="hm-qa-q">{q}</span>
                            <i aria-hidden="true" />
                          </button>
                        </h3>
                        <div className="hm-qa-panel" id={`faq-panel-${i}`} role="region" aria-labelledby={`faq-button-${i}`}>
                          <div><p>{a}</p></div>
                        </div>
                      </div>
                    );
                  })}
                </RevealOnScroll>
              </div>
            </section>

            {/* ---------------------------------------------------------- cta */}
            <section className="container hm-cta-wrap">
              <RevealOnScroll className="hm-cta">
                <span className="hm-cta-glow" aria-hidden="true" />
                <div>
                  <p className="eyebrow">You don’t have to do it all today</p>
                  <h2>
                    Your next chapter starts with <em>one small step.</em>
                  </h2>
                  <p>A clear plan. A little practice. A more confident you.</p>
                </div>
                <div className="hm-cta-action">
                  <Magnetic strength={10}>
                    <Link to={REGISTER_PATH} className="btn btn-lime">
                      Get started with Testflow <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </Magnetic>
                  <small>Free to start · find your pace</small>
                </div>
              </RevealOnScroll>
            </section>
          </div>
        </main>
      </div>
      <LandingFooter tone="night" />
    </>
  );
}

export default HomePage;

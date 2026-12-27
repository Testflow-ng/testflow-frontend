import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  BookOpenCheck,
  Building2,
  CalendarDays,
  Check,
  FlaskConical,
  Flag,
  GraduationCap,
  Languages,
  Sigma,
  Sprout,
  Timer,
  TrendingUp,
} from 'lucide-react';
import LandingNav from '../components/landing/LandingNav.jsx';
import LandingFooter from '../components/landing/LandingFooter.jsx';
import Logo from '../components/Logo.jsx';
import { publicApi } from '../api/public.js';
import { REGISTER_PATH } from '../features/auth/paths.js';
import { cn } from '../utils/cn.js';
import './landing.css';

const CAPABILITIES = [
  'Timed CBT practice',
  'Instant scoring and explanations',
  'Course-by-course progress',
  'Works on any phone',
];

const SUBJECTS = [
  { code: 'MTH101', name: 'Elementary Mathematics I', topics: 'Algebra · Calculus · Statistics', Icon: Sigma },
  { code: 'GST101', name: 'Use of English', topics: 'Grammar · Comprehension · Usage', Icon: Languages },
  { code: 'BIO101', name: 'General Biology I', topics: 'Cells · Genetics · Ecology', Icon: Sprout },
  { code: 'CHM101', name: 'General Chemistry I', topics: 'Atoms · Reactions · Equations', Icon: FlaskConical },
];

const STEPS = [
  { Icon: Flag, title: 'Pick a course', text: 'Choose the course and paper you are preparing for.' },
  { Icon: CalendarDays, title: 'Sit a timed paper', text: 'Practise under real CBT conditions with a visible countdown.' },
  { Icon: Timer, title: 'Review the answers', text: 'Read clear corrections and see where marks were lost.' },
  { Icon: TrendingUp, title: 'Track the trend', text: 'Follow your scores by subject and decide what to study next.' },
];

const FAQS = [
  ['How does Testflow help me prepare for my university exams?', 'Practise your courses topic by topic, try timed CBT questions and learn from clear explanations. Your progress page shows where to focus next.'],
  ['How much time should I study each day?', 'Start with 15–20 focused minutes. Short, regular sessions are easier to build into your day; you can adjust as exams get closer.'],
  ['Can I practise on my phone?', 'Yes. Study in your mobile browser, on a tablet or on a laptop. No download is needed, so your next session can fit around lectures, labs and life.'],
  ['Can my school or tutorial centre use Testflow?', 'Yes. Testflow for Everyone gives schools, colleges and tutorial centres their own branded CBT portal with student management, Live CBT and optional paid exams. Explore it from the “For schools” link in the navigation.'],
  ['What if I’m starting from scratch?', 'That’s a good place to begin. Start with the basics, use the explanations to close gaps and build up at your own pace. You don’t need to know it all already.'],
];

const PLAN_BARS = [['MTH101', 78], ['GST101', 64], ['BIO101', 52]];

const SAMPLE_OPTIONS = [
  { key: 'A', label: 'Mitochondrion' },
  { key: 'B', label: 'Ribosome' },
  { key: 'C', label: 'Lysosome' },
];

function HomePage() {
  const { hash } = useLocation();
  const [openFaq, setOpenFaq] = useState(() => new Set([0]));
  const [samplePick, setSamplePick] = useState(null);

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

  const toggleFaq = (i) =>
    setOpenFaq((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <>
      <div className="tfl tfl-page ed-landing">
        <LandingNav />

        <main>
          <section className="container ed-hero">
            <div className="ed-hero-copy">
              <p className="eyebrow ed-enter" style={{ '--d': '40ms' }}>CBT practice · OAU &amp; beyond</p>
              <h1 className="ed-enter" style={{ '--d': '110ms' }}>
                Practise the paper. <em>Know what to fix.</em>
              </h1>
              <p className="lead ed-enter" style={{ '--d': '190ms' }}>
                Sit timed CBT papers for your courses, get instant marking and review every correction. TestFlow turns each
                attempt into one clear next step.
              </p>
              <div className="btn-row ed-enter" style={{ '--d': '260ms' }}>
                <Link to={REGISTER_PATH} className="btn btn-primary">
                  Start free <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
                <Link to="/#how-it-works" className="btn btn-ghost">
                  See how it works
                </Link>
              </div>
              <div className="ed-hero-proof ed-enter" style={{ '--d': '330ms' }}>
                <span><Check size={14} aria-hidden="true" /> Built for university students</span>
                <span><Check size={14} aria-hidden="true" /> Works on any phone</span>
              </div>
            </div>

            <div className="ed-board ed-enter-board" aria-hidden="true">
              <div className="ed-board-top">
                <span>Study ledger / week 06</span>
                <span className="ed-board-tag"><i /> Live</span>
              </div>
              <div className="ed-board-score">
                <div>
                  <p className="ed-board-kicker">Readiness</p>
                  <p className="ed-board-figure">75<span>%</span></p>
                  <p className="ed-board-note">Across 4 recent papers</p>
                </div>
                <div className="ed-board-ring">
                  <div><span>75</span><small>%</small></div>
                </div>
              </div>
              <div className="ed-board-rows">
                {PLAN_BARS.map(([code, pct], i) => (
                  <div className="ed-board-row" key={code}>
                    <div><span>{code}</span><i>{pct}%</i></div>
                    <b><u style={{ width: `${pct}%`, '--d': `${480 + i * 110}ms` }} /></b>
                  </div>
                ))}
              </div>
              <div className="ed-board-foot">
                <div className="ed-board-tile is-lime">
                  <span>Next paper</span>
                  <b>MTH101 · 45 min</b>
                </div>
                <div className="ed-board-tile is-ink">
                  <span>Study streak</span>
                  <b>5 days</b>
                </div>
              </div>
            </div>
          </section>

          <section className="ed-stats" aria-label="Testflow in numbers">
            <div className="container ed-stats-grid">
              {stats
                ? stats.map(([value, label]) => (
                    <div key={label} className="ed-stat">
                      <b>{value}</b>
                      <span>{label}</span>
                    </div>
                  ))
                : CAPABILITIES.map((label) => (
                    <div key={label} className="ed-stat ed-stat-text">
                      <span>{label}</span>
                    </div>
                  ))}
            </div>
          </section>

          <section className="container ed-loop-section" aria-labelledby="study-loop-title">
            <div className="ed-loop-head">
              <p className="eyebrow">One clear study loop</p>
              <h2 id="study-loop-title">
                Your course, the paper, the review — <em>one place.</em>
              </h2>
            </div>
            <div className="ed-loop">
              <svg className="ed-loop-lines" viewBox="0 0 1200 440" fill="none" aria-hidden="true" preserveAspectRatio="none">
                <path d="M120 62C380 62 430 210 528 220" />
                <path d="M118 170C360 170 430 214 528 220" className="is-accent" />
                <path d="M118 285C360 285 430 226 528 220" />
                <path d="M150 390C380 390 440 232 528 220" className="is-accent" />
                <path d="M1080 62C820 62 770 210 672 220" />
                <path d="M1082 170C840 170 770 214 672 220" className="is-accent" />
                <path d="M1082 285C840 285 770 226 672 220" />
                <path d="M1050 390C820 390 760 232 672 220" />
                <circle cx="600" cy="220" r="92" className="is-glow" />
              </svg>
              <span className="ed-loop-node node-a"><BookOpenCheck size={14} aria-hidden="true" /> Course practice</span>
              <span className="ed-loop-node node-b"><Timer size={14} aria-hidden="true" /> Timed papers</span>
              <span className="ed-loop-node node-c"><Check size={14} aria-hidden="true" /> Instant marking</span>
              <span className="ed-loop-node node-d"><Flag size={14} aria-hidden="true" /> Corrections</span>
              <span className="ed-loop-node node-e"><TrendingUp size={14} aria-hidden="true" /> Readiness</span>
              <span className="ed-loop-node node-f"><GraduationCap size={14} aria-hidden="true" /> What to study next</span>
              <div className="ed-loop-core">
                <span className="ed-loop-mark"><Logo size={30} withWordmark={false} /></span>
                <b>TestFlow</b>
                <small>Your study loop</small>
              </div>
            </div>
            <p className="ed-loop-caption">Every attempt feeds the next. No guesswork about what to practise tomorrow.</p>
          </section>

          <section id="approach" className="container section">
            <div className="split-head">
              <div>
                <p className="eyebrow">Less cramming. More growing.</p>
                <h2>
                  Built for how you <em>actually study.</em>
                </h2>
              </div>
              <p className="side">
                Learning is personal. Your prep should be too. Turn the big picture into clear, practical steps you can build on.
              </p>
            </div>

            <div className="ed-approach-grid">
              <article className="ed-feature-card is-lavender">
                <div className="ed-feature-head">
                  <span className="ed-index">01 / Progress</span>
                  <h3>A record that gets you.</h3>
                </div>
                <p>Every paper adds to a clear readiness figure, with the subjects that need attention named directly.</p>
                <div className="ed-mini-chart" aria-hidden="true">
                  <div className="ed-mini-stat">
                    <small>Latest paper</small>
                    <b>+18%</b>
                    <small>Accuracy trend</small>
                  </div>
                  <div className="ed-mini-bars">
                    {[30, 42, 36, 62, 48, 74, 88].map((h, i) => (
                      <u key={i} style={{ height: `${h}%` }} className={i === 6 ? 'is-accent' : ''} />
                    ))}
                  </div>
                </div>
              </article>

              <article className="ed-feature-card is-sage">
                <div className="ed-feature-head">
                  <span className="ed-index">02 / Practice</span>
                  <h3>Make every answer count.</h3>
                </div>
                <p>Focused CBT questions, useful explanations and study materials that help the ideas really stick.</p>
                <div className="ed-sample-question">
                  <div className="ed-sample-meta">
                    <BookOpenCheck size={14} aria-hidden="true" /> Sample question · Cell structure
                  </div>
                  <p id="sample-question">Which organelle is responsible for protein synthesis?</p>
                  <ul aria-labelledby="sample-question">
                    {SAMPLE_OPTIONS.map((option) => {
                      const picked = samplePick === option.key;
                      const correct = option.key === 'B';
                      return (
                        <li key={option.key}>
                          <button
                            type="button"
                            className={cn(
                              'ed-sample-option',
                              samplePick && correct && 'is-correct',
                              picked && !correct && 'is-wrong',
                            )}
                            aria-pressed={picked}
                            onClick={() => setSamplePick(option.key)}
                          >
                            <span>{option.key}</span>
                            {option.label}
                            {samplePick && correct ? <Check size={14} aria-hidden="true" /> : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <p className={cn('ed-sample-feedback', samplePick && (samplePick === 'B' ? 'is-good' : 'is-bad'))}>
                    {!samplePick
                      ? 'Pick an answer to try the feedback.'
                      : samplePick === 'B'
                        ? 'Correct. Ribosomes assemble amino acids into proteins.'
                        : 'Not quite. The ribosome is the protein factory — try again.'}
                  </p>
                </div>
              </article>
            </div>
          </section>

          <section id="paths" className="container section">
            <div className="split-head">
              <div>
                <p className="eyebrow">One platform. Two ways in.</p>
                <h2>
                  Built for independent study <em>and</em> whole institutions.
                </h2>
              </div>
              <p className="side">
                Start with a personal Testflow account, or run exams for your own students on a branded portal. Both use the same
                reliable exam engine.
              </p>
            </div>
            <div className="ed-paths">
              <article className="ed-path-card">
                <span className="ed-path-tag"><GraduationCap size={14} aria-hidden="true" /> For students</span>
                <h3>Study on your own terms.</h3>
                <p>Create an account, practise your courses at your own pace, sit timed papers and see exactly where to improve.</p>
                <ul>
                  <li><Check size={15} aria-hidden="true" /> Course-by-course practice</li>
                  <li><Check size={15} aria-hidden="true" /> Timed CBT with instant results</li>
                  <li><Check size={15} aria-hidden="true" /> Progress, history and review</li>
                  <li><Check size={15} aria-hidden="true" /> Works on any phone</li>
                </ul>
                <Link to={REGISTER_PATH} className="btn btn-ghost">
                  Start as a student <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </article>
              <article className="ed-path-card is-ink">
                <span className="ed-path-tag"><Building2 size={14} aria-hidden="true" /> For schools &amp; tutorial centres</span>
                <h3>Run your own branded CBT.</h3>
                <p>Testflow for Everyone gives your institution a branded exam portal with student management, Live CBT and optional paid exams.</p>
                <ul>
                  <li><Check size={15} aria-hidden="true" /> Your name, logo and web address</li>
                  <li><Check size={15} aria-hidden="true" /> Anytime and Live CBT exams</li>
                  <li><Check size={15} aria-hidden="true" /> Question banks, results and CSV exports</li>
                  <li><Check size={15} aria-hidden="true" /> Plans for schools, centres and educators</li>
                </ul>
                <Link to="/everybody" className="btn btn-lime">
                  Explore Testflow for Everyone <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </article>
            </div>
          </section>

          <section id="subjects" className="ed-subjects">
            <div className="container">
              <div className="split-head ed-split-light">
                <div>
                  <p className="eyebrow lime">Your courses. Your starting point.</p>
                  <h2>Practise what’s on your course list.</h2>
                </div>
                <p className="side">
                  Build a stronger foundation, one topic at a time. Choose a course and find your next step.
                </p>
              </div>
              <div className="ed-subject-grid">
                {SUBJECTS.map(({ code, name, topics, Icon }, index) => (
                  <Link key={code} to={REGISTER_PATH} className="ed-subject">
                    <div className="ed-subject-top">
                      <span className="ed-subject-code">{code}</span>
                      <Icon size={20} aria-hidden="true" />
                    </div>
                    <h3>{name}</h3>
                    <small>{topics}</small>
                    <span className="ed-subject-arrow">
                      0{index + 1} <ArrowUpRight size={14} aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <section id="how-it-works" className="container section">
            <div className="how-head">
              <div>
                <p className="eyebrow">A little progress goes a long way</p>
                <h2>
                  From “where do I start?” to <em>“I’ve got this.”</em>
                </h2>
              </div>
              <Link to={REGISTER_PATH} className="btn btn-ghost">
                Find your first step
              </Link>
            </div>
            <ol className="ed-steps">
              {STEPS.map(({ Icon, title, text }, i) => (
                <li key={title}>
                  <div className="ed-step-top">
                    <span className="n">{String(i + 1).padStart(2, '0')}</span>
                    <Icon size={18} aria-hidden="true" />
                  </div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>

            <figure className="ed-testimonial">
              <img
                src="/photos/student.webp"
                alt="Smiling student holding a blue folder"
                width="357"
                height="410"
                loading="lazy"
              />
              <figcaption>
                <p className="eyebrow">Confidence, one session at a time</p>
                <blockquote>
                  “I used to revise everything and hope for the best. Now I know what to focus on. By exam week, I feel{' '}
                  <em>prepared, not panicked.</em>”
                </blockquote>
                <p className="who">A student’s next chapter</p>
                <small>Illustrative student story (send your story to us to be the first)</small>
              </figcaption>
            </figure>
          </section>

          <section id="faq" className="ed-faq">
            <div className="container ed-faq-grid">
              <div>
                <p className="eyebrow">A little clarity before you begin</p>
                <h2>
                  Good questions. <em>Clear answers.</em>
                </h2>
                <p className="side">Getting started shouldn’t feel like another test. Here’s what you need to know.</p>
                <a className="ed-inline-link" href="mailto:hello@testflow.com.ng">
                  Still have a question? Get in touch <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>
              <div className="accordion">
                {FAQS.map(([q, a], i) => (
                  <details
                    key={q}
                    open={openFaq.has(i)}
                    onToggle={(e) => {
                      if (e.currentTarget.open !== openFaq.has(i)) toggleFaq(i);
                    }}
                  >
                    <summary>{q}</summary>
                    <p>{a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <section className="container ed-cta-wrap">
            <div className="ed-cta">
              <div>
                <p className="eyebrow lime">You don’t have to do it all today</p>
                <h2>
                  Your next chapter starts with <em>one small step.</em>
                </h2>
                <p>A clear plan. A little practice. A more confident you.</p>
              </div>
              <div className="ed-cta-action">
                <Link to={REGISTER_PATH} className="btn btn-lime">
                  Start free <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
                <small>Find your pace. Start where you are.</small>
              </div>
            </div>
          </section>
        </main>
      </div>
      <LandingFooter />
    </>
  );
}

export default HomePage;

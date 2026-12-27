import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Lightbulb, RotateCcw, Timer, X } from 'lucide-react';
import { cn } from '../../../utils/cn.js';
import { REGISTER_PATH } from '../../../features/auth/paths.js';

const QUESTIONS = [
  {
    course: 'MTH101',
    topic: 'Differentiation',
    prompt: 'If f(x) = 3x² − 2x + 1, what is f′(2)?',
    options: ['10', '6x − 2', '14', '12'],
    answer: 0,
    why: 'Differentiate first: f′(x) = 6x − 2. Then substitute x = 2, so f′(2) = 12 − 2 = 10. Option B is the derivative itself, not its value at 2.',
  },
  {
    course: 'GST101',
    topic: 'Use of English',
    prompt: 'Choose the option nearest in meaning to “meticulous”.',
    options: ['Careless with detail', 'Very careful about detail', 'Quick to decide', 'Hard to please'],
    answer: 1,
    why: 'Meticulous means showing great attention to detail. “Hard to please” describes a fussy person, which is a different idea.',
  },
  {
    course: 'CHM101',
    topic: 'Redox',
    prompt: 'What is the oxidation state of chromium in K₂Cr₂O₇?',
    options: ['+3', '+7', '+6', '+2'],
    answer: 2,
    why: 'Two potassium ions give +2 and seven oxygens give −14, so the two chromium atoms must total +12. Each chromium is therefore +6.',
  },
];

const pad = (n) => String(n).padStart(2, '0');

/**
 * A real, three-question paper a visitor can sit without an account: timer running,
 * instant marking, an explanation per answer and a score at the end. It is the
 * shortest honest version of the product, so the page does not have to describe it.
 */
function QuizDemo() {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState([]);
  const [seconds, setSeconds] = useState(0);
  const [done, setDone] = useState(false);

  const question = QUESTIONS[index];
  const pick = picks[index];
  const answered = typeof pick === 'number';

  useEffect(() => {
    if (done) return undefined;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [done]);

  const score = picks.reduce((total, choice, i) => (choice === QUESTIONS[i].answer ? total + 1 : total), 0);

  const reset = () => {
    setIndex(0);
    setPicks([]);
    setSeconds(0);
    setDone(false);
  };

  if (done) {
    const band =
      score === QUESTIONS.length
        ? { title: 'Full marks.', note: 'That is the loop: answer, get marked, read why. The real bank has your whole course in it.' }
        : score > 0
          ? { title: 'That is the point of practice.', note: 'Every paper names the gaps and explains the fix. Do that a few times a week and the trend moves.' }
          : { title: 'Now you know where to start.', note: 'Nothing here is scored against you. Read the explanations, try again, and the next paper is easier.' };
    return (
      <div className="qd-card is-result">
        <div className="qd-result">
          <p className="qd-kicker">Demo paper · marked</p>
          <div className="qd-score" aria-label={`Score ${score} out of ${QUESTIONS.length}`}>
            <b>{score}</b>
            <span>/ {QUESTIONS.length}</span>
          </div>
          <h3>{band.title}</h3>
          <p className="qd-note">{band.note}</p>
          <div className="qd-review">
            {QUESTIONS.map((q, i) => {
              const right = picks[i] === q.answer;
              return (
                <div key={q.prompt} className={cn('qd-review-row', right ? 'is-good' : 'is-bad')}>
                  <span className="qd-review-mark" aria-hidden="true">{right ? <Check size={12} /> : <X size={12} />}</span>
                  <span className="qd-review-topic">{q.course}</span>
                  <span className="qd-review-right">{right ? 'Correct' : 'Worth another look'}</span>
                </div>
              );
            })}
          </div>
          <div className="qd-actions">
            <button type="button" className="btn btn-ghost" onClick={reset}>
              <RotateCcw size={15} aria-hidden="true" /> Try again
            </button>
            <Link to={REGISTER_PATH} className="btn btn-primary">
              Start your own papers <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <p className="qd-fine">Sample questions, marked on this page. A free account keeps your score and history.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="qd-card">
      <div className="qd-head">
        <div>
          <p className="qd-kicker">Demo paper · {question.course}</p>
          <p className="qd-topic">{question.topic}</p>
        </div>
        <div className="qd-clock">
          <Timer size={13} aria-hidden="true" />
          <span>{pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}</span>
        </div>
      </div>

      <div className="qd-dots" aria-hidden="true">
        {QUESTIONS.map((q, i) => (
          <u
            key={q.course}
            className={cn(
              i === index && 'is-now',
              i < index && (picks[i] === QUESTIONS[i].answer ? 'is-good' : 'is-bad'),
            )}
          />
        ))}
      </div>

      <p className="qd-count">Question {index + 1} of {QUESTIONS.length}</p>
      <h3 className="qd-prompt">{question.prompt}</h3>

      <ul className="qd-options" aria-label="Answer options">
        {question.options.map((option, i) => {
          const state = !answered
            ? ''
            : i === question.answer
              ? 'is-correct'
              : i === pick
                ? 'is-wrong'
                : 'is-dim';
          return (
            <li key={option}>
              <button
                type="button"
                className={cn('qd-option', state)}
                aria-pressed={pick === i}
                onClick={() => {
                  if (answered) return;
                  const next = [...picks];
                  next[index] = i;
                  setPicks(next);
                }}
              >
                <span className="qd-key">{String.fromCharCode(65 + i)}</span>
                <span>{option}</span>
                {answered && i === question.answer ? <Check size={15} aria-hidden="true" /> : null}
                {answered && i === pick && i !== question.answer ? <X size={15} aria-hidden="true" /> : null}
              </button>
            </li>
          );
        })}
      </ul>

      <div className={cn('qd-why', answered && (pick === question.answer ? 'is-good' : 'is-bad'))} aria-live="polite">
        {answered ? (
          <>
            <p className="qd-verdict">
              {pick === question.answer ? <Check size={13} aria-hidden="true" /> : <X size={13} aria-hidden="true" />}
              {pick === question.answer ? 'Correct' : `The answer is ${String.fromCharCode(65 + question.answer)}`}
            </p>
            <p><Lightbulb size={13} aria-hidden="true" /> {question.why}</p>
          </>
        ) : (
          <p className="qd-idle">Choose an answer. Marking is instant and an explanation follows.</p>
        )}
      </div>

      <div className="qd-foot">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!answered}
          onClick={() => (index === QUESTIONS.length - 1 ? setDone(true) : setIndex(index + 1))}
        >
          {index === QUESTIONS.length - 1 ? 'See my score' : 'Next question'}
          <ArrowRight size={15} aria-hidden="true" />
        </button>
        <small>{answered ? 'Marked and explained.' : 'One tap marks it.'}</small>
      </div>
    </div>
  );
}

export default QuizDemo;

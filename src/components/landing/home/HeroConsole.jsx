import { useEffect, useState } from 'react';
import { ArrowRight, Check, Flag, Lightbulb, X } from 'lucide-react';
import { cn } from '../../../utils/cn.js';

const QUESTION = {
  code: 'MTH101',
  paper: 'Mathematics · Paper 2',
  index: 7,
  total: 40,
  marks: 2,
  prompt: 'If f(x) = 3x² − 2x + 1, what is f′(2)?',
  options: [
    { key: 'A', label: '10' },
    { key: 'B', label: '6x − 2' },
    { key: 'C', label: '14' },
    { key: 'D', label: '12' },
  ],
  answer: 'A',
  why: 'f′(x) = 6x − 2. Substitute x = 2 and the gradient is 12 − 2 = 10.',
};

const MAP = [
  'done', 'done', 'done', 'done', 'done', 'done',
  'now', 'todo', 'todo', 'flag', 'todo', 'todo',
];

const pad = (n) => String(n).padStart(2, '0');

/**
 * The hero surface: a working CBT paper, not a screenshot. A visitor can answer the
 * question and read the marking and explanation the product actually gives back.
 * The countdown is a demo clock, labelled as such, and it stops at zero.
 */
function HeroConsole() {
  const [pick, setPick] = useState(null);
  const [seconds, setSeconds] = useState(12 * 60 + 48);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);

  const answered = Boolean(pick);
  const correct = pick === QUESTION.answer;

  return (
    <div className="hc">
      <div className="hc-chrome">
        <span className="hc-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="hc-url">testflow.com.ng/exam/mth101</span>
        <span className="hc-live"><i aria-hidden="true" /> In progress</span>
      </div>

      <div className="hc-top">
        <div className="hc-title">
          <span className="hc-code">{QUESTION.code}</span>
          <span className="hc-paper">{QUESTION.paper}</span>
        </div>
        <div className="hc-clock" aria-label={`Demo time remaining ${Math.floor(seconds / 60)} minutes`}>
          <small>Time left</small>
          <b>{pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}</b>
        </div>
      </div>

      <div className="hc-meter" aria-hidden="true">
        <u style={{ width: `${(QUESTION.index / QUESTION.total) * 100}%` }} />
      </div>

      <div className="hc-sheet">
        <div className="hc-qhead">
          <span>Question {QUESTION.index} of {QUESTION.total}</span>
          <span className="hc-marks">{QUESTION.marks} marks</span>
        </div>

        <p className="hc-prompt">{QUESTION.prompt}</p>

        <ul className="hc-options" aria-label="Answer options">
          {QUESTION.options.map((option) => {
            const isPicked = pick === option.key;
            const isAnswer = option.key === QUESTION.answer;
            const state = !answered
              ? isPicked ? 'is-picked' : ''
              : isAnswer ? 'is-correct' : isPicked ? 'is-wrong' : 'is-dim';
            return (
              <li key={option.key}>
                <button
                  type="button"
                  className={cn('hc-option', state)}
                  aria-pressed={isPicked}
                  onClick={() => setPick(option.key)}
                >
                  <span className="hc-key">{option.key}</span>
                  <span className="hc-label">{option.label}</span>
                  {answered && isAnswer ? <Check size={15} aria-hidden="true" /> : null}
                  {answered && isPicked && !isAnswer ? <X size={15} aria-hidden="true" /> : null}
                </button>
              </li>
            );
          })}
        </ul>

        <div className={cn('hc-feedback', answered && (correct ? 'is-good' : 'is-bad'))} aria-live="polite">
          {!answered ? (
            <p className="hc-hint">Pick an answer — marking here is instant, like the real paper.</p>
          ) : (
            <>
              <p className="hc-verdict">
                {correct ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
                {correct ? 'Correct · +2 marks' : `Not quite · the answer is ${QUESTION.answer}`}
              </p>
              <p className="hc-why"><Lightbulb size={14} aria-hidden="true" /> {QUESTION.why}</p>
            </>
          )}
        </div>

        <div className="hc-foot">
          <div className="hc-map" aria-hidden="true">
            {MAP.map((state, i) => (
              <span key={i} className={cn('hc-cell', `is-${state}`)}>{i + 1}</span>
            ))}
          </div>
          <button type="button" className="hc-next" disabled={!answered} onClick={() => setPick(null)}>
            {answered ? 'Try again' : 'Mark answer'}
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="hc-corner" aria-hidden="true">
        <Flag size={13} /> Demo paper · sample questions
      </div>
    </div>
  );
}

export default HeroConsole;

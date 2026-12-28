import MathText from '../MathText.jsx';

/**
 * The shared passage (text and/or picture) above a passage question, plus the
 * question's own picture. Renders nothing when the question has neither, so
 * plain questions are unchanged. Passage text supports the same $...$ maths
 * as stems.
 */
function PassageBlock({ passageText, passageImageUrl, stemImageUrl }) {
  if (!passageText && !passageImageUrl && !stemImageUrl) return null;
  return (
    <div className="mb-5 space-y-4">
      {(passageText || passageImageUrl) && (
        <div className="rounded-2xl border border-border bg-surface-strong/40 p-4 sm:p-5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
            Passage
          </p>
          {passageText && (
            <div className="whitespace-pre-line text-[15.5px] leading-relaxed text-foreground-strong">
              <MathText>{passageText}</MathText>
            </div>
          )}
          {passageImageUrl && (
            <img
              src={passageImageUrl}
              alt="Passage picture"
              loading="lazy"
              className="mt-3 h-auto max-h-96 w-auto max-w-full rounded-xl object-contain"
            />
          )}
        </div>
      )}
      {stemImageUrl && (
        <img
          src={stemImageUrl}
          alt="Picture for this question"
          loading="lazy"
          className="h-auto max-h-72 w-auto max-w-full rounded-xl object-contain"
        />
      )}
    </div>
  );
}

export default PassageBlock;

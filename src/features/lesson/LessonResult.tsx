import { Sparkles } from 'lucide-react'
import type { LessonCompletion } from './LessonTypingSession'
import { Button } from '../../components/ui/Button'
import { Mascot } from '../../components/ui/Mascot'
import { PageHeading } from '../../components/ui/PageHeading'
import { useCountUp } from '../../components/ui/useCountUp'

interface LessonResultProps {
  completion: LessonCompletion
  onRetry: () => void
  onReview: () => void
  onContinue: () => void
}

export default function LessonResult({
  completion,
  onRetry,
  onReview,
  onContinue,
}: LessonResultProps) {
  const { outcome, result } = completion
  const countedExp = useCountUp(outcome.expGained)
  const mistypedWords = [
    ...new Set(result.mistakes.map((mistake) => mistake.targetText)),
  ]

  const stats = [
    { label: 'Accuracy', value: `${Math.round(result.accuracy)}%` },
    { label: 'Typing speed', value: `${Math.round(result.speedWpm)} WPM` },
    { label: 'Time', value: `${Math.round(result.durationSeconds)}s` },
    { label: 'Mistakes', value: `${result.rejectedKeystrokes}` },
  ]

  return (
    <>
      <PageHeading
        eyebrow="NICE WORK"
        title="Lesson complete!"
        aside={
          <Mascot
            className={`w-20 shrink-0 sm:w-28 ${outcome.leveledUp ? 'pop' : ''}`}
          />
        }
      >
        <div className="mt-2 flex min-h-7 flex-wrap items-center gap-3">
          <p className="text-muted">
            {/* Screen readers get the final number, not the count. */}
            <span className="sr-only">
              +{outcome.expGained} EXP — now level {outcome.level}
            </span>
            <span aria-hidden="true" className="tabular-nums">
              +{countedExp} EXP · Level {outcome.level}
            </span>
          </p>
          {outcome.leveledUp && (
            <p className="pop inline-flex items-center gap-1.5 rounded-full bg-mint-100 px-3 py-1 text-sm font-bold text-mint-900">
              <Sparkles aria-hidden="true" size={14} />
              Level up!
            </p>
          )}
        </div>
      </PageHeading>
      <section
        aria-label="Lesson results"
        className="mt-6 rounded-3xl bg-card p-5 shadow-card sm:p-6"
      >
        <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
          {stats.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="mt-1 text-xs font-semibold text-subtle">
                {label}
              </dt>{' '}
              <dd className="text-2xl font-bold tracking-tight text-ink">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        {result.mistakes.length === 0 ? (
          <p className="mt-5 text-sm font-semibold text-mint-700">
            No mistakes — nice work!
          </p>
        ) : (
          <>
            <h2 className="mt-5 text-sm font-bold text-ink-soft">
              Words to review
            </h2>
            <ul className="mt-1 list-disc pl-5 text-sm text-ink-muted">
              {mistypedWords.map((targetText) => (
                <li key={targetText}>{targetText}</li>
              ))}
            </ul>
          </>
        )}
      </section>
      {outcome.unlockedNextLessonId && (
        <p className="mt-4 text-sm font-semibold text-peach-700">
          Next lesson unlocked.
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="secondary" onClick={onRetry}>
          Retry
        </Button>
        <Button variant="secondary" onClick={onReview}>
          Go to Review
        </Button>
        <Button onClick={onContinue}>
          {outcome.unlockedNextLessonId ? 'Next Lesson' : 'Course Map'}
        </Button>
      </div>
    </>
  )
}

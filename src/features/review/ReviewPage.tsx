import { useState } from 'react'
import { useLoaderData, useNavigate } from 'react-router'
import type { ReviewLoaderData } from './ReviewPage.loader'
import ReviewTypingSession from './ReviewTypingSession'
import JamoAccuracyGrid from './JamoAccuracyGrid'
import WeakJamoCard from './WeakJamoCard'
import type { SubmitReviewSessionOutcome } from '../../application/submit-review-session'
import { formatExerciseMeaning } from '../lesson/format-exercise-meaning'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Mascot } from '../../components/ui/Mascot'
import { PageHeading } from '../../components/ui/PageHeading'
import { AppHeader } from '../../components/ui/AppHeader'
import { PageSurface } from '../../components/ui/PageSurface'

export default function ReviewPage() {
  const { previews, settings, jamoOverview } =
    useLoaderData() as ReviewLoaderData
  const items = previews.map((preview) => preview.item)
  const [started, setStarted] = useState(false)
  const [outcome, setOutcome] = useState<SubmitReviewSessionOutcome | null>(
    null,
  )

  const navigate = useNavigate()
  const nav = <AppHeader backTo="/" backLabel="Home" />

  if (outcome) {
    return (
      <PageSurface contentClassName="max-w-5xl">
        {nav}
        <PageHeading
          eyebrow="NICE WORK"
          title="Review complete!"
          aside={<Mascot className="w-20 shrink-0 sm:w-28" />}
        >
          <p className="mt-2 text-muted">
            {outcome.correctCount} correct, {outcome.needsPracticeCount} need
            more practice
          </p>
        </PageHeading>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => navigate('/')}>Back to Course List</Button>
        </div>
      </PageSurface>
    )
  }

  if (started) {
    return (
      <PageSurface contentClassName="max-w-5xl">
        {nav}
        <PageHeading eyebrow="TYPING NOW" title="Review" />
        <ReviewTypingSession<SubmitReviewSessionOutcome>
          exercises={items}
          onComplete={setOutcome}
          keyboardSettings={settings}
        />
      </PageSurface>
    )
  }

  return (
    <PageSurface contentClassName="max-w-5xl">
      {nav}
      <PageHeading eyebrow="PRACTICE YOUR MISTAKES" title="Review" />

      {jamoOverview && (
        <>
          <WeakJamoCard overview={jamoOverview} />
          <JamoAccuracyGrid
            stats={jamoOverview.stats}
            practicable={jamoOverview.practicable}
          />
        </>
      )}

      {items.length === 0 ? (
        <EmptyState className="mt-6" title="Nothing to review right now.">
          <p>
            Mistyped words are added to your Review queue and become available
            when due.
          </p>
        </EmptyState>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-line-soft rounded-3xl bg-card px-5 shadow-card">
            {previews.map(({ item, exercise }) => {
              const meaning =
                exercise &&
                formatExerciseMeaning(exercise, settings.meaningLanguage)
              return (
                <li key={item.id} className="py-4 text-ink">
                  <div>{item.targetText}</div>
                  {settings.romanizationEnabled && exercise?.romanization && (
                    <div className="text-sm text-subtle">
                      {exercise.romanization}
                    </div>
                  )}
                  {(meaning && (
                    <div className="mt-1 text-sm text-ink-soft">{meaning}</div>
                  )) || (
                    <div className="mt-1 text-sm italic text-subtle">
                      No meaning yet
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          <Button
            type="button"
            onClick={() => setStarted(true)}
            className="mt-6"
          >
            Start Review
          </Button>
        </>
      )}
    </PageSurface>
  )
}

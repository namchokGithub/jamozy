import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import CourseMapPage from './CourseMapPage'
import type { CourseMap } from '../../application/get-course'
import type { Course } from '../../domain/models/course'
import type { Unit } from '../../domain/models/unit'
import type { Lesson } from '../../domain/models/lesson'

function makeCourse(): Course {
  return {
    id: 'c1',
    title: 'Hangul Basics',
    description: 'desc',
    order: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}

function makeUnit(id: string, order: number): Unit {
  return {
    id,
    courseId: 'c1',
    title: `Unit ${id}`,
    description: '',
    order,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}

function makeLesson(id: string, unitId: string): Lesson {
  return {
    id,
    unitId,
    title: `Lesson ${id}`,
    type: 'word',
    order: 1,
    exercises: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}

function renderPage(courseMap: CourseMap) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        Component: CourseMapPage,
        loader: async () => ({ courseMap }),
      },
    ],
    { initialEntries: ['/'] },
  )
  return render(<RouterProvider router={router} />)
}

describe('CourseMapPage', () => {
  it('offers Continue on the first lesson when there is no progress yet, and keeps the locked ones clickable', async () => {
    const courseMap: CourseMap = {
      course: makeCourse(),
      units: [
        { unit: makeUnit('u0', 0), lessons: [] },
        {
          unit: makeUnit('u1', 1),
          lessons: [
            { lesson: makeLesson('l1', 'u1'), progress: null },
            { lesson: makeLesson('l2', 'u1'), progress: null },
          ],
        },
      ],
    }
    renderPage(courseMap)

    // u1 opens on its own: it holds the first unfinished lesson.
    expect(
      await screen.findByRole('link', { name: /Lesson l1 ?Continue/ }),
    ).toHaveAttribute('href', '/lessons/l1')
    expect(
      screen.getByRole('link', { name: /Lesson l2 ?Locked/ }),
    ).toHaveAttribute('href', '/lessons/l2')
    expect(screen.getAllByText('Continue')).toHaveLength(1)
  })

  it('shows an empty-state message for a unit with no lessons, without crashing', async () => {
    const courseMap: CourseMap = {
      course: makeCourse(),
      units: [{ unit: makeUnit('u1', 1), lessons: [] }],
    }
    renderPage(courseMap)

    fireEvent.click(await screen.findByRole('button', { name: /Unit u1/i }))

    expect(
      screen.queryByRole('link', { name: /Lesson /i }),
    ).not.toBeInTheDocument()
    expect(await screen.findByText('No lessons yet.')).toBeInTheDocument()
  })

  it('opens only the unit holding the unlocked lesson', async () => {
    const progress = (lessonId: string, status: 'completed' | 'unlocked') => ({
      lessonId,
      status,
      bestAccuracy: 0,
      bestSpeedWpm: 0,
      attempts: 0,
      lastAttemptAt: null,
      completedAt: null,
    })
    const courseMap: CourseMap = {
      course: makeCourse(),
      units: [
        {
          unit: makeUnit('u1', 1),
          lessons: [
            {
              lesson: makeLesson('l1', 'u1'),
              progress: progress('l1', 'completed'),
            },
          ],
        },
        {
          unit: makeUnit('u2', 2),
          lessons: [
            {
              lesson: makeLesson('l2', 'u2'),
              progress: progress('l2', 'unlocked'),
            },
          ],
        },
      ],
    }
    renderPage(courseMap)

    expect(
      await screen.findByRole('button', { name: /Unit u2/i }),
    ).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /Unit u1/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    // Only the current lesson offers Continue, and both levels show progress.
    expect(screen.getAllByText('Continue')).toHaveLength(1)
    expect(
      screen.getByRole('link', { name: /Lesson l2 ?Continue/ }),
    ).toHaveAttribute('href', '/lessons/l2')
    expect(screen.getByText('1 of 2 lessons')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Unit u1/ })).toHaveTextContent(
      'Completed lessons: 1 / 1',
    )
  })

  it('shows an empty-state message for a course with no units, without crashing', async () => {
    const courseMap: CourseMap = { course: makeCourse(), units: [] }
    renderPage(courseMap)

    expect(await screen.findByText('No units yet.')).toBeInTheDocument()
  })
})

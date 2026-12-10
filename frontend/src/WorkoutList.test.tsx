import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Workout } from './api'
import { WorkoutList } from './WorkoutList'

const run: Workout = {
  id: '1',
  workout_date: '2026-11-24',
  activity_type: 'run',
  duration_min: 45,
  distance: 5.1,
  distance_unit: 'mi',
  avg_hr: 152,
}

const swim: Workout = {
  id: '2',
  workout_date: '2026-11-26',
  activity_type: 'swim',
  duration_min: 40,
  distance: 1800,
  distance_unit: 'yd',
  avg_hr: null,
}

describe('WorkoutList', () => {
  it('shows a message when there are no workouts', () => {
    render(<WorkoutList workouts={[]} />)

    expect(screen.getByText(/no workouts yet/i)).toBeInTheDocument()
  })

  it('shows each workout with its distance and unit', () => {
    render(<WorkoutList workouts={[run, swim]} />)

    expect(screen.getByText('5.1 mi')).toBeInTheDocument()
    expect(screen.getByText('1800 yd')).toBeInTheDocument()
  })

  it('shows a dash for a missing heart rate', () => {
    render(<WorkoutList workouts={[swim]} />)

    expect(screen.getByText('-')).toBeInTheDocument()
  })
})

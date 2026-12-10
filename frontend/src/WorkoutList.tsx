import type { Workout } from './api'

type Props = {
  workouts: Workout[]
}

function formatDistance(workout: Workout): string {
  if (workout.distance === null || workout.distance_unit === null) {
    return '-'
  }
  return `${workout.distance} ${workout.distance_unit}`
}

export function WorkoutList({ workouts }: Props) {
  if (workouts.length === 0) {
    return <p>No workouts yet. Upload a CSV to get started.</p>
  }

  return (
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Activity</th>
          <th>Duration (min)</th>
          <th>Distance</th>
          <th>Avg HR</th>
        </tr>
      </thead>
      <tbody>
        {workouts.map((workout) => (
          <tr key={workout.id}>
            <td>{workout.workout_date}</td>
            <td>{workout.activity_type}</td>
            <td>{workout.duration_min}</td>
            <td>{formatDistance(workout)}</td>
            <td>{workout.avg_hr ?? '-'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

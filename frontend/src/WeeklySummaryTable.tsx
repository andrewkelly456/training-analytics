import type { WeeklySummary } from './api'

type Props = {
  weeks: WeeklySummary[]
}

export function WeeklySummaryTable({ weeks }: Props) {
  if (weeks.length === 0) {
    return null
  }

  return (
    <section>
      <h2>Weekly summary</h2>
      <table>
        <thead>
          <tr>
            <th>Week of</th>
            <th>Sessions</th>
            <th>Minutes</th>
            <th>Miles</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.week_start}>
              <td>{week.week_start}</td>
              <td>{week.sessions}</td>
              <td>{week.total_minutes}</td>
              <td>{week.total_miles}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { WeeklySummary } from './api'

type Props = {
  weeks: WeeklySummary[]
}

const COLORS = ['#4f8ef7', '#f7a14f', '#4fc99a', '#c94fa8', '#9a9a9a']

export function WeeklyChart({ weeks }: Props) {
  if (weeks.length === 0) {
    return null
  }

  const activities = Array.from(
    new Set(weeks.flatMap((week) => Object.keys(week.minutes_by_activity))),
  )
  const data = weeks.map((week) => ({
    week_start: week.week_start,
    ...week.minutes_by_activity,
  }))

  return (
    <section>
      <h2>Training minutes per week</h2>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="week_start" />
          <YAxis />
          <Tooltip />
          <Legend />
          {activities.map((activity, index) => (
            <Bar
              key={activity}
              dataKey={activity}
              stackId="minutes"
              fill={COLORS[index % COLORS.length]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </section>
  )
}

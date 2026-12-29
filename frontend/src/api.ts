export type Workout = {
  id: string
  workout_date: string
  activity_type: string
  duration_min: number
  distance: number | null
  distance_unit: 'mi' | 'yd' | null
  avg_hr: number | null
}

export type RowError = {
  row: number
  message: string
}

export type UploadSummary = {
  imported: number
  failed: number
  errors: RowError[]
  source_key: string | null
}

export type WeeklySummary = {
  week_start: string
  total_minutes: number
  total_miles: number
  sessions: number
  minutes_by_activity: Record<string, number>
}

const API_URL = import.meta.env.VITE_API_URL as string

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, init)
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }
  return response.json() as Promise<T>
}

export function listWorkouts(): Promise<Workout[]> {
  return request<Workout[]>('/workouts')
}

export function getWeeklyStats(): Promise<WeeklySummary[]> {
  return request<WeeklySummary[]>('/stats/weekly')
}

export async function getSavedCsv(): Promise<string | null> {
  const response = await fetch(`${API_URL}/csv`)
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }
  return response.text()
}

export function uploadWorkouts(file: File): Promise<UploadSummary> {
  const body = new FormData()
  body.append('file', file)
  return request<UploadSummary>('/workouts/upload', { method: 'POST', body })
}

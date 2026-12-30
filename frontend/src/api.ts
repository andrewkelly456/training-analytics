const API_URL = import.meta.env.VITE_API_URL as string

export async function getSavedCsv(): Promise<string | null> {
  const response = await fetch(`${API_URL}/csv`)
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }
  return response.text()
}

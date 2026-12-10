import { useState, type FormEvent } from 'react'
import { uploadWorkouts, type UploadSummary } from './api'

type Props = {
  onUploaded: () => void
}

export function UploadForm({ onUploaded }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [summary, setSummary] = useState<UploadSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file) return

    setUploading(true)
    setError(null)
    setSummary(null)
    try {
      const result = await uploadWorkouts(file)
      setSummary(result)
      onUploaded()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Workout CSV
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
      </label>
      <button type="submit" disabled={!file || uploading}>
        {uploading ? 'Uploading...' : 'Upload'}
      </button>
      {error && <p role="alert">{error}</p>}
      {summary && (
        <div>
          <p>
            Imported {summary.imported} workouts, {summary.failed} failed.
          </p>
          {summary.errors.length > 0 && (
            <ul>
              {summary.errors.map((rowError) => (
                <li key={rowError.row}>
                  Row {rowError.row}: {rowError.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  )
}

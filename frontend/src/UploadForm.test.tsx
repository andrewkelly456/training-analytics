import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { uploadWorkouts } from './api'
import { UploadForm } from './UploadForm'

vi.mock('./api', () => ({
  uploadWorkouts: vi.fn(),
}))

const csvFile = new File(['date,activity_type\n'], 'workouts.csv', {
  type: 'text/csv',
})

describe('UploadForm', () => {
  beforeEach(() => {
    vi.mocked(uploadWorkouts).mockReset()
  })

  it('disables the upload button until a file is chosen', () => {
    render(<UploadForm onUploaded={() => {}} />)

    expect(screen.getByRole('button', { name: 'Upload' })).toBeDisabled()
  })

  it('shows the import summary and bad rows after a successful upload', async () => {
    vi.mocked(uploadWorkouts).mockResolvedValue({
      imported: 6,
      failed: 1,
      source_key: 'uploads/x.csv',
      errors: [
        { row: 7, message: 'duration_min: Input should be greater than 0' },
      ],
    })
    const onUploaded = vi.fn()
    const user = userEvent.setup()
    render(<UploadForm onUploaded={onUploaded} />)

    await user.upload(screen.getByLabelText(/workout csv/i), csvFile)
    await user.click(screen.getByRole('button', { name: 'Upload' }))

    expect(
      await screen.findByText('Imported 6 workouts, 1 failed.'),
    ).toBeInTheDocument()
    expect(screen.getByText(/Row 7: duration_min/)).toBeInTheDocument()
    expect(onUploaded).toHaveBeenCalledTimes(1)
  })

  it('shows an error and does not refresh when the upload fails', async () => {
    vi.mocked(uploadWorkouts).mockRejectedValue(
      new Error('Request failed with status 500'),
    )
    const onUploaded = vi.fn()
    const user = userEvent.setup()
    render(<UploadForm onUploaded={onUploaded} />)

    await user.upload(screen.getByLabelText(/workout csv/i), csvFile)
    await user.click(screen.getByRole('button', { name: 'Upload' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Request failed with status 500',
    )
    expect(onUploaded).not.toHaveBeenCalled()
  })
})

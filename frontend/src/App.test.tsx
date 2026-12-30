import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { getSavedCsv } from './api'

vi.mock('./api', () => ({
  getSavedCsv: vi.fn(),
}))

const HEADER = 'date,activity_type,duration_min,distance,distance_unit,avg_hr\n'
const ONE_RUN = HEADER + '2026-12-29,run,40,5,mi,\n'
const TWO_RUNS = ONE_RUN + '2026-12-29,run,60,20,mi,\n'

class FakeResizeObserver {
  observe() {}
  disconnect() {}
  unobserve() {}
}

async function settle(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

describe('App saved data', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-30T12:00:00'))
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    vi.mocked(getSavedCsv).mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('shows the saved data when the page opens', async () => {
    vi.mocked(getSavedCsv).mockResolvedValue(ONE_RUN)

    render(<App />)
    await settle()

    expect(screen.getAllByText('5 miles').length).toBeGreaterThan(0)
  })

  it('picks up new data on its own without a reload', async () => {
    vi.mocked(getSavedCsv).mockResolvedValue(ONE_RUN)
    render(<App />)
    await settle()
    expect(screen.queryByText('25 miles')).toBeNull()

    vi.mocked(getSavedCsv).mockResolvedValue(TWO_RUNS)
    await settle(15_000)

    expect(screen.getAllByText('25 miles').length).toBeGreaterThan(0)
  })

  it('keeps the page as it is when a refresh fails', async () => {
    vi.mocked(getSavedCsv).mockResolvedValue(ONE_RUN)
    render(<App />)
    await settle()

    vi.mocked(getSavedCsv).mockRejectedValue(new Error('offline'))
    await settle(15_000)

    expect(screen.getAllByText('5 miles').length).toBeGreaterThan(0)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('stops checking after the page is closed', async () => {
    vi.mocked(getSavedCsv).mockResolvedValue(ONE_RUN)
    const { unmount } = render(<App />)
    await settle()
    const callsBefore = vi.mocked(getSavedCsv).mock.calls.length

    unmount()
    await settle(60_000)

    expect(vi.mocked(getSavedCsv).mock.calls.length).toBe(callsBefore)
  })
})

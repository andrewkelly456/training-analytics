import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getWeeklyStats,
  listWorkouts,
  type WeeklySummary,
  type Workout,
} from './api'
import { WeeklyChart } from './WeeklyChart'
import { WeeklySummaryTable } from './WeeklySummaryTable'
import { WorkoutList } from './WorkoutList'
import logo from './assets/logo.png'
import athlete from './assets/athlete.svg'
import running from './assets/running.svg'
import cycling from './assets/cycling.svg'
import swimming from './assets/swimming.svg'
import question from './assets/question-mark.svg'
import './App.css'

function App() {
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [weeks, setWeeks] = useState<WeeklySummary[]>([])
  const [file, setFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const clearFile = () => {
    setFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const loadData = useCallback(() => {
    Promise.all([listWorkouts(), getWeeklyStats()])
      .then(([workoutList, weeklyStats]) => {
        setWorkouts(workoutList)
        setWeeks(weeklyStats)
      })
      .catch((err: Error) => console.error(err))
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  return (
    <main className="dashboard">
      <header className="box title-box">
        <div className="title-text">
          <h1>Ironman Training Analytics</h1>
          <div className="title-subrow">
          <svg
            className="title-pointer"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="pointer-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fca5a5" />
                <stop offset="40%" stopColor="#ef4444" />
                <stop offset="100%" stopColor="#991b1b" />
              </linearGradient>
            </defs>
            <polygon
              points="4,3 21,12 4,21"
              fill="url(#pointer-fill)"
              stroke="#374151"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <polygon points="6,5.5 15,10 6,10" fill="#ffffff" opacity="0.45" />
          </svg>
          <div className="title-subtext">Disclaimer: Unofficial personal project, not affiliated with Ironman</div>
          </div>
        </div>
        <img className="title-logo" src={logo} alt="Logo" />
      </header>
      <section className="box about-box">
        <div className="about-left">
          <div className="about-left-a">
            <div className="about-portrait"></div>
          </div>
          <div className="about-left-b">
            <div className="about-athlete-image-box">
              <img className="about-athlete" src={athlete} alt="Athlete" />
            </div>
            <div className="about-athlete-image-content">
              <div className="about-stats">
                <div className="about-stats-cell">
                  <img className="about-stats-icon" src={running} alt="Running" />
                </div>
                <div className="about-stats-cell"><span className="stat-name">Andrew Kelly</span></div>
                <div className="about-stats-cell">
                  <img className="about-stats-icon" src={cycling} alt="Cycling" />
                </div>
                <div className="about-stats-cell"><span className="stat-weight">6'0 180</span></div>
                <div className="about-stats-cell">
                  <img className="about-stats-icon" src={swimming} alt="Swimming" />
                </div>
                <div className="about-stats-cell"><span className="stat-swagger">Built by GRIT</span></div>
              </div>
            </div>
          </div>
        </div>
        <div className="about-right">
          <img className="question" src={question} alt="question mark" />
          <p className="about-text">
            <span className="drop-cap">T</span>
            <span className="about-body">he IRONMAN triathalon is a soul-drenching experience that tests the true mental fortification someone is willing
              to joust upon themselves. The race consists of a 2.4 mile swim, 112 mile bike ride, and a marathon to add the cherry on top. (140.6 miles total). Athletes are given 17 hours to complete the race. I will be doing my first one in Jacksonville, Florida May 16th, 2026.
            </span>
          </p>
        </div>
      </section>
      <section className="box upload-box">
        <div className="upload-row-1">
         <span className="upload-label">Upload your workout CSV</span>
          </div>
      
        <div className={file ? 'file-upload active' : 'file-upload'}>
          <div className="file-select">
            <div className="file-select-button">Choose File</div>
            <div className="file-select-name">
              {file ? file.name : 'No file chosen...'}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {file && (
              <button
                type="button"
                className="file-clear"
                aria-label="Remove selected file"
                onClick={clearFile}
              >
                ×
              </button>
            )}
          </div>
        </div>

        <button type="button" className="upload-row-3" disabled={!file}>
          Upload
        </button>
      </section>
      <section className="box bar-box">
        <WeeklyChart weeks={weeks} />
      </section>
      <section className="box stats-box">
        <WeeklySummaryTable weeks={weeks} />
        <WorkoutList workouts={workouts} /> 
      </section>
    </main>
  )
}

export default App

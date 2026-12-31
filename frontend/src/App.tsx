import { useRef, useState } from 'react'
import logo from './assets/logo.png'
import athlete from './assets/athlete.svg'
import running from './assets/running.svg'
import cycling from './assets/cycling.svg'
import swimming from './assets/swimming.svg'
import question from './assets/question-mark.svg'
import AnimatedBar from './AnimatedBar'
import { useElementHeight } from './useElementHeight'
import { useTrainingData } from './useTrainingData'
import {
  DOMAINS,
  HOURS_AXIS_MAX,
  MILES_AXIS_MAX,
  STAT_ROWS,
  formatTime,
  formatTotal,
} from './trainingDisplay'
import { summarizeWorkoutsCsv, weekRange } from './trainingTotals'
import './App.css'

function App() {
  const [hoursAxisRef, hoursAxisHeight] = useElementHeight<HTMLDivElement>()
  const [milesAxisRef, milesAxisHeight] = useElementHeight<HTMLDivElement>()
  const { totals, weeklyTotals, week, uploadCount, loadError, showResult } = useTrainingData()
  const [file, setFile] = useState<File | null>(null)
  const [uploadMessage, setUploadMessage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const message = uploadMessage ?? loadError

  const clearFile = () => {
    setFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleUpload = async () => {
    if (!file) return
    try {
      const currentWeek = weekRange(new Date())
      const result = summarizeWorkoutsCsv(await file.text(), currentWeek)
      if (result.imported === 0) {
        setUploadMessage('No valid workouts found in that file.')
        return
      }
      showResult(result, currentWeek)
      setUploadMessage(
        result.failed > 0
          ? `${result.failed} row${result.failed === 1 ? '' : 's'} skipped`
          : null,
      )
    } catch {
      setUploadMessage('Could not read that file.')
    }
  }

  return (
    <main className="dashboard">
      <header className="box title-box">
        <div className="title-text">
          <h1>
            <span className="title-line">Ironman</span>{' '}
            <span className="title-line">Training Analytics</span>
          </h1>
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
            <span className="about-body">he Ironman Triathlon is guaranteed to torment souls. Athletes brave enough to try will be awaited by a 140.6 mile race. 
              The race starts by hurling you into a 2.4 mile open water swim, followed by an excruciating 112 mile bike ride, with a full 26.2 mile marathon as the cherry on top.
               For those who choose to enthrall themselves into an Ironman, some things are certain: pain will be the norm, limits will be broken, and dreams will be achieved. I will be completing my first Ironman in Jacksonville, Florida on May 16th, 2027.
               I developed this analytic dashboard to monitor my training. 
            </span>
          </p>
        </div>
      </section>
      <section className="box how-it-works-box">
        <div className="text">
          <p className="how-explanation">
            <span className="how-label">How it works:</span> After finishing a workout, I send a text to my AI agent, which then calculates the stats and updates this dashboard. The whole process is autonomous. The totals you see here are current through today, and they will keep growing all the way to race day.
          </p>
        </div>
      </section>
      <section className="box upload-box">
        <div className="upload-row-1">
         <span className="upload-label">Upload your workout CSV</span>
         {message && (
           <span className="upload-message" role="alert">{message}</span>
         )}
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

        <button type="button" className="upload-row-3" disabled={!file} onClick={handleUpload}>
          Upload
        </button>
      </section>
      <section className="box bar-box">
        <div className="bar-row-1">
          <div className="hours-chart">
              <div className="hours-title">Total Training Hours</div>
              <div className="hours-plot">
                <div className="hours-y-axis" ref={hoursAxisRef}>
                  <div className="hours-y-section">
                    <div className="hours-y-label">100</div>
                  </div>
                  <div className="hours-y-section">
                    <div className="hours-y-label">75</div>
                  </div>
                  <div className="hours-y-section">
                    <div className="hours-y-label">50</div>
                  </div>
                  <div className="hours-y-section">
                    <div className="hours-y-label">25</div>
                  </div>
                </div>
                <div className="hours-columns">
                  {DOMAINS.map((domain) => (
                    <div className="hours-column" key={domain}>
                      {totals && hoursAxisHeight > 0 && (
                        <AnimatedBar
                          key={uploadCount}
                          value={totals.hours[domain]}
                          maxValue={HOURS_AXIS_MAX}
                          chartHeight={hoursAxisHeight}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="hours-x-axis">
                <div className="hours-zero">0</div>
                <div className="hours-x-label">Total</div>
                <div className="hours-x-label">Swim</div>
                <div className="hours-x-label">Bike</div>
                <div className="hours-x-label">Run</div>
              </div>
          </div>
        </div>
        <div className="bar-row-2">
          <div className="hours-chart">
              <div className="hours-title">Total Training Miles</div>
              <div className="hours-plot">
                <div className="hours-y-axis" ref={milesAxisRef}>
                  <div className="hours-y-section">
                    <div className="hours-y-label">200</div>
                  </div>
                  <div className="hours-y-section">
                    <div className="hours-y-label">150</div>
                  </div>
                  <div className="hours-y-section">
                    <div className="hours-y-label">100</div>
                  </div>
                  <div className="hours-y-section">
                    <div className="hours-y-label">50</div>
                  </div>
                </div>
                <div className="hours-columns">
                  {DOMAINS.map((domain) => (
                    <div className="hours-column" key={domain}>
                      {totals && milesAxisHeight > 0 && (
                        <AnimatedBar
                          key={uploadCount}
                          value={totals.miles[domain]}
                          maxValue={MILES_AXIS_MAX}
                          unit="miles"
                          chartHeight={milesAxisHeight}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="hours-x-axis">
                <div className="hours-zero">0</div>
                <div className="hours-x-label">Total</div>
                <div className="hours-x-label">Swim</div>
                <div className="hours-x-label">Bike</div>
                <div className="hours-x-label">Run</div>
              </div>
          </div>
        </div>
      </section>
      <section className="box stats-box">
        <div className="stats-row-1">
          <div className="stats-row-1-a">Current Stats</div>
          <div className="stats-row-1-b">
            {STAT_ROWS.map(({ label, domain }) => (
              <div className="stats-current-row" key={domain}>
                <div className="stats-current-label">{label}</div>
                <div className="stats-current-value">
                  <div className="stats-current-half">{formatTotal(totals?.miles[domain], 'miles')}</div>
                  <div className="stats-current-half">{formatTime(totals?.hours[domain])}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="stats-row-2">
          <div className="stats-row-2-a">Weekly Stats</div>
          <div className="stats-row-2-b">
            <div className="stats-weekly-top">{week.label}</div>
            <div className="stats-weekly-bottom">
              {STAT_ROWS.map(({ label, domain }) => (
                <div className="stats-weekly-row" key={domain}>
                  <div className="stats-weekly-label">{label}</div>
                  <div className="stats-weekly-value">
                    <div className="stats-weekly-half">{formatTotal(weeklyTotals?.miles[domain], 'miles')}</div>
                    <div className="stats-weekly-half">{formatTime(weeklyTotals?.hours[domain])}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

export default App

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
import './App800to1030.css'

function App800to1030() {
  const [hoursAxisRef, hoursAxisHeight] = useElementHeight<HTMLDivElement>()
  const [milesAxisRef, milesAxisHeight] = useElementHeight<HTMLDivElement>()
  const { totals, weeklyTotals, week, uploadCount, showResult } = useTrainingData()
  const [file, setFile] = useState<File | null>(null)
  const [uploadMessage, setUploadMessage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const message = uploadMessage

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
    <div className="d8-frame">
      <main className="d8-dashboard">
        <header className="d8-box d8-title-box">
          <div className="d8-title-text">
            <h1>
              <span className="d8-title-line">Ironman</span>{' '}
              <span className="d8-title-line">Training Analytics</span>
            </h1>
            <div className="d8-title-subrow">
            <svg
              className="d8-title-pointer"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="d8-pointer-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fca5a5" />
                  <stop offset="40%" stopColor="#ef4444" />
                  <stop offset="100%" stopColor="#991b1b" />
                </linearGradient>
              </defs>
              <polygon
                points="4,3 21,12 4,21"
                fill="url(#d8-pointer-fill)"
                stroke="#374151"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <polygon points="6,5.5 15,10 6,10" fill="#ffffff" opacity="0.45" />
            </svg>
            <div className="d8-title-subtext">Disclaimer: Unofficial personal project, not affiliated with Ironman</div>
            </div>
          </div>
          <img className="d8-title-logo" src={logo} alt="Logo" />
        </header>
        <section className="d8-box d8-about-box">
          <div className="d8-about-left">
            <div className="d8-about-left-a">
              <div className="d8-about-portrait"></div>
            </div>
            <div className="d8-about-left-b">
              <div className="d8-about-athlete-image-box">
                <img className="d8-about-athlete" src={athlete} alt="Athlete" />
              </div>
              <div className="d8-about-athlete-image-content">
                <div className="d8-about-stats">
                  <div className="d8-about-stats-cell">
                    <img className="d8-about-stats-icon" src={running} alt="Running" />
                  </div>
                  <div className="d8-about-stats-cell"><span className="d8-stat-name">Andrew Kelly</span></div>
                  <div className="d8-about-stats-cell">
                    <img className="d8-about-stats-icon" src={cycling} alt="Cycling" />
                  </div>
                  <div className="d8-about-stats-cell"><span className="d8-stat-weight">6'0 180</span></div>
                  <div className="d8-about-stats-cell">
                    <img className="d8-about-stats-icon" src={swimming} alt="Swimming" />
                  </div>
                  <div className="d8-about-stats-cell"><span className="d8-stat-swagger">Built by GRIT</span></div>
                </div>
              </div>
            </div>
          </div>
          <div className="d8-about-right">
            <img className="d8-question" src={question} alt="question mark" />
            <p className="d8-about-text">
              <span className="d8-drop-cap">T</span>
              <span className="d8-about-body">he Ironman Triathlon is guaranteed to torment souls. Athletes brave enough to try will be awaited by a 140.6 mile race. 
                The race starts by hurling you into a 2.4 mile open water swim, followed by an excruciating 112 mile bike ride, with a full 26.2 mile marathon as the cherry on top.
                 For those who choose to enthrall themselves into an Ironman, some things are certain: pain will be the norm, limits will be broken, and dreams will be achieved. I will be completing my first Ironman in Jacksonville, Florida on May 16th, 2027.
                 I developed this analytic dashboard to monitor my training. 
              </span>
            </p>
          </div>
        </section>
        <section className="d8-box d8-how-it-works-box">
          <div className="d8-text">
            <p className="d8-how-explanation">
              <span className="d8-how-label">How it works:</span> After finishing a workout, I send a text to my AI agent, which then calculates the stats and updates this dashboard. The whole process is autonomous. The totals you see here are current through today, and they will keep growing all the way to race day.
            </p>
          </div>
        </section>
        <section className="d8-box d8-upload-box">
          <div className="d8-upload-row-1">
           <span className="d8-upload-label">Upload your workout CSV</span>
           {message && (
             <span className="d8-upload-message" role="alert">{message}</span>
           )}
            </div>
      
          <div className={file ? 'd8-file-upload d8-active' : 'd8-file-upload'}>
            <div className="d8-file-select">
              <div className="d8-file-select-button">Choose File</div>
              <div className="d8-file-select-name">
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
                  className="d8-file-clear"
                  aria-label="Remove selected file"
                  onClick={clearFile}
                >
                  ×
                </button>
              )}
            </div>
          </div>

          <button type="button" className="d8-upload-row-3" disabled={!file} onClick={handleUpload}>
            Upload
          </button>
        </section>
        <section className="d8-box d8-bar-box">
          <div className="d8-bar-row-1">
            <div className="d8-hours-chart">
                <div className="d8-hours-title">Total Training Hours</div>
                <div className="d8-hours-plot">
                  <div className="d8-hours-y-axis" ref={hoursAxisRef}>
                    <div className="d8-hours-y-section">
                      <div className="d8-hours-y-label">100</div>
                    </div>
                    <div className="d8-hours-y-section">
                      <div className="d8-hours-y-label">75</div>
                    </div>
                    <div className="d8-hours-y-section">
                      <div className="d8-hours-y-label">50</div>
                    </div>
                    <div className="d8-hours-y-section">
                      <div className="d8-hours-y-label">25</div>
                    </div>
                  </div>
                  <div className="d8-hours-columns">
                    {DOMAINS.map((domain) => (
                      <div className="d8-hours-column" key={domain}>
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
                <div className="d8-hours-x-axis">
                  <div className="d8-hours-zero">0</div>
                  <div className="d8-hours-x-label">Total</div>
                  <div className="d8-hours-x-label">Swim</div>
                  <div className="d8-hours-x-label">Bike</div>
                  <div className="d8-hours-x-label">Run</div>
                </div>
            </div>
          </div>
          <div className="d8-bar-row-2">
            <div className="d8-hours-chart">
                <div className="d8-hours-title">Total Training Miles</div>
                <div className="d8-hours-plot">
                  <div className="d8-hours-y-axis" ref={milesAxisRef}>
                    <div className="d8-hours-y-section">
                      <div className="d8-hours-y-label">200</div>
                    </div>
                    <div className="d8-hours-y-section">
                      <div className="d8-hours-y-label">150</div>
                    </div>
                    <div className="d8-hours-y-section">
                      <div className="d8-hours-y-label">100</div>
                    </div>
                    <div className="d8-hours-y-section">
                      <div className="d8-hours-y-label">50</div>
                    </div>
                  </div>
                  <div className="d8-hours-columns">
                    {DOMAINS.map((domain) => (
                      <div className="d8-hours-column" key={domain}>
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
                <div className="d8-hours-x-axis">
                  <div className="d8-hours-zero">0</div>
                  <div className="d8-hours-x-label">Total</div>
                  <div className="d8-hours-x-label">Swim</div>
                  <div className="d8-hours-x-label">Bike</div>
                  <div className="d8-hours-x-label">Run</div>
                </div>
            </div>
          </div>
        </section>
        <section className="d8-box d8-stats-box">
          <div className="d8-stats-row-1">
            <div className="d8-stats-row-1-a">Current Stats</div>
            <div className="d8-stats-row-1-b">
              {STAT_ROWS.map(({ label, domain }) => (
                <div className="d8-stats-current-row" key={domain}>
                  <div className="d8-stats-current-label">{label}</div>
                  <div className="d8-stats-current-value">
                    <div className="d8-stats-current-half">{formatTotal(totals?.miles[domain], 'miles')}</div>
                    <div className="d8-stats-current-half">{formatTime(totals?.hours[domain])}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="d8-stats-row-2">
            <div className="d8-stats-row-2-a">Weekly Stats</div>
            <div className="d8-stats-row-2-b">
              <div className="d8-stats-weekly-top">{week.label}</div>
              <div className="d8-stats-weekly-bottom">
                {STAT_ROWS.map(({ label, domain }) => (
                  <div className="d8-stats-weekly-row" key={domain}>
                    <div className="d8-stats-weekly-label">{label}</div>
                    <div className="d8-stats-weekly-value">
                      <div className="d8-stats-weekly-half">{formatTotal(weeklyTotals?.miles[domain], 'miles')}</div>
                      <div className="d8-stats-weekly-half">{formatTime(weeklyTotals?.hours[domain])}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App800to1030

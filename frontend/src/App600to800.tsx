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
import type { Domain, TrainingTotals } from './trainingTotals'
import './App600to800.css'

// One bar chart: a title, the numbers down the left side, four bars, and their names below.
function BarChart({
  title,
  ticks,
  values,
  maxValue,
  unit,
  animationKey,
}: {
  title: string
  ticks: number[]
  values: Record<Domain, number> | undefined
  maxValue: number
  unit?: string
  animationKey: number
}) {
  const [axisRef, axisHeight] = useElementHeight<HTMLDivElement>()
  return (
    <div className="p600-chart">
      <div className="p600-chart-title">{title}</div>
      <div className="p600-chart-plot">
        <div className="p600-chart-y" ref={axisRef}>
          {ticks.map((tick) => (
            <div className="p600-chart-tick" key={tick}>
              <span className="p600-chart-tick-label">{tick}</span>
            </div>
          ))}
        </div>
        <div className="p600-chart-columns">
          {DOMAINS.map((domain) => (
            <div className="p600-chart-column" key={domain}>
              {values && axisHeight > 0 && (
                <AnimatedBar
                  key={animationKey}
                  value={values[domain]}
                  maxValue={maxValue}
                  unit={unit}
                  chartHeight={axisHeight}
                />
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="p600-chart-x">
        <span className="p600-chart-zero">0</span>
        <span>Total</span>
        <span>Swim</span>
        <span>Bike</span>
        <span>Run</span>
      </div>
    </div>
  )
}

// A table of Swim / Bike / Run / Total rows with miles and time.
function StatsTable({
  title,
  subtitle,
  data,
}: {
  title: string
  subtitle?: string
  data: TrainingTotals | null
}) {
  return (
    <div className="p600-stats-section">
      <div className="p600-stats-header">{title}</div>
      {subtitle && <div className="p600-stats-subtitle">{subtitle}</div>}
      <div className="p600-stats-table">
        {STAT_ROWS.map(({ label, domain }) => (
          <div className="p600-stats-row" key={domain}>
            <div className="p600-stats-cell">{label}</div>
            <div className="p600-stats-cell">{formatTotal(data?.miles[domain], 'miles')}</div>
            <div className="p600-stats-cell">{formatTime(data?.hours[domain])}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// The page for windows 601px to 800px wide. It starts blank and gets built one piece at a time.
function App600to800() {
  const { totals, weeklyTotals, week, uploadCount } = useTrainingData()
  return (
    <div className="p600-frame">
      <main className="p600-page">
        <header className="p600-title-box">
          <h1 className="p600-title">Ironman Training Analytics</h1>
          <img className="p600-logo" src={logo} alt="Ironman logo" />
        </header>
        <div className="p600-disclaimer">
          <svg className="p600-pointer" viewBox="0 0 24 24" aria-hidden="true">
            <defs>
              <linearGradient id="p600-pointer-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fca5a5" />
                <stop offset="40%" stopColor="#ef4444" />
                <stop offset="100%" stopColor="#991b1b" />
              </linearGradient>
            </defs>
            <polygon
              points="4,3 21,12 4,21"
              fill="url(#p600-pointer-fill)"
              stroke="#374151"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <polygon points="6,5.5 15,10 6,10" fill="#ffffff" opacity="0.45" />
          </svg>
          <span className="p600-disclaimer-text">
            Disclaimer: Unofficial personal project, not affiliated with Ironman
          </span>
        </div>
        <div className="p600-row">
          <section className="p600-athlete-box">
            <img className="p600-athlete-title" src={athlete} alt="Athlete" />
            <div className="p600-athlete-body">
              <div className="p600-portrait" role="img" aria-label="Portrait of Andrew Kelly"></div>
              <div className="p600-stats">
                <div className="p600-stat-row">
                  <img className="p600-stat-icon" src={running} alt="Running" />
                  <span className="p600-stat-text">Andrew Kelly</span>
                </div>
                <div className="p600-stat-row">
                  <img className="p600-stat-icon" src={cycling} alt="Cycling" />
                  <span className="p600-stat-text">6'0 180</span>
                </div>
                <div className="p600-stat-row">
                  <img className="p600-stat-icon" src={swimming} alt="Swimming" />
                  <span className="p600-stat-text">Built by GRIT</span>
                </div>
              </div>
            </div>
          </section>
        </div>
        <section className="p600-question-box">
          <img className="p600-question-mark" src={question} alt="question mark" />
          <p className="p600-question-text">
            <span className="p600-drop-cap">T</span>
            he Ironman Triathlon is guaranteed to torment souls. Athletes brave enough to try will
            be awaited by a 140.6 mile race. The race starts by hurling you into a 2.4 mile open
            water swim, followed by an excruciating 112 mile bike ride, with a full 26.2 mile
            marathon as the cherry on top. For those who choose to enthrall themselves into an
            Ironman, some things are certain: pain will be the norm, limits will be broken, and
            dreams will be achieved. I will be completing my first Ironman in Jacksonville, Florida
            on May 16th, 2027. I developed this analytic dashboard to monitor my training.
          </p>
        </section>
        <section className="p600-how-box">
          <p className="p600-how-text">
            <span className="p600-how-label">How it works:</span> After finishing a workout, I send a
            text to my AI agent, which then calculates the stats and updates this dashboard. The
            whole process is autonomous. The totals you see here are current through today, and they
            will keep growing all the way to race day.
          </p>
        </section>
        <section className="p600-stats-box">
          <StatsTable title="Current Stats" data={totals} />
          <StatsTable title="Weekly Stats" subtitle={week.label} data={weeklyTotals} />
        </section>
        <section className="p600-chart-box">
          <BarChart
            title="Total Training Hours"
            ticks={[100, 75, 50, 25]}
            values={totals?.hours}
            maxValue={HOURS_AXIS_MAX}
            animationKey={uploadCount}
          />
          <BarChart
            title="Total Training Miles"
            ticks={[200, 150, 100, 50]}
            values={totals?.miles}
            maxValue={MILES_AXIS_MAX}
            unit="miles"
            animationKey={uploadCount}
          />
        </section>
      </main>
    </div>
  )
}

export default App600to800

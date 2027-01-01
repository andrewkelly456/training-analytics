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
import './MobileApp.css'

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
    <div className="m-chart">
      <div className="m-chart-title">{title}</div>
      <div className="m-chart-plot">
        <div className="m-chart-y" ref={axisRef}>
          {ticks.map((tick) => (
            <div className="m-chart-tick" key={tick}>
              <span className="m-chart-tick-label">{tick}</span>
            </div>
          ))}
        </div>
        <div className="m-chart-columns">
          {DOMAINS.map((domain) => (
            <div className="m-chart-column" key={domain}>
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
      <div className="m-chart-x">
        <span className="m-chart-zero">0</span>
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
    <div className="m-stats-section">
      <div className="m-stats-header">{title}</div>
      {subtitle && <div className="m-stats-subtitle">{subtitle}</div>}
      <div className="m-stats-table">
        {STAT_ROWS.map(({ label, domain }) => (
          <div className="m-stats-row" key={domain}>
            <div className="m-stats-cell m-stats-label">{label}</div>
            <div className="m-stats-cell">{formatTotal(data?.miles[domain], 'miles')}</div>
            <div className="m-stats-cell">{formatTime(data?.hours[domain])}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function MobileApp() {
  const { totals, weeklyTotals, week, uploadCount } = useTrainingData()
  return (
    <div className="m-frame">
      <main className="m-page">
        <header className="m-title-box">
          <h1 className="m-title">
            <span>Ironman</span>
            <span>Training Analytics</span>
          </h1>
          <img className="m-logo" src={logo} alt="Ironman logo" />
        </header>
        <div className="m-disclaimer">
          <svg className="m-pointer" viewBox="0 0 24 24" aria-hidden="true">
            <defs>
              <linearGradient id="m-pointer-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fca5a5" />
                <stop offset="40%" stopColor="#ef4444" />
                <stop offset="100%" stopColor="#991b1b" />
              </linearGradient>
            </defs>
            <polygon
              points="4,3 21,12 4,21"
              fill="url(#m-pointer-fill)"
              stroke="#374151"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <polygon points="6,5.5 15,10 6,10" fill="#ffffff" opacity="0.45" />
          </svg>
          <span className="m-disclaimer-text">
            Disclaimer: Unofficial personal project, not
            <br />
            affiliated with Ironman
          </span>
        </div>
        <section className="m-athlete-box">
          <img className="m-athlete-title" src={athlete} alt="Athlete" />
          <div className="m-athlete-body">
            <div className="m-portrait" role="img" aria-label="Portrait of Andrew Kelly"></div>
            <div className="m-stats">
              <div className="m-stat-row">
                <img className="m-stat-icon" src={running} alt="Running" />
                <span className="m-stat-text">Andrew Kelly</span>
              </div>
              <div className="m-stat-row">
                <img className="m-stat-icon" src={cycling} alt="Cycling" />
                <span className="m-stat-text">6'0 180</span>
              </div>
              <div className="m-stat-row">
                <img className="m-stat-icon" src={swimming} alt="Swimming" />
                <span className="m-stat-text">Built by GRIT</span>
              </div>
            </div>
          </div>
        </section>
        <section className="m-question-box">
          <img className="m-question-mark" src={question} alt="question mark" />
          <p className="m-question-text">
            <span className="m-drop-cap">T</span>
            he Ironman Triathlon is guaranteed to torment souls. Athletes brave enough to try will
            be awaited by a 140.6 mile race. The race starts by hurling you into a 2.4 mile open
            water swim, followed by an excruciating 112 mile bike ride, with a full 26.2 mile
            marathon as the cherry on top. For those who choose to enthrall themselves into an
            Ironman, some things are certain: pain will be the norm, limits will be broken, and
            dreams will be achieved. I will be completing my first Ironman in Jacksonville, Florida
            on May 16th, 2027. I developed this analytic dashboard to monitor my training.
          </p>
        </section>
        <section className="m-how-box">
          <p className="m-how-text">
            <span className="m-how-label">How it works:</span> After finishing a workout, I send a text to my AI agent, which then calculates the stats and updates this dashboard. The whole process is autonomous. The totals you see here are current through today, and they will keep growing all the way to race day.
          </p>
        </section>
        <section className="m-chart-box">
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
        <section className="m-stats-box">
          <StatsTable title="Current Stats" data={totals} />
          <StatsTable title="Weekly Stats" subtitle={week.label} data={weeklyTotals} />
        </section>
      </main>
    </div>
  )
}

export default MobileApp

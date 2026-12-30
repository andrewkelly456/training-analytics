import { useEffect, useId, useMemo, useState } from "react"

const scale = 70 / 331
const rise = 3000
const draw = 1500
const duration = rise + draw
const clamp = (n: number) => Math.max(0, Math.min(n, 1))
const ease = (t: number) => t * t * (3 - 2 * t)
function outline(h: number) {
    const r = Math.min(100, h)
    return `M50 0 V${r-h} Q50 ${-h} 150 ${-h} Q250 ${-h} 250 ${r-h} V0 Z`
}

type Curve = [number, number, number, number, number, number, number]

function makeStripes(h: number) {
    if (h < 15) return []
    const curves: Curve[] = [
        [150, 0, 200, -123, 330, -150, 26],
        [50, 0, 119, -147, 280, -170, 25],
    ]
    for (let rise = 0; rise < h + 60; rise += 95) {
        curves.push([32.5, 58.75-rise, 56.25, -207.5-rise, 280, -280-rise, 22])
    }

    return curves.flatMap(([x0,y0,cx,cy,x1,y1,weight]) => {
        function point(t: number) {
            const u = 1 - t
            return [u*u*x0 + 2*u*t*cx + t*t*x1, u*u*y0 + 2*u*t*cy + t*t*y1]
        }
        let first = 1, last = 0
        for (let step = 0; step <= 160; step++) {
            const t = step / 160
            const [x,y] = point(t)
            if (x < 50 || x > 250 || y > 0) continue
            const roof = -h + Math.min(100,h) * (1 - Math.sqrt(1 - Math.abs(x-150)/100)) ** 2
            if (y < roof) continue
            first = Math.min(first, t)
            last = t
        }
        if (last <= first) return []
        const a = Math.max(0, first - 0.045)
        const b = Math.min(1, last + 0.045)
        const [sx,sy] = point(a)
        const [ex,ey] = point(b)
        const qx = sx + (b-a)*((1-a)*(cx-x0) + a*(x1-cx))
        const qy = sy + (b-a)*((1-a)*(cy-y0) + a*(y1-cy))
        return [{ d: `M${sx} ${sy} Q${qx} ${qy} ${ex} ${ey}`, weight }]
    })
}

const colors = {
    edge: [[0,"#FF7C77"],[20,"#FF313C"],[51,"#EA010F"],[83,"#C0020B"],[100,"#830109"]],
    depth: [[0,"#AA020B"],[32,"#710007"],[92,"#540006"],[97,"#420003"],[100,"#310304"]],
    red: [[0,"#FF3542"],[25,"#F50715"],[49,"#EA010F"],[75,"#D50410"],[100,"#BC010B"]],
    lip: [[0,"#FF8178"],[42,"#FF4348"],[100,"#FF1522"]],
} as const

export default function AnimatedBar({ value = 25, chartHeight = 200, maxValue = 100, unit = "hours" }: { value?: number, chartHeight?: number, maxValue?: number, unit?: string }) {
    const id = "bar" + useId().replace(/[^a-zA-Z0-9_-]/g, "")
    const url = (name: string) => `url(#${id}-${name})`
    const hours = Number.isFinite(value) ? Math.max(0, value) : 0
    const fraction = maxValue > 0 ? clamp(hours / maxValue) : 0
    const plotHeight = Number.isFinite(chartHeight) ? Math.max(0, chartHeight) : 0
    const target = plotHeight * fraction / scale
    const [progressState, setProgressState] = useState({ fraction, elapsed: 0 })
    const elapsed = progressState.fraction === fraction ? progressState.elapsed : 0

    useEffect(() => {
        if (!fraction) return
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
        let frame = 0
        let start: number | undefined
        function update(now: number) {
            start ??= now
            const time = Math.min(now - start, duration)
            setProgressState({ fraction, elapsed: time })
            if (time < duration) frame = requestAnimationFrame(update)
        }
        function finishIfReduced() {
            if (motion.matches) {
                cancelAnimationFrame(frame)
                setProgressState({ fraction, elapsed: duration })
            }
        }
        if (motion.matches) finishIfReduced()
        else frame = requestAnimationFrame(update)
        motion.addEventListener("change", finishIfReduced)
        return () => {
            cancelAnimationFrame(frame)
            motion.removeEventListener("change", finishIfReduced)
        }
    }, [fraction])

    const current = target * ease(clamp(elapsed / rise))
    const progress = clamp((elapsed - rise) / draw)
    const depth = Math.min(8, current * 0.1)
    const h = current - depth
    const stripes = useMemo(() => makeStripes(target - Math.min(8,target*0.1)), [target])
    const shape = "#" + id + "-shape"
    const bands = "#" + id + "-bands"
    const rim = Math.min(1, h / 32)

    if (!plotHeight) return null

    return (
        <svg role="img" aria-label={`${hours} training ${unit}`} width={230 * scale} height={plotHeight}
            viewBox={`39 ${-plotHeight/scale} 230 ${plotHeight/scale}`}
            style={{ display:"block", overflow:"hidden", flexShrink:0 }}>
            {h > 0 && <g transform={`translate(0 ${-depth})`}>
                <defs>
                    <path id={id+"-shape"} d={outline(h)} />
                    <clipPath id={id+"-inside"}><use href={shape} /></clipPath>
                    {Object.entries(colors).map(([name, stops]) => (
                        <linearGradient key={name} id={id+"-"+name} gradientUnits="userSpaceOnUse"
                            x1={name === "depth" ? 0 : 50} y1={-h}
                            x2={name === "depth" ? 0 : 250} y2={name === "depth" ? depth : 0}>
                            {stops.map(([at, color]) => <stop key={at} offset={at+"%"} stopColor={color}/>)}
                        </linearGradient>
                    ))}
                    <filter id={id+"-shadow"} filterUnits="userSpaceOnUse"
                        x="30" y={-h-18} width="240" height={h+40} colorInterpolationFilters="sRGB">
                        <feGaussianBlur stdDeviation="3.1"/>
                    </filter>
                    <g id={id+"-bands"} fill="none">
                        {stripes.map(({d,weight}, index) => {
                            const amount = ease(clamp(progress * stripes.length - index))
                            if (!amount) return null
                            return <path key={d} d={d} strokeWidth={weight}
                                pathLength={1} strokeDasharray="1 1" strokeDashoffset={1-amount}
                                strokeLinecap={amount === 1 ? "round" : "butt"} />
                        })}
                    </g>
                </defs>

                <use href={shape} x={7*rim} y={depth} fill="#310304" opacity={0.24*rim} filter={url("shadow")}/>
                <use href={shape} x={5*rim} y={depth} fill={url("depth")}/>
                <path d={`M50 0 L${50+5*rim} ${depth} H${250+5*rim} L250 0Z`} fill={url("depth")}/>
                <use href={shape} x={2*rim} y={depth*0.4} fill={url("depth")}/>
                <use href={shape} fill="white"/>
                <g clipPath={url("inside")}>
                    {progress > 0 && <>
                        <use href={bands} x="2" y="5" stroke="#4C0105" opacity=".24" filter={url("shadow")}/>
                        <use href={bands} x="1.8" y="3.4" stroke="#620006"/>
                        <use href={bands} x=".9" y="1.8" stroke="#9D0009"/>
                        <use href={bands} x="-.8" y="-1.3" stroke={url("lip")}/>
                        <use href={bands} stroke={url("red")}/>
                    </>}
                    <g fill="none">
                        <use href={shape} stroke="#620007" strokeWidth={17*rim} opacity=".8"/>
                        <use href={shape} stroke={url("edge")} strokeWidth={13*rim}/>
                        <use href={shape} stroke={url("red")} strokeWidth={9*rim}/>
                        <use href={shape} stroke={url("lip")} strokeWidth={3*rim}/>
                    </g>
                </g>
            </g>}
        </svg>
    )
}

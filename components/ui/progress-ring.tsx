import * as React from "react"
import { cn } from "@/lib/utils"

// Circular sibling of Progress (Bklit / Kokonut style): muted track, primary
// arc from 12 o'clock, the value in the middle. Pure SVG, so it renders on the
// server.
function ProgressRing({
  value,
  size = 88,
  strokeWidth = 8,
  className,
  indicatorClassName,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  value: number
  size?: number
  strokeWidth?: number
  indicatorClassName?: string
  /** What sits in the middle; defaults to the percentage. */
  children?: React.ReactNode
}) {
  const clamped = Math.min(100, Math.max(0, value))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius

  return (
    <div
      data-slot="progress-ring"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
      {...props}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-muted"
        />
        {clamped > 0 ? (
          <circle
            data-slot="progress-ring-indicator"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - clamped / 100)}
            className={cn("stroke-primary transition-[stroke-dashoffset] duration-700 ease-out", indicatorClassName)}
          />
        ) : null}
      </svg>
      <span className="absolute text-lg font-semibold tracking-tight tabular-nums">
        {children ?? `${Math.round(clamped)}%`}
      </span>
    </div>
  )
}

export { ProgressRing }

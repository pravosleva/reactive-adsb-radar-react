import { memo } from 'react'

interface TopRadarHudProps {
  isHudCollapsed: boolean
  backoffMs: number
  modeLabel: string
  planesCount: number
  pollTick: number
  isPaused: boolean
  onTogglePause: () => void
  onToggleHud: () => void
}

export const TopRadarHud = memo(function TopRadarHud({
  isHudCollapsed,
  backoffMs,
  modeLabel,
  planesCount,
  pollTick,
  isPaused,
  onTogglePause,
  onToggleHud,
}: TopRadarHudProps) {
  return (
    <div className={`hud-top ${isHudCollapsed ? 'collapsed' : ''}`}>
      <div className="hud-header">
        <span>
          🛰️ <strong>ADS-B RADAR (REACT 19)</strong>
        </span>
        {isHudCollapsed && (
          <span
            className={backoffMs > 0 ? 'badge-warn' : 'badge-live'}
            style={{ fontSize: '11px' }}
          >
            ({planesCount})
          </span>
        )}
      </div>

      {!isHudCollapsed && (
        <div className="hud-metrics">
          <span className="hud-item">
            STATUS:{' '}
            <span className={backoffMs > 0 ? 'badge-warn' : 'badge-live'}>{modeLabel}</span>
          </span>
          <span className="hud-item">
            AIRCRAFT: <strong>{planesCount}</strong>
          </span>
          <span className="hud-item">TICK: #{pollTick}</span>
        </div>
      )}

      <div className="hud-controls">
        {!isHudCollapsed && (
          <button
            type="button"
            className={isPaused ? 'paused' : ''}
            onClick={onTogglePause}
          >
            {isPaused ? '▶ Resume' : '⏸ Pause'}
          </button>
        )}
        <button
          type="button"
          className="btn-ghost"
          title={isHudCollapsed ? 'Expand HUD' : 'Collapse HUD'}
          onClick={onToggleHud}
        >
          {isHudCollapsed ? '▾' : '▴'}
        </button>
      </div>
    </div>
  )
})

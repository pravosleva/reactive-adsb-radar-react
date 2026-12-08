import { memo } from 'react'
import type { PlaneDto } from '../types'

interface PlaneRowProps {
  plane: PlaneDto
  isSelected: boolean
  isPinned: boolean
  onSelect: (plane: PlaneDto) => void
  onTogglePin: (hex: string) => void
}

const PlaneRow = memo(function PlaneRow({
  plane,
  isSelected,
  isPinned,
  onSelect,
  onTogglePin,
}: PlaneRowProps) {
  return (
    <li
      data-hex={plane.hex}
      className={`plane-item ${isSelected ? 'selected' : ''}`}
      onClick={() => onSelect(plane)}
    >
      <label className="pin-label" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          className="pin-checkbox"
          title="Track aircraft on map"
          checked={isPinned}
          onChange={() => onTogglePin(plane.hex)}
        />
        <span>
          ✈ <strong>{plane.callsign}</strong>
        </span>
      </label>
      <span style={{ color: '#8b949e' }}>{plane.alt} ft</span>
    </li>
  )
})

interface RadarSidebarProps {
  isSidebarCollapsed: boolean
  filteredPlanes: PlaneDto[]
  pinnedHexes: Set<string>
  searchQuery: string
  showOnlyPinned: boolean
  selectedPlane: PlaneDto | null
  routeInfo: string | null
  selectedHex: string | null
  onSearchChange: (value: string) => void
  onToggleSidebar: () => void
  onToggleOnlyPinned: () => void
  onSelectPlane: (plane: PlaneDto) => void
  onTogglePin: (hex: string) => void
}

export const RadarSidebar = memo(function RadarSidebar({
  isSidebarCollapsed,
  filteredPlanes,
  pinnedHexes,
  searchQuery,
  showOnlyPinned,
  selectedPlane,
  routeInfo,
  selectedHex,
  onSearchChange,
  onToggleSidebar,
  onToggleOnlyPinned,
  onSelectPlane,
  onTogglePin,
}: RadarSidebarProps) {
  return (
    <aside className={`sidebar ${isSidebarCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap' }}>
          <strong style={{ fontSize: '13px' }}>
            {isSidebarCollapsed ? `Flights (${filteredPlanes.length})` : 'Tracked Flights'}
          </strong>
          {pinnedHexes.size > 0 && (
            <span style={{ fontSize: '11px', color: '#f85149', fontWeight: '700' }}>
              ● {pinnedHexes.size}
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn-ghost"
          title={isSidebarCollapsed ? 'Expand list' : 'Collapse list'}
          onClick={onToggleSidebar}
        >
          {isSidebarCollapsed ? '▴' : '▾'}
        </button>
      </div>

      {!isSidebarCollapsed && (
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div className="search-row">
            <input
              type="text"
              className="search-box"
              placeholder="Search callsign..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            <button
              type="button"
              className={`filter-pill ${showOnlyPinned ? 'active' : ''}`}
              title="Show only pinned flights"
              onClick={onToggleOnlyPinned}
            >
              ● {pinnedHexes.size}
            </button>
          </div>

          {selectedPlane && (
            <div className="details-card">
              <div>
                FLIGHT: <strong>{selectedPlane.callsign}</strong>
              </div>
              <div>
                ROUTE: <span>{routeInfo}</span>
              </div>
              <div>
                ALT: {String(selectedPlane.alt)} ft | GS: {String(selectedPlane.gs)} kt
              </div>
              <div>
                POS: {selectedPlane.lat.toFixed(3)}, {selectedPlane.lng.toFixed(3)}
              </div>
            </div>
          )}

          <ul className="plane-list">
            {filteredPlanes.map((p) => (
              <PlaneRow
                key={p.hex}
                plane={p}
                isSelected={selectedHex === p.hex}
                isPinned={pinnedHexes.has(p.hex)}
                onSelect={onSelectPlane}
                onTogglePin={onTogglePin}
              />
            ))}
          </ul>
        </div>
      )}
    </aside>
  )
})

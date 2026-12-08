import { useFlightRadar } from './useFlightRadar'
import { TopRadarHud } from './components/TopRadarHud'
import { RadarSidebar } from './components/RadarSidebar'

export function App() {
  const radar = useFlightRadar()

  return (
    <>
      <TopRadarHud
        isHudCollapsed={radar.isHudCollapsed}
        backoffMs={radar.backoffMs}
        modeLabel={radar.modeLabel}
        planesCount={radar.planesCount}
        pollTick={radar.pollTick}
        isPaused={radar.isPaused}
        onTogglePause={radar.togglePause}
        onToggleHud={radar.toggleHud}
      />
      <RadarSidebar
        isSidebarCollapsed={radar.isSidebarCollapsed}
        filteredPlanes={radar.filteredPlanes}
        pinnedHexes={radar.pinnedHexes}
        searchQuery={radar.searchQuery}
        showOnlyPinned={radar.showOnlyPinned}
        selectedPlane={radar.selectedPlane}
        routeInfo={radar.routeInfo}
        selectedHex={radar.selectedHex}
        onSearchChange={radar.setSearchQuery}
        onToggleSidebar={radar.toggleSidebar}
        onToggleOnlyPinned={radar.toggleOnlyPinned}
        onSelectPlane={radar.selectPlane}
        onTogglePin={radar.togglePin}
      />
    </>
  )
}

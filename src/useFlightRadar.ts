import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import type { PlaneDto } from './types'

const SEED_PLANES: PlaneDto[] = [
  { hex: 'a43718', callsign: 'XAA3718', lat: 41.331172, lng: -73.891047, alt: 12400, gs: 310, track: 165 },
  { hex: 'a64123', callsign: 'EDV5015', lat: 39.978689, lng: -73.888987, alt: 18200, gs: 365, track: 35 },
  { hex: 'a19283', callsign: 'AAL2927', lat: 40.773365, lng: -73.880676, alt: 4200, gs: 195, track: 220 },
  { hex: 'a88211', callsign: 'DAL934', lat: 40.38658, lng: -73.881559, alt: 9800, gs: 280, track: 45 },
  { hex: 'a55102', callsign: 'JBU281', lat: 40.619659, lng: -73.856079, alt: 2100, gs: 160, track: 130 },
  { hex: 'a77401', callsign: 'DLH400', lat: 40.639766, lng: -73.792919, alt: 34000, gs: 485, track: 62 },
  { hex: 'a99120', callsign: 'ITY608', lat: 40.642827, lng: -73.791873, alt: 29500, gs: 460, track: 58 },
  { hex: 'a33019', callsign: 'CPA831', lat: 40.649356, lng: -73.788331, alt: 36000, gs: 510, track: 340 },
  { hex: 'a66128', callsign: 'ELY10', lat: 40.632294, lng: -73.769464, alt: 31000, gs: 475, track: 75 },
  { hex: 'a11092', callsign: 'SWA4433', lat: 39.827545, lng: -73.651269, alt: 24000, gs: 410, track: 15 },
]

export function useFlightRadar() {
  const [pollTick, setPollTick] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isHudCollapsed, setIsHudCollapsed] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [showOnlyPinned, setShowOnlyPinned] = useState(false)

  const [modeLabel, setModeLabel] = useState('CONNECTING...')
  const [backoffMs, setBackoffMs] = useState(0)
  const [center, setCenter] = useState({ lat: 40.6413, lng: -73.7781 })

  const [selectedHex, setSelectedHex] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [pinnedHexes, setPinnedHexes] = useState<Set<string>>(() => new Set())
  const [planes, setPlanes] = useState<PlaneDto[]>(SEED_PLANES)
  const [routeInfo, setRouteInfo] = useState<string | null>(null)

  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef<Map<string, L.Marker>>(new Map())
  const errorDelayRef = useRef(2500)

  // Актуальные ссылки для колбэков Leaflet без пересоздания обработчиков
  const pinnedRef = useRef(pinnedHexes)
  pinnedRef.current = pinnedHexes
  const selectedRef = useRef(selectedHex)
  selectedRef.current = selectedHex

  const selectedPlane = useMemo(() => {
    if (!selectedHex) return null
    return planes.find((p) => p.hex === selectedHex) ?? null
  }, [planes, selectedHex])

  const filteredPlanes = useMemo(() => {
    const q = searchQuery.trim().toUpperCase()
    let list = planes
    if (showOnlyPinned) {
      list = list.filter((p) => pinnedHexes.has(p.hex))
    }
    if (q) {
      list = list.filter(
        (p) => p.callsign.toUpperCase().includes(q) || p.hex.toUpperCase().includes(q)
      )
    }
    return list
  }, [planes, searchQuery, showOnlyPinned, pinnedHexes])

  const selectPlane = useCallback(async (plane: PlaneDto) => {
    setSelectedHex(plane.hex)
    setRouteInfo('Loading route...')

    try {
      const host = 'api.' + 'adsb.lol'
      const res = await fetch(`https://${host}/api/0/routeset`, {
        method: 'POST',
        body: JSON.stringify({
          planes: [{ callsign: plane.callsign, lat: plane.lat, lng: plane.lng }],
        }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      const item = Array.isArray(data) ? data[0] : null
      setRouteInfo(
        item?._airports?.map((a: { iata?: string; icao?: string }) => a.iata || a.icao).join(' → ') ||
          'Route N/A'
      )
    } catch {
      setRouteInfo('Route N/A')
    }
  }, [])

  // Инициализация Leaflet 1 раз при монтировании
  useEffect(() => {
    const map = L.map('map', { zoomControl: false }).setView([40.6413, -73.7781], 9)
    const host = 'server.' + 'arcgisonline.com'
    const tileUrl = `https://${host}/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}`

    L.tileLayer(tileUrl, {
      attribution: '&copy; Esri, OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map)

    map.on('moveend', () => {
      const c = map.getCenter()
      const nextLat = Number(c.lat.toFixed(4))
      const nextLng = Number(c.lng.toFixed(4))
      setCenter((prev) =>
        Math.abs(prev.lat - nextLat) < 0.05 && Math.abs(prev.lng - nextLng) < 0.05
          ? prev
          : { lat: nextLat, lng: nextLng }
      )
    })

    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Синхронизация маркеров на карте при изменении списка, выбора или закрепления
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const markers = markersRef.current
    const activeHexes = new Set(planes.map((p) => p.hex))

    for (const [hex, marker] of markers.entries()) {
      if (!activeHexes.has(hex)) {
        marker.remove()
        markers.delete(hex)
      }
    }

    for (const plane of planes) {
      const isSelected = plane.hex === selectedHex
      const isPinned = pinnedHexes.has(plane.hex)
      const size: [number, number] = isPinned ? [28, 28] : [24, 24]
      const anchor: [number, number] = isPinned ? [14, 14] : [12, 12]

      const icon = L.divIcon({
        className: '',
        html: `<div class="plane-marker ${isSelected ? 'active' : ''} ${isPinned ? 'pinned' : ''}" style="transform: rotate(${plane.track}deg)">✈</div>`,
        iconSize: size,
        iconAnchor: anchor,
      })

      let marker = markers.get(plane.hex)
      if (!marker) {
        marker = L.marker([plane.lat, plane.lng], { icon }).addTo(map)
        marker.on('click', () => selectPlane(plane))
        markers.set(plane.hex, marker)
      } else {
        marker.setLatLng([plane.lat, plane.lng])
        marker.setIcon(icon)
      }
    }
  }, [planes, selectedHex, pinnedHexes, selectPlane])

  // Поллинг с AbortController и Exponential Backoff
  useEffect(() => {
    if (isPaused) return
    const controller = new AbortController()
    let timerId: number | undefined

    const runFetch = async () => {
      try {
        const zoom = mapRef.current ? mapRef.current.getZoom() : 9
        const radiusNm = zoom <= 6 ? 250 : zoom <= 8 ? 150 : 80
        const host = 'api.' + 'adsb.lol'
        const res = await fetch(
          `https://${host}/v2/point/${center.lat}/${center.lng}/${radiusNm}`,
          { signal: controller.signal }
        )
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()

        const pinned = pinnedRef.current
        const selected = selectedRef.current

        const parsed: PlaneDto[] = (json.ac || [])
          .filter((a: Record<string, unknown>) => typeof a.lat === 'number' && typeof a.lon === 'number')
          .map((a: Record<string, unknown>) => ({
            hex: String(a.hex ?? ''),
            callsign: String(a.flight || a.hex || 'UNKNOWN').trim(),
            lat: Number(a.lat),
            lng: Number(a.lon),
            alt: typeof a.alt_baro === 'number' ? a.alt_baro : String(a.alt_baro ?? 'GND'),
            gs: Math.round(Number(a.gs ?? 0)),
            track: Math.round(Number(a.track ?? 0)),
          }))
          .sort((a: PlaneDto, b: PlaneDto) => {
            const aPrio = pinned.has(a.hex) || a.hex === selected ? 0 : 1
            const bPrio = pinned.has(b.hex) || b.hex === selected ? 0 : 1
            return aPrio - bPrio
          })
          .slice(0, 1500)

        errorDelayRef.current = 2500
        setModeLabel('LIVE ADS-B (adsb.lol)')
        setBackoffMs(0)
        if (parsed.length > 0) {
          setPlanes(parsed)
        }

        timerId = window.setTimeout(() => setPollTick((t) => t + 1), 4000)
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
        const delay = errorDelayRef.current
        setModeLabel(`BACKOFF (${delay}ms)`)
        setBackoffMs(delay)
        errorDelayRef.current = Math.min(delay * 2, 12000)
        timerId = window.setTimeout(() => setPollTick((t) => t + 1), delay)
      }
    }

    runFetch()
    return () => {
      controller.abort()
      if (timerId !== undefined) clearTimeout(timerId)
    }
  }, [pollTick, center.lat, center.lng, isPaused])

  // Автоскролл выбранного рейса
  useEffect(() => {
    if (!selectedHex) return
    const rowEl = document.querySelector(`.plane-list li[data-hex="${selectedHex}"]`)
    rowEl?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [selectedHex])

  const togglePin = useCallback((hex: string) => {
    setPinnedHexes((prev) => {
      const next = new Set(prev)
      if (next.has(hex)) {
        next.delete(hex)
      } else {
        next.add(hex)
      }
      if (next.size === 0) {
        setShowOnlyPinned(false)
      }
      return next
    })
  }, [])

  const togglePause = useCallback(() => {
    setIsPaused((prev) => {
      if (prev) setPollTick((t) => t + 1)
      return !prev
    })
  }, [])

  const toggleHud = useCallback(() => setIsHudCollapsed((v) => !v), [])
  const toggleSidebar = useCallback(() => setIsSidebarCollapsed((v) => !v), [])
  const toggleOnlyPinned = useCallback(() => setShowOnlyPinned((v) => !v), [])

  return {
    pollTick,
    isPaused,
    isHudCollapsed,
    isSidebarCollapsed,
    showOnlyPinned,
    modeLabel,
    backoffMs,
    selectedHex,
    searchQuery,
    setSearchQuery,
    pinnedHexes,
    planesCount: planes.length,
    selectedPlane,
    filteredPlanes,
    routeInfo,
    selectPlane,
    togglePin,
    togglePause,
    toggleHud,
    toggleSidebar,
    toggleOnlyPinned,
  }
}

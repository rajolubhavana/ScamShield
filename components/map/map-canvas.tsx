'use client'

import { ComposableMap, Geographies, Geography, Graticule, Marker, Sphere } from 'react-simple-maps'

export interface MapMarker {
  id: string
  city: string
  country: string
  coordinates: [number, number]
  value: number
  color: string
  radius: number
  rank: number
}

interface MapCanvasProps {
  markers: MapMarker[]
  selectedId: string | null
  hoveredId: string | null
  onHover: (id: string | null) => void
  onSelect: (id: string) => void
}

export default function MapCanvas({ markers, selectedId, hoveredId, onHover, onSelect }: MapCanvasProps) {
  // Active markers render last so they sit above neighbouring markers in dense clusters.
  const ordered = [...markers].sort(
    (a, b) =>
      Number(a.id === selectedId || a.id === hoveredId) - Number(b.id === selectedId || b.id === hoveredId),
  )

  return (
    <ComposableMap
      projection="geoEqualEarth"
      projectionConfig={{ scale: 160, center: [8, 4] }}
      width={820}
      height={430}
      className="h-auto w-full"
      aria-label="World map of demonstration scam report hotspots"
    >
      <Sphere fill="var(--background)" stroke="var(--border)" strokeWidth={0.5} />
      <Graticule stroke="var(--border)" strokeWidth={0.3} opacity={0.55} step={[30, 30]} />
      <Geographies geography="/geo/world-110m.json">
        {({ geographies }) =>
          geographies.map((geo) => (
            <Geography
              key={geo.rsmKey}
              geography={geo}
              fill="var(--card)"
              stroke="var(--border)"
              strokeWidth={0.45}
              tabIndex={-1}
            />
          ))
        }
      </Geographies>

      {ordered.map((marker) => {
        const active = selectedId === marker.id || hoveredId === marker.id
        return (
          <Marker key={marker.id} coordinates={marker.coordinates}>
            <g
              role="button"
              tabIndex={0}
              aria-label={`${marker.city}, ${marker.country}: ${marker.value} reports. View details.`}
              aria-pressed={selectedId === marker.id}
              className="cursor-pointer outline-none"
              onMouseEnter={() => onHover(marker.id)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(marker.id)}
              onBlur={() => onHover(null)}
              onClick={() => onSelect(marker.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSelect(marker.id)
                }
              }}
            >
              <circle
                r={marker.radius + 6}
                fill={marker.color}
                opacity={active ? 0.22 : 0.1}
                className={marker.rank < 3 ? 'animate-ping-slow' : undefined}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              />
              <circle
                r={marker.radius}
                fill={marker.color}
                fillOpacity={active ? 0.6 : 0.38}
                stroke={marker.color}
                strokeWidth={active ? 1.6 : 0.9}
              />
              {active ? <circle r={marker.radius + 3.5} fill="none" stroke="var(--foreground)" strokeWidth={0.7} opacity={0.65} /> : null}
            </g>
          </Marker>
        )
      })}
    </ComposableMap>
  )
}

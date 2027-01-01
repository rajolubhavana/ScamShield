'use client'

import {
  ComposableMap,
  Geographies,
  Geography,
  Sphere,
} from 'react-simple-maps'

export interface StateMapItem {
  state: string
  officialCases: number
  userReports: number
}

interface MapCanvasProps {
  states: StateMapItem[]
  selectedState: string | null
  hoveredState: string | null
  onHover: (state: string | null) => void
  onSelect: (state: string) => void
}

export default function MapCanvas({
  states,
  selectedState,
  hoveredState,
  onHover,
  onSelect,
}: MapCanvasProps) {
  const stateData = new Map(states.map((item) => [item.state, item]))

  return (
    <ComposableMap
      projection='geoMercator'
      projectionConfig={{ scale: 950, center: [82.8, 22.5] }}
      width={820}
      height={560}
      className='h-auto w-full'
      aria-label='Map of cybercrime reports across Indian states and union territories'
    >
      <Sphere fill='var(--background)' stroke='var(--border)' strokeWidth={0.5} />
      <Geographies geography='/geo/india-states.geojson'>
        {({ geographies }) =>
          geographies.map((geo) => {
            const state = String(geo.properties?.st_nm ?? '')
            const data = stateData.get(state)
            const active = selectedState === state || hoveredState === state

            return (
              <Geography
                key={geo.rsmKey}
                geography={geo}
                fill={active ? 'var(--primary)' : 'var(--card)'}
                fillOpacity={active ? 0.8 : 0.9}
                stroke='var(--border)'
                strokeWidth={0.45}
                tabIndex={0}
                role='button'
                aria-label={`${state}: ${data?.officialCases ?? 0} official cases and ${data?.userReports ?? 0} ScamShield reports`}
                onMouseEnter={() => onHover(state)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(state)}
                onBlur={() => onHover(null)}
                onClick={() => onSelect(state)}
              />
            )
          })
        }
      </Geographies>
    </ComposableMap>
  )
}

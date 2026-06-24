import { MapContainer, TileLayer, Marker, Popup, Circle, CircleMarker } from 'react-leaflet'
import { divIcon } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { WHISTLER_LAT, WHISTLER_LON, RADIUS_KM, WINDOW_MIN } from '../constants'

const whistlerIcon = divIcon({
  className: '',
  html: '<div class="h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-sky-500 shadow"></div>',
  iconSize: [16, 16],
})

const WINDOW_MS = WINDOW_MIN * 60_000

// Newest strikes read hot red, fading through orange/yellow as they age
// toward the edge of the window; strikes outside the radius are muted gray
// regardless of age since they don't count toward the gondola rule.
function strikeColor(ageMs, inRadius) {
  if (!inRadius) return '#9ca3af'
  const t = Math.min(ageMs / WINDOW_MS, 1)
  if (t < 0.25) return '#ef4444'
  if (t < 0.5) return '#f97316'
  if (t < 0.75) return '#eab308'
  return '#fde68a'
}

export default function Map({ strikes = [], now = Date.now() }) {
  return (
    <MapContainer
      center={[WHISTLER_LAT, WHISTLER_LON]}
      zoom={9}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Circle
        center={[WHISTLER_LAT, WHISTLER_LON]}
        radius={RADIUS_KM * 1000}
        pathOptions={{ color: '#38bdf8', weight: 1, fillOpacity: 0.05 }}
      />
      <Marker position={[WHISTLER_LAT, WHISTLER_LON]} icon={whistlerIcon}>
        <Popup>Whistler, BC</Popup>
      </Marker>
      {strikes.map((strike) => {
        const inRadius = strike.distanceKm <= RADIUS_KM
        const ageMs = now - strike.timeMs
        return (
          <CircleMarker
            key={strike.id}
            center={[strike.lat, strike.lon]}
            radius={5}
            pathOptions={{
              color: strikeColor(ageMs, inRadius),
              fillOpacity: 0.8,
              weight: 1,
            }}
          />
        )
      })}
    </MapContainer>
  )
}

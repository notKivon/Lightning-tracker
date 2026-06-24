import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import { divIcon } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { WHISTLER_LAT, WHISTLER_LON } from '../constants'

// Leaflet's default marker PNGs don't resolve under Vite's bundler; a
// divIcon sidesteps that asset-path problem entirely.
const whistlerIcon = divIcon({
  className: '',
  html: '<div class="h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-sky-500 shadow"></div>',
  iconSize: [16, 16],
})

export default function Map() {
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
      <Marker position={[WHISTLER_LAT, WHISTLER_LON]} icon={whistlerIcon}>
        <Popup>Whistler, BC</Popup>
      </Marker>
    </MapContainer>
  )
}

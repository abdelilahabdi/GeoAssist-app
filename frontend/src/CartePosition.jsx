import { MapContainer, TileLayer, CircleMarker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function ChoixDuPoint({ position, onChoisir }) {
  useMapEvents({
    click(event) {
      onChoisir(event.latlng);
    }
  });

  if (!position) return null;

  return <CircleMarker center={position} radius={8} />;
}

export default function CartePosition({ position, onChoisir }) {
  return (
    <MapContainer
      center={[33.5731, -7.5898]}
      zoom={13}
      style={{ height: "320px", width: "100%" }}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <ChoixDuPoint position={position} onChoisir={onChoisir} />
    </MapContainer>
  );
}
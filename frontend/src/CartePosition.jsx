import { useEffect } from "react";
import { GeoJSON } from "leaflet";
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function ChoixDuPoint({ position, onChoisir }) {
  useMapEvents({
    click(event) {
      onChoisir(event.latlng);
    }
  });

  if (!position) return null;

  return (
    <CircleMarker center={position} radius={8}>
      <Tooltip>Point choisi</Tooltip>
    </CircleMarker>
  );
}

function PointsRecherche({ positionEnregistree, interventions }) {
  const carte = useMap();

  useEffect(() => {
    const points = interventions.map(item => GeoJSON.coordsToLatLng(item.location.coordinates));
    if (positionEnregistree) points.push(GeoJSON.coordsToLatLng(positionEnregistree.coordinates));
    if (points.length > 0) {
      carte.fitBounds(points, { padding: [30, 30], maxZoom: 15 });
    }
  }, [carte, positionEnregistree, interventions]);

  return (
    <>
      {positionEnregistree && (
        <CircleMarker
          center={GeoJSON.coordsToLatLng(positionEnregistree.coordinates)}
          radius={11}
          pathOptions={{ color: "#176747", weight: 4, fill: false }}
          bubblingMouseEvents={false}
        >
          <Tooltip permanent direction="top" offset={[0, -10]}>Ma position enregistrée</Tooltip>
        </CircleMarker>
      )}
      {interventions.map(item => (
        <CircleMarker
          key={item._id}
          center={GeoJSON.coordsToLatLng(item.location.coordinates)}
          radius={6}
          pathOptions={{ color: "#903e12", fillOpacity: 0.85 }}
          bubblingMouseEvents={false}
        >
          <Tooltip>{item.titre} · {item.site}</Tooltip>
        </CircleMarker>
      ))}
    </>
  );
}

export default function CartePosition({ position, onChoisir, positionEnregistree, interventions }) {
  return (
    <MapContainer
      center={position ?? [33.5731, -7.5898]}
      zoom={13}
      style={{ height: "320px", width: "100%" }}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {interventions && (
        <PointsRecherche positionEnregistree={positionEnregistree} interventions={interventions} />
      )}
      <ChoixDuPoint position={position} onChoisir={onChoisir} />
    </MapContainer>
  );
}
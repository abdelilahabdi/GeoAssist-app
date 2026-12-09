import { useState } from "react";
import { MapContainer, TileLayer, CircleMarker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import SecteurSelect from "./SecteurSelect";


function ChoixDuPoint({ position, onChoisir }) {
  useMapEvents({
    click(event) {
      onChoisir(event.latlng);
    }
  });

  if (!position) return null;

  return <CircleMarker center={position} radius={8} />;
}

export default function NouveauSite({token , onCree}) {
  const [position, setPosition] = useState(null);


  const [message, setMessage] = useState("");
const [envoi, setEnvoi] = useState(false);

async function enregistrerSite(event) {
  event.preventDefault();
  if (envoi) return;

  const form = event.currentTarget;
  const donnees = new FormData(form);
  const secteur = donnees.get("secteur");

  if (!secteur || !position) {
    setMessage("Choisissez un secteur et un point sur la carte.");
    return;
  }

  const site = {
    nom: donnees.get("nom").trim(),
    adresse: donnees.get("adresse").trim(),
    secteur: secteur,
    location: {
      type: "Point",
      coordinates: [position.lng, position.lat]
    }
  };

  setEnvoi(true);
  setMessage("");

  try {
    const response = await fetch("/api/sites", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify(site)
    });

    if (!response.ok) {
      const erreur = await response.json();
      setMessage(erreur.message || "Impossible de créer le site.");
      return;
    }

    form.reset();
    setPosition(null);
    setMessage("Site enregistré.");
    onCree();
  } catch {
    setMessage("Impossible de joindre le serveur.");
  } finally {
    setEnvoi(false);
  }
}


  return (
    <section>
      <h2>Nouveau site</h2>
      <p>Cliquez sur la carte pour placer votre site.</p>

      <MapContainer
        center={[33.5731, -7.5898]}
        zoom={13}
        style={{ height: "320px", width: "100%" }}
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <ChoixDuPoint position={position} onChoisir={setPosition} />
      </MapContainer>

      {position && (
        <p>
          Longitude : {position.lng.toFixed(5)} · Latitude : {position.lat.toFixed(5)}
        </p>
      )}


      <form onSubmit={enregistrerSite}>
  <div>
    <label htmlFor="nom-site">Nom du site</label>
    <input id="nom-site" name="nom" required />
  </div>

  <div>
    <label htmlFor="adresse-site">Adresse</label>
    <input id="adresse-site" name="adresse" required />
  </div>

  <SecteurSelect token={token} />

  <button type="submit" disabled={envoi}>
    {envoi ? "Enregistrement…" : "Enregistrer"}
  </button>

  <p role="status">{message}</p>
</form>
    </section>
  );
}
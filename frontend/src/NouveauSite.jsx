import { useState } from "react";
import CartePosition from "./CartePosition";

import SecteurSelect from "./SecteurSelect";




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
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="site-form-title">Nouveau site</h2>
        <p className="text-sm text-gray-600">
          Cliquez sur la carte pour placer votre site, puis renseignez ses informations.
        </p>
      </div>

      <div className="mb-4 overflow-hidden rounded-2xl border border-gray-200">
        <CartePosition position={position} onChoisir={setPosition} />
      </div>

      {position && (
        <p className="mb-4 text-sm text-gray-600">
          Longitude : {position.lng.toFixed(5)} · Latitude : {position.lat.toFixed(5)}
        </p>
      )}

      <form onSubmit={enregistrerSite} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor="nom-site">
            Nom du site
          </label>
          <input
            id="nom-site"
            name="nom"
            required
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 bg-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor="adresse-site">
            Adresse
          </label>
          <input
            id="adresse-site"
            name="adresse"
            required
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 bg-white"
          />
        </div>

        <div className="rounded-lg border border-gray-200 p-3">
          <SecteurSelect token={token} />
        </div>

        <button
          type="submit"
          disabled={envoi}
          className="rounded-lg bg-[#173D2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#10271D] disabled:opacity-60"
        >
          {envoi ? "Enregistrement…" : "Enregistrer"}
        </button>

        <p role="status" className="text-sm text-gray-600">{message}</p>
      </form>
    </section>
  );
}
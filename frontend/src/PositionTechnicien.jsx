import { useState } from "react";
import CartePosition from "./CartePosition";


export default function PositionTechnicien({ token, positionEnregistree, onEnregistree, interventions }) {
  const [message, setMessage] = useState("");
  const [enCours, setEnCours] = useState(false);

  const [pointChoisi, setPointChoisi] = useState(null);

  function choisirPoint(point) {
    if (enCours) return;
    setPointChoisi(point);
    setMessage("");
  }

  async function enregistrerPosition(longitude, latitude) {
    setEnCours(true);
    setMessage("Enregistrement de la position…");

    try {
      const reponse = await fetch("/api/techniciens/me/position", {
        method: "PATCH",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          location: {
            type: "Point",
            coordinates: [longitude, latitude]
          }
        })
      });

      if (!reponse.ok) {
        setMessage("Le serveur a refusé la position.");
        return;
      }

      const resultat = await reponse.json();
      onEnregistree(resultat.location);
      setPointChoisi(null);
      const date = new Date(resultat.positionUpdatedAt);
      setMessage("Position enregistrée le " + date.toLocaleString("fr-FR") + ".");
    } catch {
      setMessage("Impossible de joindre le serveur.");
    } finally {
      setEnCours(false);
    }
  }

  function demanderPosition() {
    if (!navigator.geolocation) {
      setMessage("La géolocalisation est indisponible dans ce navigateur.");
      return;
    }

    setEnCours(true);
    setMessage("Recherche de votre position…");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { longitude, latitude } = position.coords;
        enregistrerPosition(longitude, latitude);
      },
      (erreur) => {
        if (erreur.code === 1) {
          setMessage("Accès à la position refusé.");
        } else {
          setMessage("Position introuvable. Réessayez.");
        }
        setEnCours(false);
      },
      { timeout: 15000 }
    );
  }

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-xl bg-[#F4F6F8] p-2 text-[#173D2B]">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" stroke="#173D2B" strokeWidth="2" />
            <circle cx="12" cy="11" r="2.5" fill="#173D2B" />
          </svg>
        </div>
        <div>
          <h2 className="technicien-card-title">Ma position</h2>
          <p className="text-sm text-gray-600">Utilisez votre position ou choisissez un point sur la carte.</p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={demanderPosition}
          disabled={enCours}
          className="inline-flex items-center gap-2 rounded-lg bg-[#173D2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#10271D] disabled:opacity-60"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="white" strokeWidth="2" />
            <circle cx="12" cy="12" r="3" fill="white" />
          </svg>
          Utiliser ma position
        </button>

        <button
          type="button"
          disabled={!pointChoisi || enCours}
          onClick={() => enregistrerPosition(pointChoisi.lng, pointChoisi.lat)}
          className="rounded-lg border border-[#173D2B] px-4 py-2 text-sm font-semibold text-[#173D2B] hover:bg-[#D9F99D] disabled:opacity-60"
        >
          Enregistrer le point choisi
        </button>
      </div>

      <div className="mb-4 overflow-hidden rounded-2xl border border-gray-200">
        <CartePosition
          position={pointChoisi}
          onChoisir={choisirPoint}
          positionEnregistree={positionEnregistree}
          interventions={interventions}
        />
      </div>

      {positionEnregistree?.coordinates && (
        <p className="mb-2 text-sm text-gray-600">
          Position enregistrée : longitude {positionEnregistree.coordinates[0].toFixed(5)} · latitude {positionEnregistree.coordinates[1].toFixed(5)}
          {positionEnregistree.positionUpdatedAt && (
            <> · mise à jour le {new Date(positionEnregistree.positionUpdatedAt).toLocaleString("fr-FR")}</>
          )}
        </p>
      )}

      {pointChoisi && (
        <p className="mb-2 text-sm text-gray-600">
          Point choisi : longitude {pointChoisi.lng.toFixed(5)} · latitude {pointChoisi.lat.toFixed(5)}
        </p>
      )}

      <p role="status" className="text-sm text-gray-600">{message}</p>
    </section>
  );
}
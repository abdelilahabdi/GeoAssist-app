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
    <section>
      <h2>Ma position</h2>
      <button type="button" onClick={demanderPosition} disabled={enCours}>
        Utiliser ma position
      </button>

      <p>Vous pouvez aussi choisir votre position sur la carte.</p>
      <CartePosition
        position={pointChoisi}
        onChoisir={choisirPoint}
        positionEnregistree={positionEnregistree}
        interventions={interventions}
      />

      <button
        type="button"
        disabled={!pointChoisi || enCours}
        onClick={() => enregistrerPosition(pointChoisi.lng, pointChoisi.lat)}
      >
        Enregistrer le point choisi
      </button>

      <p role="status">{message}</p>
    </section>
  );
}
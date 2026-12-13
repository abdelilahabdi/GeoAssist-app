import { useEffect, useRef, useState } from "react";
import DisponibiliteTechnicien from "./DisponibiliteTechnicien";
import PositionTechnicien from "./PositionTechnicien";
import MesMissions from "./MesMissions";

const resultatsVides = { interventions: [], rayon: null };

export default function EspaceTechnicien({ token }) {
  const [profil, setProfil] = useState(null);
  const [erreurProfil, setErreurProfil] = useState("");
  const [rayon, setRayon] = useState("5");
  const [resultats, setResultats] = useState(resultatsVides);
  const { interventions } = resultats;
  const [priseEnCours, setPriseEnCours] = useState(null);
  const [versionMissions, setVersionMissions] = useState(0);
  const [message, setMessage] = useState("");
  const [chargement, setChargement] = useState(false);
  const recherche = useRef(null);

  useEffect(() => {
    const requete = new AbortController();
    async function chargerProfil() {
      try {
        const reponse = await fetch("/api/auth/me", {
          headers: { Authorization: "Bearer " + token },
          signal: requete.signal
        });
        if (!reponse.ok) throw new Error();
        const donnees = await reponse.json();
        if (!requete.signal.aborted) setProfil(donnees);
      } catch {
        if (!requete.signal.aborted) setErreurProfil("Impossible de charger le profil technicien.");
      }
    }

    chargerProfil();
    return () => {
      requete.abort();
      recherche.current?.abort();
    };
  }, [token]);

  function actualiserPosition(location) {
    recherche.current?.abort();
    setProfil(ancien => ({ ...ancien, location }));
    setResultats(resultatsVides);
    setMessage("");
    setChargement(false);
  }

  async function rechercher(event) {
    event.preventDefault();
    if (priseEnCours) return;
    recherche.current?.abort();
    const requete = new AbortController();
    recherche.current = requete;
    setResultats(resultatsVides);
    setMessage("");
    setChargement(true);

    try {
      const params = new URLSearchParams({ rayon, carte: "1" });
      const reponse = await fetch("/api/interventions/proches?" + params, {
        headers: { Authorization: "Bearer " + token },
        signal: requete.signal
      });
      const resultat = await reponse.json();
      if (requete.signal.aborted) return;
      if (!reponse.ok) {
        setMessage(resultat.message || "Impossible de rechercher les interventions.");
        return;
      }
      setResultats({ interventions: resultat, rayon: Number(rayon) });
      if (resultat.length === 0) setMessage("Aucune intervention dans ce rayon.");
    } catch {
      if (!requete.signal.aborted) setMessage("Impossible de joindre le serveur.");
    } finally {
      if (!requete.signal.aborted) setChargement(false);
    }
  }

  function actualiserMissions() {
    setVersionMissions(version => version + 1);
  }

  async function prendreEnCharge(intervention) {
    if (priseEnCours) return;
    setPriseEnCours(intervention._id);
    setMessage("");
    try {
      const reponse = await fetch("/api/interventions/" + intervention._id + "/prise-en-charge", {
        method: "PATCH",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ rayon: resultats.rayon })
      });
      const donnees = await reponse.json();
      if (!reponse.ok) {
        if (reponse.status === 409 || reponse.status === 404) setResultats(resultatsVides);
        setMessage(donnees.message || "Impossible de prendre en charge cette intervention.");
        return;
      }
      setResultats(resultatsVides);
      actualiserMissions();
      setMessage("Vous avez pris en charge « " + donnees.titre + " ».");
    } catch {
      setMessage("Impossible de joindre le serveur.");
    } finally {
      setPriseEnCours(null);
    }
  }

  if (!profil) return <p role="status">{erreurProfil || "Chargement du profil technicien."}</p>;

  return (
    <>
      <section id="position" className="mb-6">
        <DisponibiliteTechnicien token={token} disponibiliteInitiale={profil.disponible} />
        <PositionTechnicien
          token={token}
          positionEnregistree={profil.location}
          onEnregistree={actualiserPosition}
          interventions={interventions}
        />
      </section>

      <section id="mes-missions" className="mb-6">
        <MesMissions token={token} version={versionMissions} onActualiser={actualiserMissions} />
      </section>

      <section id="interventions-proches" className="mb-6">
        <h2>Interventions proches</h2>
        <form onSubmit={rechercher}>
          <label htmlFor="rayon">Rayon de recherche (km)</label>{" "}
          <input
            id="rayon" type="number" min="0.1" max="50" step="any" required
            value={rayon} onChange={event => setRayon(event.target.value)}
          />{" "}
          <button type="submit" disabled={chargement || priseEnCours !== null}>Rechercher</button>
        </form>
        <p role="status">{chargement ? "Recherche en cours…" : message}</p>
        {interventions.length > 0 && (
          <ol>
            {interventions.map(item => (
              <li key={item._id}>
                <strong>{item.titre}</strong>
                <p>{item.site} · {item.secteur} · {item.distanceKm.toLocaleString("fr-FR")} km</p>
                <button
                  type="button"
                  disabled={priseEnCours !== null}
                  onClick={() => prendreEnCharge(item)}
                >
                  {priseEnCours === item._id ? "Prise en charge en cours…" : "Prendre en charge"}
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

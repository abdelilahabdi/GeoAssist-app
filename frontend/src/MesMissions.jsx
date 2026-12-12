import { useEffect, useState } from "react";
import DetailIntervention from "./DetailIntervention";

const etapes = {
  affectee: { libelle: "Affectée", action: "Démarrer", suivant: "en_cours" },
  en_cours: { libelle: "En cours", action: "Terminer", suivant: "terminee" },
  terminee: { libelle: "Terminée" }
};

export default function MesMissions({ token, version, onActualiser }) {
  const [idOuvert, setIdOuvert] = useState(null);
  const [missions, setMissions] = useState(null);
  const [erreurListe, setErreurListe] = useState("");
  const [message, setMessage] = useState("");
  const [modification, setModification] = useState(false);

  useEffect(() => {
    const requete = new AbortController();
    async function charger() {
      setErreurListe("");
      try {
        const reponse = await fetch("/api/interventions", {
          headers: { Authorization: "Bearer " + token },
          signal: requete.signal
        });
        if (!reponse.ok) throw new Error();
        const liste = await reponse.json();
        if (!requete.signal.aborted) setMissions(liste);
      } catch {
        if (!requete.signal.aborted) setErreurListe("Impossible de charger vos missions.");
      }
    }

    charger();
    return () => requete.abort();
  }, [token, version]);

  async function changerStatut(mission, statut) {
    if (modification) return;
    setModification(true);
    setMessage("");
    try {
      const reponse = await fetch("/api/interventions/" + mission._id + "/statut", {
        method: "PATCH",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ statut })
      });
      const resultat = await reponse.json();
      if (!reponse.ok) {
        setMessage(resultat.message || "Impossible de modifier la mission.");
        if (reponse.status !== 409 && reponse.status !== 404) return;
      } else {
        setMessage(mission.titre + " — " + etapes[resultat.statut].libelle);
      }
      setMissions(null);
      onActualiser();
    } catch {
      setMessage("Impossible de joindre le serveur.");
    } finally {
      setModification(false);
    }
  }

  return (
    <section>
      <h2>Mes missions</h2>
      {message && <p role="status">{message}</p>}
      {erreurListe ? (
        <p role="status">{erreurListe} <button type="button" onClick={onActualiser}>Réessayer</button></p>
      ) : missions === null ? (
        <p role="status">Chargement des missions…</p>
      ) : missions.length === 0 ? (
        <p>Aucune mission.</p>
      ) : (
        <ul>
          {missions.map(mission => {
            const etape = etapes[mission.statut];
            return (
              <li key={mission._id}>
                <strong>{mission.titre}</strong>
                <p>{etape?.libelle ?? mission.statut}</p>
                {etape?.action && (
                  <button type="button" disabled={modification} onClick={() => changerStatut(mission, etape.suivant)}>
                    {etape.action}
                  </button>
                )}
                <button
                  type="button"
                  aria-expanded={idOuvert === mission._id}
                  onClick={() => setIdOuvert(idOuvert === mission._id ? null : mission._id)}
                >
                  {idOuvert === mission._id ? "Fermer le détail" : "Voir le détail"}
                </button>
                {idOuvert === mission._id && <DetailIntervention key={mission.statut} id={mission._id} token={token} />}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

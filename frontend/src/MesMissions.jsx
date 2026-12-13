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

  function classeBadgeStatut(statut) {
    if (statut === "affectee") return "bg-blue-100 text-blue-700";
    if (statut === "en_cours") return "bg-purple-100 text-purple-700";
    if (statut === "terminee") return "bg-green-100 text-green-700";
    return "bg-gray-100 text-gray-700";
  }

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="missions-title">Mes missions</h2>
        <p className="text-sm text-gray-600">
          Consultez et suivez vos missions techniques.
        </p>
      </div>

      {message && <p role="status" className="mb-4 text-sm text-gray-600">{message}</p>}
      {erreurListe ? (
        <p role="status" className="text-red-600">
          {erreurListe} <button type="button" onClick={onActualiser} className="ml-2 text-[#173D2B] underline">Réessayer</button>
        </p>
      ) : missions === null ? (
        <p role="status" className="text-gray-600">Chargement des missions…</p>
      ) : missions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
          Aucune mission.
        </p>
      ) : (
        <div className="space-y-4">
          {missions.map(mission => {
            const etape = etapes[mission.statut];
            return (
              <article key={mission._id} className="rounded-2xl border border-gray-200 bg-[#F4F6F8] p-5 shadow-sm">
                <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <h3 className="font-semibold text-[#10271D]">{mission.titre}</h3>
                    <p className="text-sm text-gray-600">
                      {mission.site?.nom} · {mission.secteur?.libelle}
                    </p>
                  </div>
                  <span className={"inline-flex rounded-full px-3 py-1 text-xs font-semibold " + classeBadgeStatut(mission.statut)}>
                    {etape?.libelle ?? mission.statut}
                  </span>
                </div>

                <div className="mb-4 flex flex-wrap gap-3">
                  {etape?.action && (
                    <button
                      type="button"
                      disabled={modification}
                      onClick={() => changerStatut(mission, etape.suivant)}
                      className="rounded-lg bg-[#173D2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#10271D] disabled:opacity-60"
                    >
                      {modification ? "Traitement…" : etape.action}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-expanded={idOuvert === mission._id}
                    onClick={() => setIdOuvert(idOuvert === mission._id ? null : mission._id)}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    {idOuvert === mission._id ? "Fermer le détail" : "Voir le détail"}
                  </button>
                </div>

                {idOuvert === mission._id && (
                  <div className="rounded-xl bg-white p-4">
                    <DetailIntervention key={mission.statut} id={mission._id} token={token} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

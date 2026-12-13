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

      <section id="interventions-proches" className="mb-6 rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-4">
          <h2 className="technicien-card-title">Interventions à proximité</h2>
          <p className="text-sm text-gray-600">
            Recherchez les interventions disponibles autour de votre position.
          </p>
        </div>

        <form onSubmit={rechercher} className="mb-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
          <label className="block text-sm font-medium text-gray-700">
            Rayon de recherche (km)
            <input
              id="rayon"
              type="number"
              min="0.1"
              max="50"
              step="any"
              required
              value={rayon}
              onChange={event => setRayon(event.target.value)}
              disabled={chargement || priseEnCours !== null}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
            />
          </label>
          <button
            type="submit"
            disabled={chargement || priseEnCours !== null}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#173D2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#10271D] disabled:opacity-60"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="11" cy="11" r="7" stroke="white" strokeWidth="2" />
              <path d="M20 20l-3.5-3.5" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Rechercher
          </button>
        </form>

        <p role="status" className="mb-4 text-sm text-gray-600">
          {chargement ? "Recherche en cours…" : message}
        </p>

        {interventions.length > 0 && (
          <div className="space-y-3">
            {interventions.map(item => (
              <article key={item._id} className="rounded-2xl border border-gray-200 bg-[#F4F6F8] p-4 shadow-sm">
                <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                  <div>
                    <h3 className="font-semibold text-[#10271D]">{item.titre}</h3>
                    <p className="text-sm text-gray-600">{item.site} · {item.secteur}</p>
                  </div>
                  <span className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#173D2B]">
                    {item.distanceKm.toLocaleString("fr-FR")} km
                  </span>
                </div>

                <button
                  type="button"
                  disabled={priseEnCours !== null}
                  onClick={() => prendreEnCharge(item)}
                  className="rounded-lg bg-[#173D2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#10271D] disabled:opacity-60"
                >
                  {priseEnCours === item._id ? "Prise en charge en cours…" : "Prendre en charge"}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

import React from "react";
import { useEffect, useState } from "react";

import DetailIntervention from "./DetailIntervention";
import { libellesStatut } from "./libellesStatut";

export default function MesSignalements({ token }) {
  const [signalements, setSignalements] = useState([]);
  const [idOuvert, setIdOuvert] = useState(null);
  const [message, setMessage] = useState("Chargement des signalements…");
  const [statut, setStatut] = useState("");
const [secteur, setSecteur] = useState("");
const [secteurs, setSecteurs] = useState([]);
const [erreurSecteurs, setErreurSecteurs] = useState("");


useEffect(() => {
  let actif = true;

  async function chargerSecteurs() {
    try {
      const reponse = await fetch("/api/secteurs", {
        headers: { Authorization: "Bearer " + token }
      });

      if (!reponse.ok) throw new Error();

      const liste = await reponse.json();
      if (actif) {
        setSecteurs(liste);
        setErreurSecteurs("");
      }
    } catch {
      if (actif) setErreurSecteurs("Impossible de charger les secteurs.");
    }
  }

  chargerSecteurs();

  return () => {
    actif = false;
  };
}, [token]);




  useEffect(() => {
    let actif = true;

    async function chargerSignalements() {
      try {
        setMessage("Chargement des signalements…");

const params = new URLSearchParams();

if (statut) params.set("statut", statut);
if (secteur) params.set("secteur", secteur);

const reponse = await fetch("/api/interventions?" + params.toString(), {
  headers: { Authorization: "Bearer " + token }
});

        if (!reponse.ok) {
          throw new Error("Chargement impossible");
        }

        const liste = await reponse.json();
        if (!actif) return;

        setSignalements(liste);
        setMessage(liste.length === 0 ? "Aucun signalement." : "");
      } catch {
        if (actif) setMessage("Impossible de charger les signalements.");
      }
    }

    chargerSignalements();

    return () => {
      actif = false;
    };
  }, [token , statut , secteur]);

  function classeBadgeStatut(statut) {
    if (statut === "a_prendre_en_charge") return "bg-orange-100 text-orange-700";
    if (statut === "affectee") return "bg-blue-100 text-blue-700";
    if (statut === "en_cours") return "bg-purple-100 text-purple-700";
    if (statut === "terminee") return "bg-green-100 text-green-700";
    return "bg-gray-100 text-gray-700";
  }

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="signalements-title">Mes signalements</h2>
        <p className="text-sm text-gray-600">
          Consultez vos interventions et filtrez-les par statut ou par secteur.
        </p>
      </div>

      <div className="mb-6 grid gap-4 rounded-2xl border border-gray-200 bg-[#F4F6F8] p-4 md:grid-cols-2">
        <label className="block text-sm font-medium text-gray-700">
          Statut
          <select
            value={statut}
            onChange={event => setStatut(event.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900"
          >
            <option value="">Tous les statuts</option>
            {Object.entries(libellesStatut).map(([valeur, texte]) => (
              <option key={valeur} value={valeur}>{texte}</option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Secteur
          <select
            value={secteur}
            onChange={event => setSecteur(event.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900"
          >
            <option value="">Tous les secteurs</option>
            {secteurs.map(item => (
              <option key={item._id} value={item._id}>{item.libelle}</option>
            ))}
          </select>
        </label>
      </div>

      {erreurSecteurs && <p role="status" className="mb-4 text-sm text-red-600">{erreurSecteurs}</p>}
      {message && <p role="status" className="mb-4 text-sm text-gray-600">{message}</p>}

      {!message && (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-[#F4F6F8]">
              <tr>
                <th scope="col" className="px-4 py-3 text-left text-sm font-semibold text-[#173D2B]">Intervention</th>
                <th scope="col" className="px-4 py-3 text-left text-sm font-semibold text-[#173D2B]">Site</th>
                <th scope="col" className="px-4 py-3 text-left text-sm font-semibold text-[#173D2B]">Secteur</th>
                <th scope="col" className="px-4 py-3 text-left text-sm font-semibold text-[#173D2B]">Statut</th>
                <th scope="col" className="px-4 py-3 text-left text-sm font-semibold text-[#173D2B]">Détail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {signalements.map(demande => (
                <React.Fragment key={demande._id}>
                  <tr>
                    <td className="px-4 py-3 text-sm font-medium text-[#10271D]">{demande.titre}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{demande.site.nom}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{demande.secteur.libelle}</td>
                    <td className="px-4 py-3">
                      <span className={"inline-flex rounded-full px-3 py-1 text-xs font-semibold " + classeBadgeStatut(demande.statut)}>
                        {libellesStatut[demande.statut]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {idOuvert === demande._id ? (
                        <button type="button" onClick={() => setIdOuvert(null)} className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100">
                          Fermer
                        </button>
                      ) : (
                        <button type="button" onClick={() => setIdOuvert(demande._id)} className="inline-flex items-center gap-1 rounded-lg bg-[#173D2B] px-3 py-2 text-sm text-white hover:bg-[#10271D]">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" stroke="white" strokeWidth="2" />
                            <circle cx="12" cy="12" r="3" stroke="white" strokeWidth="2" />
                          </svg>
                          Voir le détail
                        </button>
                      )}
                    </td>
                  </tr>
                  {idOuvert === demande._id && (
                    <tr>
                      <td colSpan={5} className="bg-[#F4F6F8] p-4">
                        <DetailIntervention id={demande._id} token={token} />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
import { useState } from "react";

const formatMinutes = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

export default function StatistiquesSecteurs({ token }) {
  const [lignes, setLignes] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  function effacerResultats() {
    setLignes(null);
    setErreur("");
  }

  async function afficher(event) {
    event.preventDefault();
    const formulaire = new FormData(event.currentTarget);
    const debut = new Date(formulaire.get("debut") + "T00:00:00");
    const fin = new Date(formulaire.get("dernierJour") + "T00:00:00");
    fin.setHours(24, 0, 0, 0);

    effacerResultats();
    if (!(debut < fin)) {
      setErreur("Le dernier jour doit être égal ou postérieur à la date de début.");
      return;
    }

    setChargement(true);
    try {
      const params = new URLSearchParams({ debut: debut.toISOString(), fin: fin.toISOString() });
      const reponse = await fetch("/api/statistiques/secteurs?" + params, {
        headers: { Authorization: "Bearer " + token }
      });
      if (!reponse.ok) {
        const probleme = await reponse.json();
        setErreur(probleme.message || "Impossible de charger les statistiques.");
        return;
      }
      setLignes(await reponse.json());
    } catch {
      setErreur("Impossible de charger les statistiques.");
    } finally {
      setChargement(false);
    }
  }

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="statistiques-title">Statistiques par secteur</h2>
        <p className="text-sm text-gray-600">
          Choisissez une période pour afficher les résultats par secteur.
        </p>
      </div>

      <form onSubmit={afficher} onChange={effacerResultats} className="mb-6 grid gap-4 rounded-2xl border border-gray-200 bg-[#F4F6F8] p-4 md:grid-cols-3">
        <label className="block text-sm font-medium text-gray-700">
          Date de début
          <input
            name="debut"
            type="date"
            required
            disabled={chargement}
            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900"
          />
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Dernier jour inclus
          <input
            name="dernierJour"
            type="date"
            required
            disabled={chargement}
            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900"
          />
        </label>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={chargement}
            className="w-full rounded-lg bg-[#173D2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#10271D] disabled:opacity-60"
          >
            {chargement ? "Chargement…" : "Afficher les statistiques"}
          </button>
        </div>
      </form>

      <p role="status" className="mb-4 text-sm text-gray-600">
        {chargement && "Chargement des statistiques…"}
        {erreur}
        {lignes?.length === 0 && "Aucune intervention signalée sur cette période."}
      </p>

      {lignes?.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {lignes.map((ligne, index) => (
            <article key={index} className="min-w-0 rounded-2xl border border-gray-200 bg-[#F4F6F8] p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-white p-2 text-[#173D2B]">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M5 19V9M12 19V5M19 19v-7" stroke="#173D2B" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-[#10271D]">{ligne.secteur}</h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-white p-3">
                  <p className="text-xs font-semibold uppercase text-gray-500">Total</p>
                  <p className="mt-1 text-xl font-bold text-[#173D2B]">{ligne.total}</p>
                </div>
                <div className="rounded-xl bg-white p-3">
                  <p className="text-xs font-semibold uppercase text-gray-500">Terminées</p>
                  <p className="mt-1 text-xl font-bold text-[#173D2B]">{ligne.terminees}</p>
                </div>
                <div className="rounded-xl bg-white p-3">
                  <p className="text-xs font-semibold uppercase text-gray-500">Délai moyen</p>
                  <p className="mt-1 text-lg font-bold text-[#173D2B] whitespace-nowrap break-words">
                    {ligne.delaiMoyenMinutes === null
                      ? "Non renseigné"
                      : formatMinutes.format(ligne.delaiMoyenMinutes) + " min"}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

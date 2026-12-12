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
    <section>
      <h2>Statistiques par secteur</h2>
      <form onSubmit={afficher} onChange={effacerResultats}>
        <label>Date de début <input name="debut" type="date" required disabled={chargement} /></label>{" "}
        <label>Dernier jour inclus <input name="dernierJour" type="date" required disabled={chargement} /></label>{" "}
        <button type="submit" disabled={chargement}>Afficher</button>
      </form>
      <p role="status">
        {chargement && "Chargement des statistiques…"}
        {erreur}
        {lignes?.length === 0 && "Aucune intervention signalée sur cette période."}
      </p>
      {lignes?.length > 0 && (
        <table>
          <thead>
            <tr>
              <th scope="col">Secteur</th>
              <th scope="col">Total</th>
              <th scope="col">Terminées</th>
              <th scope="col">Délai moyen (min)</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((ligne, index) => (
              <tr key={index}>
                <th scope="row">{ligne.secteur}</th>
                <td>{ligne.total}</td>
                <td>{ligne.terminees}</td>
                <td>{ligne.delaiMoyenMinutes === null ? "—" : formatMinutes.format(ligne.delaiMoyenMinutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

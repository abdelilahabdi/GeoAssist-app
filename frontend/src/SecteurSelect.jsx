import { useEffect, useState } from "react";

function SecteurSelect({ token, secteurActuel, id = "secteur" }) {
  const [secteurs, setSecteurs] = useState([]);
  const [message, setMessage] = useState("Chargement des secteurs…");

  useEffect(() => {
    let active = true;

    async function chargerSecteurs() {
      try {
        const response = await fetch("/api/secteurs?actif=true", {
          headers: { Authorization: "Bearer " + token }
        });

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error("Session expirée. Reconnectez-vous.");
          }
          throw new Error("Impossible de charger les secteurs.");
        }

        const liste = await response.json();
        if (!active) return;

        setSecteurs(liste);
        setMessage(liste.length === 0 ? "Aucun secteur actif." : "");
      } catch (error) {
        if (active) setMessage(error.message);
      }
    }

    chargerSecteurs();
    return () => { active = false; };
  }, [token]);

  if (message) {
    return <p role="status">{message}</p>;
  }

  return (
    <div>
      <label htmlFor={id}>Secteur</label>
      <select id={id} name="secteur" defaultValue={secteurActuel?._id ?? ""}>
        <option value="" disabled>Choisir un secteur</option>
        {secteurActuel && !secteurs.some(secteur => secteur._id === secteurActuel._id) && (
          <option value={secteurActuel._id} disabled>{secteurActuel.libelle} (inactif)</option>
        )}
        {secteurs.map((secteur) => (
          <option key={secteur._id} value={secteur._id}>
            {secteur.libelle}
          </option>
        ))}
      </select>
    </div>
  );
}

export default SecteurSelect;
import { useEffect, useState } from "react";

function MesSites({ token }) {
  const [sites, setSites] = useState([]);
  const [message, setMessage] = useState("Chargement des sites…");

  useEffect(() => {
    let active = true;

    async function chargerSites() {
      try {
        const response = await fetch("/api/sites", {
          headers: { Authorization: "Bearer " + token }
        });

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error("Session expirée. Reconnectez-vous.");
          }
          throw new Error("Impossible de charger les sites.");
        }

        const liste = await response.json();
        if (!active) return;

        setSites(liste);
        setMessage(liste.length === 0 ? "Aucun site enregistré." : "");
      } catch (error) {
        if (active) setMessage(error.message);
      }
    }

    chargerSites();
    return () => { active = false; };
  }, [token]);

  return (
    <section>
      <h2>Mes sites</h2>

      {message && <p role="status">{message}</p>}

      <ul>
        {sites.map((site) => (
          <li key={site._id}>
            <strong>{site.nom}</strong>
            <div>{site.adresse}</div>
            <div>Secteur : {site.secteur.libelle}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default MesSites;
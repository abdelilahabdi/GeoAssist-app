import { useEffect, useState } from "react";

function MesSites({ token }) {
  const [sites, setSites] = useState([]);
  const [message, setMessage] = useState("Chargement des sites…");
  const [siteEnEdition, setSiteEnEdition] = useState(null);
  const [siteASignaler, setSiteASignaler] = useState(null);





  const [envoiEnCours, setEnvoiEnCours] = useState(false);
const [messageSignalement, setMessageSignalement] = useState("");

async function envoyerSignalement(event, siteId) {
  event.preventDefault();

  const formulaire = new FormData(event.currentTarget);
  const titre = formulaire.get("titre").trim();
  const description = formulaire.get("description").trim();

  setEnvoiEnCours(true);
  setMessageSignalement("");

  try {
    const reponse = await fetch("/api/interventions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ site: siteId, titre, description })
    });

    if (!reponse.ok) {
      const erreur = await reponse.json();
      setMessageSignalement(erreur.message || "Signalement refusé.");
      return;
    }

    setSites(liste => liste.map(site => {
      if (site._id === siteId) {
        return { ...site, localisationFigee: true };
      }
      return site;
    }));

    setSiteASignaler(null);
    setMessageSignalement("Panne signalée. Statut : à prendre en charge.");
  } catch {
    setMessageSignalement("Impossible de confirmer l’envoi du signalement.");
  } finally {
    setEnvoiEnCours(false);
  }
}





  const [enregistrement, setEnregistrement] = useState(false);
const [messageEdition, setMessageEdition] = useState("");
 
async function enregistrerSite(event, siteId) {
  event.preventDefault();

  const formulaire = new FormData(event.currentTarget);
  const nom = formulaire.get("nom");
  const adresse = formulaire.get("adresse");

  setEnregistrement(true);
  setMessageEdition("");

  try {
    const reponse = await fetch("/api/sites/" + siteId, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ nom, adresse })
    });

    const resultat = await reponse.json();

    if (!reponse.ok) {
      setMessageEdition(resultat.message || "Modification impossible.");
      return;
    }

    setSites(liste => liste.map(site => {
      if (site._id === siteId) {
        return { ...site, nom: resultat.nom, adresse: resultat.adresse };
      }
      return site;
    }));

    setSiteEnEdition(null);
    setMessageEdition("Site modifié.");
  } catch {
    setMessageEdition("Impossible d’enregistrer le site. Réessayez.");
  } finally {
    setEnregistrement(false);
  }
}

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


      {messageEdition && <p role="status">{messageEdition}</p>}

      {messageSignalement && <p role="status">{messageSignalement}</p>}
      <ul>
        {sites.map((site) => (
          <li key={site._id}>
            <strong>{site.nom}</strong>
            <div>{site.adresse}</div>
            <div>Secteur : {site.secteur.libelle}</div>

            {siteEnEdition === site._id ? (
  <form onSubmit={event => enregistrerSite(event, site._id)}>
    <label>
      Nom du site
      <input name="nom" defaultValue={site.nom} required />
    </label>

    <label>
      Adresse
      <input name="adresse" defaultValue={site.adresse} required />
    </label>

    <button type="submit" disabled={enregistrement}>
      {enregistrement ? "Enregistrement…" : "Enregistrer"}
    </button>

    <button
      type="button"
      disabled={enregistrement}
      onClick={() => setSiteEnEdition(null)}
    >
      Annuler
    </button>
  </form>
) : (
  <button
    type="button"
    disabled={enregistrement}
    onClick={() => {
      setMessageEdition("");
      setSiteEnEdition(site._id);
    }}
  >
    Modifier
  </button>
)}




{site.secteur?.actif ? (
  siteASignaler === site._id ? (
    <form onSubmit={event => envoyerSignalement(event, site._id)}>
      <fieldset disabled={envoiEnCours}>
        <legend>Signaler une panne — {site.nom}</legend>

        <label>
          Titre de la panne
          <input name="titre" required />
        </label>

        <label>
          Description
          <textarea name="description" required />
        </label>

        <button type="submit">
          {envoiEnCours ? "Envoi…" : "Envoyer"}
        </button>

        <button type="button" onClick={() => setSiteASignaler(null)}>
          Annuler
        </button>
      </fieldset>
    </form>
  ) : (
    <button
      type="button"
      disabled={envoiEnCours}
      onClick={() => {
        setMessageSignalement("");
        setSiteASignaler(site._id);
      }}
    >
      Signaler une panne
    </button>
  )
) : (
  <p>Signalement indisponible : secteur inactif.</p>
)}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default MesSites;
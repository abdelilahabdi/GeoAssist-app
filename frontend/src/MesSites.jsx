import { useEffect, useState } from "react";
import CartePosition from "./CartePosition";
import SecteurSelect from "./SecteurSelect";

function MesSites({ token }) {
  const [sites, setSites] = useState([]);
  const [chargementSites, setChargementSites] = useState(true);
  const [erreurSites, setErreurSites] = useState("");
  const [siteEnEdition, setSiteEnEdition] = useState(null);
  const [positionEdition, setPositionEdition] = useState(null);
  const [textesEdition, setTextesEdition] = useState({});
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

  const [versionSites, setVersionSites] = useState(0);

  useEffect(() => {
    const requete = new AbortController();

    async function chargerSites() {
      try {
        const reponse = await fetch("/api/sites", {
          headers: { Authorization: "Bearer " + token },
          signal: requete.signal
        });
        if (reponse.status === 401) throw new Error("Session expirée. Reconnectez-vous.");
        if (!reponse.ok) throw new Error("Impossible de charger les sites.");
        const liste = await reponse.json();
        if (!requete.signal.aborted) setSites(liste);
      } catch (erreur) {
        if (!requete.signal.aborted) setErreurSites(erreur.message);
      } finally {
        if (!requete.signal.aborted) setChargementSites(false);
      }
    }

    chargerSites();
    return () => requete.abort();
  }, [token, versionSites]);

  function actualiserSites() {
    setChargementSites(true);
    setErreurSites("");
    setVersionSites(version => version + 1);
  }

  function ouvrirEdition(site) {
    const [lng, lat] = site.location.coordinates;
    setPositionEdition({ lng, lat });
    setTextesEdition({});
    setMessageEdition("");
    setSiteEnEdition(site._id);
  }

  function modifierTexte(event, site) {
    const { name, value } = event.target;
    setTextesEdition(anciens => ({ ...anciens, [name]: value === site[name] ? undefined : value }));
  }

  async function enregistrerSite(event, site) {
    event.preventDefault();
    if (enregistrement || chargementSites) return;

    const formulaire = new FormData(event.currentTarget);
    const changements = {};
    for (const champ of ["nom", "adresse"]) {
      const valeur = formulaire.get(champ).trim();
      if (valeur !== site[champ]) changements[champ] = valeur;
    }
    if (!site.localisationFigee) {
      const secteur = formulaire.get("secteur");
      if (secteur && secteur !== site.secteur._id) changements.secteur = secteur;

      const [lng, lat] = site.location.coordinates;
      if (positionEdition.lng !== lng || positionEdition.lat !== lat) {
        changements.location = { type: "Point", coordinates: [positionEdition.lng, positionEdition.lat] };
      }
    }
    if (Object.keys(changements).length === 0) {
      setMessageEdition("Aucune modification à enregistrer.");
      return;
    }

    setEnregistrement(true);
    setMessageEdition("");
    try {
      const reponse = await fetch("/api/sites/" + site._id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify(changements)
      });
      if (!reponse.ok) {
        const erreur = await reponse.json();
        setMessageEdition(erreur.message || "Modification impossible.");
        if (reponse.status === 409) {
          setSites(liste => liste.map(item => item._id === site._id ? { ...item, localisationFigee: true } : item));
          actualiserSites();
        }
        return;
      }

      setSiteEnEdition(null);
      setMessageEdition("Site modifié.");
      actualiserSites();
    } catch {
      setMessageEdition("Impossible d'enregistrer le site. Réessayez.");
    } finally {
      setEnregistrement(false);
    }
  }

  return (
    <section>
      <h2>Mes sites</h2>

      {chargementSites && <p role="status">Chargement des sites…</p>}
      {erreurSites && (
        <p role="status">{erreurSites} <button type="button" onClick={actualiserSites}>Réessayer</button></p>
      )}
      {!chargementSites && !erreurSites && sites.length === 0 && <p>Aucun site enregistré.</p>}


      {messageEdition && <p role="status">{messageEdition}</p>}

      {messageSignalement && <p role="status">{messageSignalement}</p>}
      <ul>
        {sites.map((site) => (
          <li key={site._id}>
            <strong>{site.nom}</strong>
            <div>{site.adresse}</div>
            <div>Secteur : {site.secteur.libelle}</div>

            <div>
              Longitude : {site.location.coordinates[0].toFixed(5)} · Latitude : {site.location.coordinates[1].toFixed(5)}
            </div>

            {siteEnEdition === site._id ? (
              <form onSubmit={event => enregistrerSite(event, site)}>
                <fieldset disabled={enregistrement || chargementSites || envoiEnCours}>
                  <legend>Modifier le site</legend>
                  <label>
                    Nom du site
                    <input name="nom" value={textesEdition.nom ?? site.nom} onChange={event => modifierTexte(event, site)} required />
                  </label>
                  <label>
                    Adresse
                    <input name="adresse" value={textesEdition.adresse ?? site.adresse} onChange={event => modifierTexte(event, site)} required />
                  </label>

                  {site.localisationFigee ? (
                    <p>Le secteur et la position sont figés depuis le premier signalement.</p>
                  ) : (
                    <>
                      <SecteurSelect token={token} secteurActuel={site.secteur} id={"secteur-" + site._id} />
                      <p>Cliquez sur la carte pour corriger la position.</p>
                      <CartePosition position={positionEdition} onChoisir={setPositionEdition} />
                      <p>Point choisi : longitude {positionEdition.lng.toFixed(5)} · latitude {positionEdition.lat.toFixed(5)}</p>
                    </>
                  )}

                  <button type="submit">{enregistrement ? "Enregistrement…" : "Enregistrer"}</button>
                  <button type="button" onClick={() => setSiteEnEdition(null)}>Annuler</button>
                </fieldset>
              </form>
            ) : (
              <button type="button" disabled={enregistrement || chargementSites} onClick={() => ouvrirEdition(site)}>
                Modifier
              </button>
            )}

{site.secteur?.actif ? (
  siteASignaler === site._id ? (
    <form onSubmit={event => envoyerSignalement(event, site._id)}>
      <fieldset disabled={envoiEnCours || enregistrement || chargementSites}>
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
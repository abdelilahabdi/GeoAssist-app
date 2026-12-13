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
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="sites-title">Mes sites</h2>
          <p className="text-sm text-gray-600">
            Consultez vos sites, modifiez leurs informations et signalez une panne.
          </p>
        </div>
        <a
          href="#nouveau-site"
          className="inline-block rounded-lg bg-[#173D2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#10271D]"
        >
          Nouveau site
        </a>
      </div>

      {chargementSites && <p role="status" className="text-gray-600">Chargement des sites…</p>}
      {erreurSites && (
        <p role="status" className="text-red-600">
          {erreurSites} <button type="button" onClick={actualiserSites} className="ml-2 text-[#173D2B] underline">Réessayer</button>
        </p>
      )}
      {!chargementSites && !erreurSites && sites.length === 0 && (
        <p className="rounded-xl border border-dashed border-gray-300 p-6 text-center text-gray-600">
          Aucun site enregistré.
        </p>
      )}

      {messageEdition && <p role="status" className="mb-4 text-sm text-green-700">{messageEdition}</p>}
      {messageSignalement && <p role="status" className="mb-4 text-sm text-green-700">{messageSignalement}</p>}

      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sites.map((site) => (
          <li key={site._id} className="rounded-2xl border border-gray-200 bg-[#F4F6F8] p-5 shadow-sm">
            <div className="mb-4 flex items-start gap-3">
              <div className="rounded-xl bg-white p-2 text-[#173D2B]">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 20V10l8-6 8 6v10" stroke="#173D2B" strokeWidth="2" strokeLinejoin="round" />
                  <path d="M9 20v-6h6v6" stroke="#173D2B" strokeWidth="2" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <strong className="block text-lg text-[#10271D]">{site.nom}</strong>
                <p className="text-sm text-gray-600">{site.adresse}</p>
              </div>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#173D2B]">
                Secteur : {site.secteur.libelle}
              </span>
              <span
                className={
                  "rounded-full px-3 py-1 text-xs font-semibold " +
                  (site.secteur?.actif ? "bg-[#D9F99D] text-[#10271D]" : "bg-gray-200 text-gray-700")
                }
              >
                {site.secteur?.actif ? "Secteur actif" : "Secteur inactif"}
              </span>
            </div>

            <p className="mb-4 text-xs text-gray-600">
              Longitude : {site.location.coordinates[0].toFixed(5)} · Latitude : {site.location.coordinates[1].toFixed(5)}
            </p>

            {siteEnEdition === site._id ? (
              <form onSubmit={event => enregistrerSite(event, site)} className="mt-4 space-y-4 rounded-xl border border-gray-200 bg-white p-4">
                <h3 className="site-form-title text-lg">Modifier le site</h3>
                <fieldset disabled={enregistrement || chargementSites || envoiEnCours} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor={"nom-" + site._id}>
                      Nom du site
                    </label>
                    <input
                      id={"nom-" + site._id}
                      name="nom"
                      value={textesEdition.nom ?? site.nom}
                      onChange={event => modifierTexte(event, site)}
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 bg-white disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor={"adresse-" + site._id}>
                      Adresse
                    </label>
                    <input
                      id={"adresse-" + site._id}
                      name="adresse"
                      value={textesEdition.adresse ?? site.adresse}
                      onChange={event => modifierTexte(event, site)}
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 bg-white disabled:bg-gray-100"
                    />
                  </div>

                  {site.localisationFigee ? (
                    <p className="flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-700">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <rect x="5" y="11" width="14" height="10" rx="2" stroke="#173D2B" strokeWidth="2" />
                        <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="#173D2B" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                      Le secteur et la position sont verrouillés depuis le premier signalement.
                    </p>
                  ) : (
                    <>
                      <SecteurSelect token={token} secteurActuel={site.secteur} id={"secteur-" + site._id} />
                      <p className="text-sm text-gray-600">Cliquez sur la carte pour corriger la position.</p>
                      <CartePosition position={positionEdition} onChoisir={setPositionEdition} />
                      <p className="text-xs text-gray-600">
                        Point choisi : longitude {positionEdition.lng.toFixed(5)} · latitude {positionEdition.lat.toFixed(5)}
                      </p>
                    </>
                  )}

                  <div className="flex gap-3">
                    <button type="submit" className="rounded-lg bg-[#173D2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#10271D]">
                      {enregistrement ? "Enregistrement…" : "Enregistrer"}
                    </button>
                    <button type="button" onClick={() => setSiteEnEdition(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                      Annuler
                    </button>
                  </div>
                </fieldset>
              </form>
            ) : (
              <button type="button" disabled={enregistrement || chargementSites} onClick={() => ouvrirEdition(site)} className="mb-3 mr-3 rounded-lg bg-[#173D2B] px-3 py-2 text-sm text-white hover:bg-[#10271D]">
                Modifier
              </button>
            )}

            {site.secteur?.actif ? (
              siteASignaler === site._id ? (
                <form onSubmit={event => envoyerSignalement(event, site._id)} className="mt-4 space-y-4 rounded-xl border border-gray-200 bg-white p-4">
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-[#F4F6F8] p-2 text-[#173D2B]">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M12 3v10" stroke="#173D2B" strokeWidth="2" strokeLinecap="round" />
                        <path d="M12 17h.01" stroke="#173D2B" strokeWidth="3" strokeLinecap="round" />
                        <path d="M5 21h14" stroke="#173D2B" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="site-form-title">Signaler une panne</h3>
                      <p className="text-sm text-gray-600">
                        Décrivez la panne pour le site {site.nom}, {site.adresse}.
                      </p>
                    </div>
                  </div>

                  <fieldset disabled={envoiEnCours || enregistrement || chargementSites} className="space-y-4">
                    <legend className="sr-only">Signaler une panne — {site.nom}</legend>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor={"titre-panne-" + site._id}>
                        Titre de la panne
                      </label>
                      <input
                        id={"titre-panne-" + site._id}
                        name="titre"
                        required
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 disabled:bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor={"description-panne-" + site._id}>
                        Description
                      </label>
                      <textarea
                        id={"description-panne-" + site._id}
                        name="description"
                        required
                        rows="4"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 disabled:bg-gray-100"
                      />
                    </div>

                    <div className="flex gap-3">
                      <button type="submit" className="rounded-lg bg-[#173D2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#10271D]">
                        {envoiEnCours ? "Envoi…" : "Envoyer le signalement"}
                      </button>
                      <button type="button" onClick={() => setSiteASignaler(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                        Annuler
                      </button>
                    </div>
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
                  className="rounded-lg border border-[#173D2B] px-3 py-2 text-sm text-[#173D2B] hover:bg-[#D9F99D]"
                >
                  Signaler une panne
                </button>
              )
            ) : (
              <p className="text-sm text-gray-600">Signalement indisponible : secteur inactif.</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default MesSites;
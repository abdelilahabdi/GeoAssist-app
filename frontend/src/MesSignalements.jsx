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

  return (
    <section>
      <h2>Mes signalements</h2>

      <label>
  Statut
  <select value={statut} onChange={event => setStatut(event.target.value)}>
    <option value="">Tous les statuts</option>
    {Object.entries(libellesStatut).map(([valeur, texte]) => (
      <option key={valeur} value={valeur}>{texte}</option>
    ))}
  </select>
</label>

<label>
  Secteur
  <select value={secteur} onChange={event => setSecteur(event.target.value)}>
    <option value="">Tous les secteurs</option>
    {secteurs.map(item => (
      <option key={item._id} value={item._id}>{item.libelle}</option>
    ))}
  </select>
</label>

{erreurSecteurs && <p role="status">{erreurSecteurs}</p>}

      {message && <p role="status">{message}</p>}

      {!message && (
        <ul>
          {signalements.map(demande => (
            <li key={demande._id}>
              <strong>{demande.titre}</strong>
              <p>{demande.site.nom} · {demande.secteur.libelle}</p>
              <p>Statut : {libellesStatut[demande.statut]}</p>
              {idOuvert === demande._id ? (
  <>
    <button type="button" onClick={() => setIdOuvert(null)}>
      Fermer le détail
    </button>
    <DetailIntervention id={demande._id} token={token} />
  </>
) : (
  <button type="button" onClick={() => setIdOuvert(demande._id)}>
    Voir le détail
  </button>
)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
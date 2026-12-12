import { useEffect, useState } from "react";
import { libellesStatut } from "./libellesStatut";

export default function DetailIntervention({ id, token }) {
  const [detail, setDetail] = useState(null);
  const [erreur, setErreur] = useState("");

  const [texte, setTexte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let actif = true;

    async function chargerDetail() {
      try {
        const reponse = await fetch("/api/interventions/" + id, {
          headers: { Authorization: "Bearer " + token }
        });

        if (!reponse.ok) {
          throw new Error("Impossible de charger le détail.");
        }

        const donnees = await reponse.json();
        if (actif) setDetail(donnees);
      } catch {
        if (actif) setErreur("Impossible de charger le détail.");
      }
    }

    chargerDetail();

    return () => {
      actif = false;
    };
  }, [id, token, version]);

  async function ajouterNote(event) {
    event.preventDefault();
    if (envoi) return;
    const contenu = texte.trim();
    if (!contenu || [...contenu].length > 1000) {
      setMessage("La note doit contenir entre 1 et 1 000 caractères.");
      return;
    }

    setEnvoi(true);
    setMessage("");
    try {
      const reponse = await fetch("/api/interventions/" + id + "/notes", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ texte: contenu })
      });
      const resultat = await reponse.json();
      if (!reponse.ok) {
        setMessage(resultat.message || "Impossible d’ajouter la note.");
        if (reponse.status === 409) {
          setDetail(ancien => ({ ...ancien, statut: "terminee" }));
          setVersion(valeur => valeur + 1);
        }
        if (reponse.status === 404) setErreur("Intervention introuvable.");
        return;
      }
      setTexte("");
      setDetail(ancien => ({ ...ancien, notes: [...(ancien.notes ?? []), resultat] }));
      setMessage("Note ajoutée.");
    } catch {
      setMessage("Impossible de joindre le serveur.");
    } finally {
      setEnvoi(false);
    }
  }

  if (erreur) return <p role="status">{erreur}</p>;
  if (!detail) return <p role="status">Chargement du détail…</p>;

  return (
    <div>
      <p><strong>Description :</strong> {detail.description}</p>
      <p><strong>Adresse :</strong> {detail.site?.adresse}</p>

      <h3>Historique</h3>
      <ul>
        {detail.historique.map(evenement => (
          <li key={evenement.statut}>
            {libellesStatut[evenement.statut]} · {evenement.acteur?.nom ?? "Utilisateur inconnu"} ·{" "}
            {new Date(evenement.date).toLocaleString("fr-FR")}
          </li>
        ))}
      </ul>

      <h3>Notes</h3>
      {detail.notes?.length ? (
        <ul>
          {detail.notes.map(note => (
            <li key={note._id}>
              <strong>{note.auteur?.nom ?? "Utilisateur inconnu"}</strong>
              {" · "}<time dateTime={note.date}>{new Date(note.date).toLocaleString("fr-FR")}</time>
              <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{note.texte}</p>
            </li>
          ))}
        </ul>
      ) : <p>Aucune note.</p>}

      {detail.statut !== "terminee" && (
        <form onSubmit={ajouterNote}>
          <label>
            Nouvelle note (1 à 1 000 caractères)
            <textarea value={texte} onChange={event => setTexte(event.target.value)} disabled={envoi} required />
          </label>
          <button type="submit" disabled={envoi}>Ajouter une note</button>
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}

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

  function classeBadgeStatut(statut) {
    if (statut === "a_prendre_en_charge") return "bg-orange-100 text-orange-700";
    if (statut === "affectee") return "bg-blue-100 text-blue-700";
    if (statut === "en_cours") return "bg-purple-100 text-purple-700";
    if (statut === "terminee") return "bg-green-100 text-green-700";
    return "bg-gray-100 text-gray-700";
  }

  if (erreur) return <p role="status" className="text-red-600">{erreur}</p>;
  if (!detail) return <p role="status" className="text-gray-600">Chargement du détail…</p>;

  return (
    <div className="mt-4 space-y-6 rounded-2xl border border-gray-200 bg-[#F4F6F8] p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h3 className="detail-title">{detail.titre}</h3>
          <p className="text-sm text-gray-600">{detail.description}</p>
        </div>
        <span className={"inline-flex rounded-full px-3 py-1 text-xs font-semibold " + classeBadgeStatut(detail.statut)}>
          {libellesStatut[detail.statut]}
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl bg-white p-4">
          <p className="text-xs font-semibold uppercase text-gray-500">Site</p>
          <p className="mt-1 font-medium text-[#10271D]">{detail.site?.nom}</p>
          <p className="text-sm text-gray-600">{detail.site?.adresse}</p>
        </div>
        <div className="rounded-xl bg-white p-4">
          <p className="text-xs font-semibold uppercase text-gray-500">Secteur</p>
          <p className="mt-1 font-medium text-[#10271D]">{detail.secteur?.libelle}</p>
          <p className="text-sm text-gray-600">
            Créée le {new Date(detail.dateCreation).toLocaleString("fr-FR")}
            {detail.dateCloture && (
              <> · Clôturée le {new Date(detail.dateCloture).toLocaleString("fr-FR")}</>
            )}
          </p>
        </div>
      </div>

      <div>
        <h4 className="mb-3 text-lg font-semibold text-[#173D2B]">Historique</h4>
        <ol className="relative ml-3 border-l border-gray-300">
          {detail.historique.map((evenement, index) => (
            <li key={index} className="mb-4 ml-4">
              <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-[#173D2B]"></span>
              <p className="text-sm font-semibold text-[#10271D]">
                {libellesStatut[evenement.statut]}
              </p>
              <p className="text-sm text-gray-600">
                {evenement.acteur?.nom ?? "Utilisateur inconnu"} · {new Date(evenement.date).toLocaleString("fr-FR")}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h4 className="mb-3 text-lg font-semibold text-[#173D2B]">Notes</h4>
        {detail.notes?.length ? (
          <div className="space-y-3">
            {detail.notes.map((note) => (
              <article key={note._id} className="rounded-xl bg-white p-4 shadow-sm">
                <div className="mb-2 flex flex-col gap-1 text-sm text-gray-600 md:flex-row md:items-center md:justify-between">
                  <strong className="text-[#10271D]">{note.auteur?.nom ?? "Utilisateur inconnu"}</strong>
                  <time dateTime={note.date}>{new Date(note.date).toLocaleString("fr-FR")}</time>
                </div>
                <p className="whitespace-pre-wrap break-words text-gray-800">{note.texte}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-600">
            Aucune note.
          </p>
        )}
      </div>

      {detail.statut !== "terminee" && (
        <form onSubmit={ajouterNote} className="space-y-3 rounded-xl bg-white p-4">
          <label className="block text-sm font-medium text-gray-700">
            Nouvelle note (1 à 1 000 caractères)
            <textarea
              value={texte}
              onChange={event => setTexte(event.target.value)}
              disabled={envoi}
              required
              rows="4"
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 disabled:bg-gray-100"
            />
          </label>
          <button
            type="submit"
            disabled={envoi}
            className="rounded-lg bg-[#173D2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#10271D] disabled:opacity-60"
          >
            {envoi ? "Envoi…" : "Ajouter une note"}
          </button>
        </form>
      )}
      {message && <p role="status" className="text-sm text-gray-600">{message}</p>}
    </div>
  );
}

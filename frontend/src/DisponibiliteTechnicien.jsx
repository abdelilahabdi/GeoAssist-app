import { useState } from "react";

export default function DisponibiliteTechnicien({ token, disponibiliteInitiale }) {
  const [disponible, setDisponible] = useState(disponibiliteInitiale);
  const [enregistrement, setEnregistrement] = useState(false);
  const [message, setMessage] = useState("");

  async function changerDisponibilite() {
    setEnregistrement(true);
    setMessage("");

    try {
      const reponse = await fetch("/api/techniciens/me/disponibilite", {
        method: "PATCH",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ disponible: !disponible })
      });

      if (!reponse.ok) throw new Error();

      const resultat = await reponse.json();
      setDisponible(resultat.disponible);
      setMessage("Disponibilité enregistrée.");
    } catch {
      setMessage("Impossible de modifier la disponibilité.");
    } finally {
      setEnregistrement(false);
    }
  }

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-xl bg-[#F4F6F8] p-2 text-[#173D2B]">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="#173D2B" strokeWidth="2" />
            <circle cx="12" cy="12" r="3" fill="#173D2B" />
          </svg>
        </div>
        <h2 className="technicien-card-title">Ma disponibilité</h2>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className={"inline-flex rounded-full px-3 py-1 text-xs font-semibold " + (disponible ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-700")}>
          {disponible ? "Disponible" : "Indisponible"}
        </span>
        <p className="text-sm text-gray-600">État actuel : {disponible ? "Disponible" : "Indisponible"}</p>
      </div>

      <button
        type="button"
        onClick={changerDisponibilite}
        disabled={enregistrement}
        className="rounded-lg bg-[#173D2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#10271D] disabled:opacity-60"
      >
        {disponible ? "Me rendre indisponible" : "Me rendre disponible"}
      </button>

      <p role="status" className="mt-3 text-sm text-gray-600">{message}</p>
    </section>
  );
}
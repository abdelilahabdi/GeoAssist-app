import { useEffect, useState } from "react";

export default function DisponibiliteTechnicien({ token }) {
  const [disponible, setDisponible] = useState(null);
  const [enregistrement, setEnregistrement] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let actif = true;

    async function chargerDisponibilite() {
      try {
        const reponse = await fetch("/api/auth/me", {
          headers: { Authorization: "Bearer " + token }
        });

        if (!reponse.ok) throw new Error();

        const profil = await reponse.json();
        if (actif) setDisponible(profil.disponible);
      } catch {
        if (actif) setMessage("Impossible de charger la disponibilité.");
      }
    }

    chargerDisponibilite();
    return () => { actif = false; };
  }, [token]);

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

  if (disponible === null) {
    return <p role="status">{message || "Chargement de la disponibilité…"}</p>;
  }

  return (
    <section>
      <h2>Ma disponibilité</h2>
      <p>État actuel : {disponible ? "Disponible" : "Indisponible"}</p>

      <button
        type="button"
        onClick={changerDisponibilite}
        disabled={enregistrement}
      >
        {disponible ? "Me rendre indisponible" : "Me rendre disponible"}
      </button>

      <p role="status">{message}</p>
    </section>
  );
}
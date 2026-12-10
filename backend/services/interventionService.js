function preparerSignalement(site, clientId, titre, description) {
  const date = new Date();
  const statut = "a_prendre_en_charge";

  return {
    titre,
    description,
    client: clientId,
    site: site._id,
    secteur: site.secteur,
    location: {
      type: "Point",
      coordinates: [...site.location.coordinates]
    },
    statut,
    dateCreation: date,
    historique: [
      { statut, acteur: clientId, date }
    ]
  };
}

module.exports = { preparerSignalement };
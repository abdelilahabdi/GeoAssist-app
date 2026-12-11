const Intervention = require("../models/Intervention");
const Site = require("../models/Site");
const Secteur = require("../models/Secteur");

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

function trouverInterventionsProches(position, rayonKm, avecCarte = false) {
  return Intervention.aggregate([
    {
      $geoNear: {
        near: position,
        key: "location",
        spherical: true,
        maxDistance: rayonKm * 1000,
        query: { statut: "a_prendre_en_charge" },
        distanceField: "distanceKm",
        distanceMultiplier: 0.001
      }
    },
    { $limit: 5 },
    {
      $lookup: {
        from: Site.collection.name,
        localField: "site",
        foreignField: "_id",
        as: "site"
      }
    },
    {
      $lookup: {
        from: Secteur.collection.name,
        localField: "secteur",
        foreignField: "_id",
        as: "secteur"
      }
    },
    {
      $project: {
        _id: 1,
        titre: 1,
        site: { $first: "$site.nom" },
        secteur: { $first: "$secteur.libelle" },
        distanceKm: 1,
        ...(avecCarte ? { location: 1 } : {})
      }
    }
  ]);
}

module.exports = { preparerSignalement, trouverInterventionsProches };
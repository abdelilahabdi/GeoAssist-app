const { Types } = require("mongoose");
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

function rayonValide(rayonKm) {
  return Number.isFinite(rayonKm) && rayonKm >= 0.1 && rayonKm <= 50;
}

async function motifIneligibilite(technicien) {
  if (!technicien.disponible) return "Le technicien est indisponible.";
  if (!technicien.location) return "Enregistrez votre position avant de continuer.";
  if (await Intervention.missionActiveDuTechnicien(technicien.id)) return "Vous avez déjà une mission active.";
  return null;
}

function preparerPriseEnCharge(technicienId) {
  const statut = "affectee";
  return {
    $set: { technicien: technicienId, statut },
    $push: { historique: { statut, acteur: technicienId, date: new Date() } }
  };
}

function attribuerIntervention(id, technicien, rayonKm) {
  const rayonTerrestreKm = 6378.1;
  return Intervention.findOneAndUpdate({
    _id: id,
    statut: "a_prendre_en_charge",
    location: { $geoWithin: { $centerSphere: [technicien.location.coordinates, rayonKm / rayonTerrestreKm] } }
  }, preparerPriseEnCharge(technicien.id), {
    returnDocument: "after",
    projection: { titre: 1, statut: 1, technicien: 1 },
    runValidators: true
  });
}

function appliquerTransition(mission, statut) {
  if (statut !== "en_cours" && statut !== "terminee") return null;

  const statutAttendu = statut === "en_cours" ? "affectee" : "en_cours";
  const date = new Date();
  const champs = { statut };
  if (statut === "terminee") champs.dateCloture = date;

  return Intervention.findOneAndUpdate({ ...mission, statut: statutAttendu }, {
    $set: champs,
    $push: { historique: { statut, acteur: mission.technicien, date } }
  }, {
    returnDocument: "after",
    projection: { titre: 1, statut: 1, dateCloture: 1 },
    runValidators: true
  });
}

async function enregistrerNote(filtre, texte, utilisateur) {
  const note = {
    _id: new Types.ObjectId(),
    texte,
    auteur: utilisateur.id,
    date: new Date()
  };
  const resultat = await Intervention.updateOne(
    { ...filtre, statut: { $ne: "terminee" } },
    { $push: { notes: note } },
    { runValidators: true }
  );

  if (!resultat.matchedCount) return null;
  return { ...note, auteur: { _id: utilisateur.id, nom: utilisateur.nom } };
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

module.exports = {
  preparerSignalement, trouverInterventionsProches, rayonValide,
  motifIneligibilite, preparerPriseEnCharge, attribuerIntervention, appliquerTransition, enregistrerNote
};

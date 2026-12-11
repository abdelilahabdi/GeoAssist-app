const mongoose = require("mongoose");
const Site = require("../models/Site");
const Secteur = require("../models/Secteur");
const Intervention = require("../models/Intervention");
const User = require("../models/User");
const { preparerSignalement, trouverInterventionsProches } = require("../services/interventionService");

async function creerIntervention(req, res) {
  const { site: siteId, titre, description } = req.body || {};
  const clientId = req.user.id;

  if (typeof siteId !== "string" || !/^[0-9a-f]{24}$/i.test(siteId)) {
    return res.status(400).json({ message: "Identifiant du site invalide." });
  }

  if (typeof titre !== "string" || !titre.trim() ||
      typeof description !== "string" || !description.trim()) {
    return res.status(400).json({ message: "Titre et description obligatoires." });
  }

  const resultat = await mongoose.connection.transaction(async (session) => {
    const site = await Site.findOne({ _id: siteId, client: clientId }).session(session);

    if (!site) {
      return { code: 404, corps: { message: "Site introuvable." } };
    }

    const secteurActif = await Secteur.exists({
      _id: site.secteur,
      actif: true
    }).session(session);

    if (!secteurActif) {
      return { code: 400, corps: { message: "Le secteur de ce site est inactif." } };
    }

    const donnees = preparerSignalement(site, clientId, titre, description);
    const demande = new Intervention(donnees);

    site.localisationFigee = true;
    await site.save({ session });
    await demande.save({ session });

    return { code: 201, corps: demande };
  });

  return res.status(resultat.code).json(resultat.corps);
}



async function listerMesInterventions(req, res) {
  const filtre = {};

  if (req.user.role === "client") {
    filtre.client = req.user.id;
  } else if (req.user.role === "technicien") {
    filtre.technicien = req.user.id;
  } else {
    return res.status(403).json({ message: "Accès refusé." });
  }



  const { statut, secteur } = req.query;

if (statut !== undefined) {
  const statutsAutorises = Intervention.schema.path("statut").enumValues;

  if (!statutsAutorises.includes(statut)) {
    return res.status(400).json({ message: "Statut invalide." });
  }

  filtre.statut = statut;
}

if (secteur !== undefined) {
  if (typeof secteur !== "string" || !/^[0-9a-f]{24}$/i.test(secteur)) {
    return res.status(400).json({ message: "Identifiant du secteur invalide." });
  }

  filtre.secteur = secteur;
}


  const interventions = await Intervention.find(filtre)
    .select("titre statut dateCreation site secteur")
    .populate("site", "nom")
    .populate("secteur", "libelle")
    .sort({ dateCreation: -1 });

  return res.json(interventions);
}



async function rechercherInterventionsProches(req, res) {
  const { rayon } = req.query;
  const rayonKm = Number(rayon);

  if (typeof rayon !== "string" || !Number.isFinite(rayonKm) || rayonKm < 0.1 || rayonKm > 50) {
    return res.status(400).json({ message: "Le rayon doit être un nombre entre 0.1 et 50 km." });
  }

  const technicien = await User.findById(req.user.id).select("disponible location").lean();
  if (!technicien) {
    return res.status(404).json({ message: "Technicien introuvable." });
  }
  if (!technicien.disponible) {
    return res.status(409).json({ message: "Le technicien est indisponible." });
  }
  if (!technicien.location) {
    return res.status(409).json({ message: "Enregistrez votre position avant la recherche." });
  }

  const missionActive = await Intervention.exists({
    technicien: technicien._id,
    statut: { $in: ["affectee", "en_cours"] }
  });
  if (missionActive) {
    return res.status(409).json({ message: "Vous avez déjà une mission active." });
  }

  const interventions = await trouverInterventionsProches(technicien.location, rayonKm);
  return res.json(interventions);
}

async function consulterIntervention(req, res) {
  const id = req.params.id;

  if (!/^[0-9a-f]{24}$/i.test(id)) {
    return res.status(400).json({ message: "Identifiant de l’intervention invalide." });
  }

  const filtre = { _id: id };

  if (req.user.role === "client") {
    filtre.client = req.user.id;
  } else if (req.user.role === "technicien") {
    filtre.technicien = req.user.id;
  } else {
    return res.status(403).json({ message: "Accès refusé." });
  }

  const intervention = await Intervention.findOne(filtre)
    .populate("site", "nom adresse")
    .populate("secteur", "libelle")
    .populate("historique.acteur", "nom");

  if (!intervention) {
    return res.status(404).json({ message: "Intervention introuvable." });
  }

  return res.json(intervention);
}



module.exports = { creerIntervention, listerMesInterventions, rechercherInterventionsProches, consulterIntervention };
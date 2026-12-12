const mongoose = require("mongoose");
const Site = require("../models/Site");
const Secteur = require("../models/Secteur");
const Intervention = require("../models/Intervention");
const {
  preparerSignalement, trouverInterventionsProches, rayonValide, motifIneligibilite, attribuerIntervention,
  appliquerTransition, enregistrerNote
} = require("../services/interventionService");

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



function filtreParticipant(utilisateur) {
  if (utilisateur.role === "client") return { client: utilisateur.id };
  if (utilisateur.role === "technicien") return { technicien: utilisateur.id };
  return null;
}

async function listerMesInterventions(req, res) {
  const filtre = filtreParticipant(req.user);
  if (!filtre) return res.status(403).json({ message: "Accès refusé." });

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

  if (typeof rayon !== "string" || !rayonValide(rayonKm)) {
    return res.status(400).json({ message: "Le rayon doit être un nombre entre 0.1 et 50 km." });
  }

  const technicien = req.user;
  const motif = await motifIneligibilite(technicien);
  if (motif) return res.status(409).json({ message: motif });

  const avecCarte = req.query.carte === "1";
  const interventions = await trouverInterventionsProches(technicien.location, rayonKm, avecCarte);
  return res.json(interventions);
}

async function prendreEnCharge(req, res) {
  const { id } = req.params;
  const rayon = req.body?.rayon;
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: "Identifiant de l'intervention invalide." });
  }
  if (!rayonValide(rayon)) {
    return res.status(400).json({ message: "Le rayon doit être un nombre entre 0.1 et 50 km." });
  }

  const motif = await motifIneligibilite(req.user);
  if (motif) return res.status(409).json({ message: motif });

  try {
    const intervention = await attribuerIntervention(id, req.user, rayon);
    if (intervention) return res.json(intervention);
  } catch (erreur) {
    if (erreur.code === 11000 && erreur.keyPattern?.technicien === 1) {
      return res.status(409).json({ message: "Vous avez déjà une mission active." });
    }
    throw erreur;
  }

  if (!await Intervention.exists({ _id: id })) {
    return res.status(404).json({ message: "Intervention introuvable." });
  }
  return res.status(409).json({ message: "Cette intervention est déjà prise ou hors du rayon de recherche." });
}

async function modifierStatut(req, res) {
  const { id } = req.params;
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: "Identifiant de l'intervention invalide." });
  }

  const mission = { _id: id, technicien: req.user.id };
  const intervention = await appliquerTransition(mission, req.body?.statut);
  if (intervention) return res.json(intervention);

  if (!await Intervention.exists(mission)) {
    return res.status(404).json({ message: "Mission introuvable." });
  }
  return res.status(409).json({ message: "Ce changement de statut est impossible pour cette mission." });
}

async function ajouterNote(req, res) {
  const { id } = req.params;
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: "Identifiant de l'intervention invalide." });
  }

  const participant = filtreParticipant(req.user);
  if (!participant) return res.status(404).json({ message: "Intervention introuvable." });
  const filtre = { _id: id, ...participant };
  const texte = typeof req.body?.texte === "string" ? req.body.texte.trim() : "";
  const texteValide = texte.length > 0 && [...texte].length <= 1000;
  if (texteValide) {
    const note = await enregistrerNote(filtre, texte, req.user);
    if (note) return res.status(201).json(note);
  }

  const intervention = await Intervention.findOne(filtre).select("statut").lean();
  if (intervention?.statut === "terminee") {
    return res.status(409).json({ message: "Cette intervention est terminée." });
  }
  if (intervention && !texteValide) {
    return res.status(400).json({ message: "La note doit contenir entre 1 et 1 000 caractères." });
  }
  return res.status(404).json({ message: "Intervention introuvable." });
}

async function consulterIntervention(req, res) {
  const id = req.params.id;

  if (!/^[0-9a-f]{24}$/i.test(id)) {
    return res.status(400).json({ message: "Identifiant de l’intervention invalide." });
  }

  const participant = filtreParticipant(req.user);
  if (!participant) return res.status(403).json({ message: "Accès refusé." });
  const filtre = { _id: id, ...participant };

  const intervention = await Intervention.findOne(filtre)
    .populate("site", "nom adresse")
    .populate("secteur", "libelle")
    .populate("historique.acteur", "nom")
    .populate("notes.auteur", "nom");

  if (!intervention) {
    return res.status(404).json({ message: "Intervention introuvable." });
  }

  return res.json(intervention);
}



module.exports = {
  creerIntervention, listerMesInterventions, rechercherInterventionsProches, consulterIntervention, prendreEnCharge,
  modifierStatut, ajouterNote
};

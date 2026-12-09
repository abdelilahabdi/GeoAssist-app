const Site = require("../models/Site");
const Secteur = require("../models/Secteur");

async function listerMesSites(req, res) {
  const sites = await Site.find({ client: req.user.id })
    .populate("secteur", "code libelle actif")
    .sort({ nom: 1 });

  res.json(sites);
}


async function creerSite(req, res) {
  const { nom, adresse, secteur, location } = req.body || {};

  if (typeof nom !== "string" || typeof adresse !== "string" ||
      !nom.trim() || !adresse.trim()) {
    return res.status(400).json({ message: "Nom et adresse obligatoires." });
  }

  if (typeof secteur !== "string" || !/^[0-9a-f]{24}$/i.test(secteur)) {
    return res.status(400).json({ message: "Identifiant du secteur invalide." });
  }

  const secteurActif = await Secteur.exists({ _id: secteur, actif: true });
  if (!secteurActif) {
    return res.status(400).json({ message: "Choisissez un secteur actif." });
  }

  const coords = location?.coordinates;
  if (location?.type !== "Point" || !Array.isArray(coords) ||
      !coords.every(Number.isFinite)) {
    return res.status(400).json({ message: "Point géographique invalide." });
  }

  try {
    const site = await Site.create({
      nom,
      adresse,
      secteur,
      location: { type: "Point", coordinates: coords },
      client: req.user.id
    });

    return res.status(201).json(site);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: "Données du site invalides." });
    }
    throw error;
  }
}

module.exports = { listerMesSites, creerSite };
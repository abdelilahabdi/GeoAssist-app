const mongoose = require("mongoose");
const Site = require("../models/Site");
const Secteur = require("../models/Secteur");
const Intervention = require("../models/Intervention");
const { preparerSignalement } = require("../services/interventionService");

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

module.exports = { creerIntervention };
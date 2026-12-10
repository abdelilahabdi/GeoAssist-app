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



async function modifierSite(req, res) {
  const id = req.params.id;

  if (!/^[0-9a-f]{24}$/i.test(id)) {
    return res.status(400).json({ message: "Identifiant du site invalide." });
  }

  const champs = Object.entries(req.body || {});
  if (champs.length === 0) {
    return res.status(400).json({ message: "Aucune modification reçue." });
  }

  const changements = {};

  for (const [champ, valeur] of champs) {

    if (champ === "location") {
  const coords = valeur?.coordinates;

  if (
    valeur?.type !== "Point" ||
    !Array.isArray(coords) ||
    coords.length !== 2 ||
    !coords.every(Number.isFinite)
  ) {
    return res.status(400).json({ message: "Point géographique invalide." });
  }

  const [longitude, latitude] = coords;

  if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
    return res.status(400).json({ message: "Coordonnées hors limites." });
  }

  changements.location = { type: "Point", coordinates: coords };
  continue;
}


        if (champ === "secteur") {
      if (typeof valeur !== "string" || !/^[0-9a-f]{24}$/i.test(valeur)) {
        return res.status(400).json({ message: "Identifiant du secteur invalide." });
      }

      const secteurActif = await Secteur.exists({ _id: valeur, actif: true });
      if (!secteurActif) {
        return res.status(400).json({ message: "Choisissez un secteur actif." });
      }

      changements.secteur = valeur;
      continue;
    }



    if (champ !== "nom" && champ !== "adresse") {
      return res.status(400).json({ message: "Champ non modifiable." });
    }

    if (typeof valeur !== "string" || !valeur.trim()) {
      return res.status(400).json({ message: "Le nom ou l’adresse est vide ou invalide." });
    }

    changements[champ] = valeur.trim();
  }


    const proprietaire = { _id: id, client: req.user.id };
  const filtre = { ...proprietaire };



  const modifieLocalisation =
  changements.secteur !== undefined || changements.location !== undefined;

if (modifieLocalisation) {
  filtre.localisationFigee = { $ne: true };
}


  const site = await Site.findOneAndUpdate(
    filtre,
    { $set: changements },
    { returnDocument: "after", runValidators: true }
  );

  
  if (!site) {
  if (modifieLocalisation && await Site.exists(proprietaire)) {
    return res.status(409).json({
      message: "Le secteur et la position sont figés après le premier signalement."
    });
  }

  return res.status(404).json({ message: "Site introuvable." });
}





  return res.json(site);
}

module.exports = { listerMesSites, creerSite, modifierSite };
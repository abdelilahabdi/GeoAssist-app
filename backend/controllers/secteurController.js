const Secteur = require("../models/Secteur");

async function listerSecteurs(req, res) {
  const actif = req.query.actif;
  const filtre = {};

  if (actif !== undefined) {
    if (actif !== "true" && actif !== "false") {
      return res.status(400).json({ message: "Le filtre actif doit être true ou false." });
    }

    filtre.actif = actif === "true";
  }

  const secteurs = await Secteur.find(filtre)
    .select("code libelle actif")
    .sort({ libelle: 1 });

  res.json(secteurs);
}

module.exports = listerSecteurs;
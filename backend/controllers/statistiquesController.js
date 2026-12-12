const calculerStatistiques = require("../services/statistiquesService");

// Une date seule commence à minuit UTC. Un horodatage précise son fuseau.
function lireBorne(valeur) {
  if (typeof valeur !== "string") return null;
  const format = /^(\d{4}-\d{2}-\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/;
  const parties = format.exec(valeur);
  if (!parties) return null;

  // Date peut transformer le 30 février en mars : vérifier le jour avant le décalage horaire.
  const jour = new Date(parties[1]);
  if (Number.isNaN(jour.getTime()) || jour.toISOString().slice(0, 10) !== parties[1]) return null;
  const borne = new Date(valeur);
  return Number.isNaN(borne.getTime()) ? null : borne;
}

async function statistiquesParSecteur(req, res) {
  const debut = lireBorne(req.query.debut);
  const fin = lireBorne(req.query.fin);
  if (!debut || !fin || fin <= debut) {
    return res.status(400).json({ message: "Choisissez une période valide avec une fin après le début." });
  }

  const statistiques = await calculerStatistiques(req.user.id, debut, fin);
  return res.json(statistiques);
}

module.exports = statistiquesParSecteur;

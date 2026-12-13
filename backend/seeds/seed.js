const Site = require("../models/Site");
const Intervention = require("../models/Intervention");
const { preparerSignalement } = require("../services/interventionService");
const seedUsers = require("./seedUsers");
const seedSecteurs = require("./seedSecteurs");
const { executerSeed, insererExemple } = require("./outilsSeed");
const demo = require("./demo.json");

function preparerSuivi(signalement, exemple, technicienId) {
  const apres = minutes => new Date(signalement.dateCreation.getTime() + minutes * 60000);
  const historique = [...signalement.historique];
  historique.push({ statut: "affectee", acteur: technicienId, date: apres(5) });
  if (exemple.statut !== "affectee") {
    historique.push({ statut: "en_cours", acteur: technicienId, date: apres(10) });
  }
  let dateCloture = null;
  if (exemple.statut === "terminee") {
    dateCloture = apres(exemple.dureeMinutes);
    historique.push({ statut: "terminee", acteur: technicienId, date: dateCloture });
  }
  return { ...signalement, statut: exemple.statut, technicien: technicienId, historique, dateCloture };
}

async function seedDemo() {
  const utilisateurs = await seedUsers();
  const secteurs = await seedSecteurs();
  await Intervention.init();

  const sites = {};
  const sitesSignales = new Set(Object.values(demo.interventions).map(exemple => exemple.site));
  for (const [cle, exemple] of Object.entries(demo.sites)) {
    sites[cle] = await insererExemple(Site, cle, {
      nom: exemple.nom,
      adresse: exemple.adresse,
      client: utilisateurs[exemple.client]._id,
      secteur: secteurs[exemple.secteur]._id,
      location: { type: "Point", coordinates: exemple.coordinates },
      localisationFigee: sitesSignales.has(cle)
    });
  }

  for (const [cle, exemple] of Object.entries(demo.interventions)) {
    const site = sites[exemple.site];
    const ouvert = preparerSignalement(site, site.client, exemple.titre, exemple.description, new Date(exemple.dateCreation));
    const donnees = exemple.technicien
      ? preparerSuivi(ouvert, exemple, utilisateurs[exemple.technicien]._id)
      : ouvert;
    try {
      await insererExemple(Intervention, cle, donnees);
    } catch (erreur) {
      if (erreur.code !== 11000 || erreur.keyPattern?.technicien !== 1) throw erreur;
      // Sur une base déjà utilisée, laisser ouverte la demande si le technicien est occupé.
      await insererExemple(Intervention, cle, ouvert);
    }
  }
  console.log("Données de démonstration prêtes.");
}

executerSeed(seedDemo);

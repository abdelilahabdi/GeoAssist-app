const Secteur = require("../models/Secteur");
const secteurs = require("./secteurs.json");
const { executerSeed, insererExemple } = require("./outilsSeed");

async function seedSecteurs() {
  await Secteur.init();
  const parCode = {};
  for (const secteur of secteurs) {
    parCode[secteur.code] = await insererExemple(Secteur, secteur.code, secteur, { code: secteur.code });
  }
  return parCode;
}

if (require.main === module) executerSeed(seedSecteurs);
module.exports = seedSecteurs;

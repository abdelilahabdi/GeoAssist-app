const mongoose = require("mongoose");
const { createHash } = require("node:crypto");

async function executerSeed(initialiser) {
  try {
    const uri = process.env.MONGODB_SEED_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/geoassist";
    await mongoose.connect(uri);
    await initialiser();
  } catch (erreur) {
    console.error(erreur.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

function insererExemple(modele, cle, donnees, cleExistante) {
  // La clé de démo reste stable même après une modification du nom ou du titre.
  const hex = createHash("sha256").update("geoassist-demo/" + modele.modelName + "/" + cle).digest("hex");
  const _id = new mongoose.Types.ObjectId(hex.slice(0, 24));
  // Les anciens seeds peuvent déjà avoir créé le compte ou le secteur avec un autre _id.
  const filtre = cleExistante ? { $or: [{ _id }, cleExistante] } : { _id };
  return modele.findOneAndUpdate(filtre, { $setOnInsert: { ...donnees, _id } }, {
    upsert: true,
    returnDocument: "after",
    runValidators: true
  });
}

module.exports = { executerSeed, insererExemple };

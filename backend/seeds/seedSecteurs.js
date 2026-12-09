const mongoose = require("mongoose");
const Secteur = require("../models/Secteur");
const secteurs = require("./secteurs.json");

async function seedSecteurs() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/geoassist");

    for (const secteur of secteurs) {
      await Secteur.updateOne(
        { code: secteur.code },
        { $setOnInsert: secteur },
        { upsert: true }
      );
    }

    const resultat = await Secteur.find({}, "code libelle actif -_id").lean();
    console.table(resultat);
  } finally {
    await mongoose.disconnect();
  }
}

seedSecteurs().catch(console.error);
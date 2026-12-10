const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function seedUsers() {
  const password = process.env.SEED_PASSWORD;

  if (!password) {
    throw new Error("SEED_PASSWORD is required");
  }

  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/geoassist");

        const comptes = [
      { nom: "Salma", email: "salma@example.com", role: "client" },
      { nom: "Meryem", email: "meryem@example.com", role: "client" },
      { nom: "Amine", email: "amine@example.com", role: "technicien" },
      { nom: "Yassine", email: "yassine@example.com", role: "technicien" }
    ];

    let nouveaux = 0;

    for (const compte of comptes) {
      const passwordHash = await bcrypt.hash(password, 12);

      const result = await User.updateOne(
        { email: compte.email },
        { $setOnInsert: { ...compte, passwordHash } },
        { upsert: true }
      );

      nouveaux += result.upsertedCount;
    }

    await User.updateMany(
  { role: "technicien", disponible: { $exists: false } },
  { $set: { disponible: false } }
);

    console.log("Nouveaux comptes :", nouveaux);

    
  } finally {
    await mongoose.disconnect();
  }
}

seedUsers().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
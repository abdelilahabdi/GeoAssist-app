const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { executerSeed, insererExemple } = require("./outilsSeed");

async function seedUsers() {
  const password = process.env.SEED_PASSWORD;
  if (!password) throw new Error("Renseignez SEED_PASSWORD dans backend/.env.");

  const comptes = [
    { cle: "salma", nom: "Salma", role: "client" },
    { cle: "meryem", nom: "Meryem", role: "client" },
    { cle: "amine", nom: "Amine", role: "technicien" },
    { cle: "yassine", nom: "Yassine", role: "technicien", point: [-7.637, 33.5875] },
    { cle: "nadia", nom: "Nadia", role: "technicien", point: [-7.643, 33.595] }
  ];

  await User.init();
  const utilisateurs = {};
  for (const { cle, nom, role, point } of comptes) {
    const email = cle + "@example.com";
    const donnees = { nom, role, email, passwordHash: await bcrypt.hash(password, 12) };
    if (role === "technicien") donnees.disponible = Boolean(point);
    if (point) {
      donnees.location = { type: "Point", coordinates: point };
      donnees.positionUpdatedAt = new Date("2026-12-01T08:00:00Z");
    }
    utilisateurs[cle] = await insererExemple(User, cle, donnees, { email });
  }
  return utilisateurs;
}

if (require.main === module) executerSeed(seedUsers);
module.exports = seedUsers;

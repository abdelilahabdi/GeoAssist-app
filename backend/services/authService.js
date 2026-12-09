const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function verifierIdentifiants(email, password) {
  if (typeof email !== "string" || typeof password !== "string") {
    return null;
  }

  const user = await User.findOne({
    email: email.trim().toLowerCase()
  }).select("+passwordHash");

  if (!user) {
    return null;
  }

  const correct = await bcrypt.compare(password, user.passwordHash);

  if (!correct) {
    return null;
  }

  return { id: user.id, nom: user.nom, role: user.role };
}

module.exports = verifierIdentifiants;
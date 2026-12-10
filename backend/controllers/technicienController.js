const User = require("../models/User");

async function modifierDisponibilite(req, res) {
  const disponible = req.body?.disponible;

  if (typeof disponible !== "boolean") {
    return res.status(400).json({ message: "Disponibilité invalide." });
  }

  const technicien = await User.findOneAndUpdate(
    { _id: req.user.id, role: "technicien" },
    { $set: { disponible } },
    { returnDocument: "after", runValidators: true }
  );

  if (!technicien) {
    return res.status(404).json({ message: "Technicien introuvable." });
  }

  return res.json({ disponible: technicien.disponible });
}

module.exports = { modifierDisponibilite };
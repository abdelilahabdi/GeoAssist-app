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



async function modifierPosition(req, res) {
  const point = req.body?.location;
  const coords = point?.coordinates;

  if (point?.type !== "Point" || !Array.isArray(coords)) {
    return res.status(400).json({ message: "Point géographique invalide." });
  }

  if (coords.length !== 2 || !coords.every(Number.isFinite)) {
    return res.status(400).json({ message: "Deux coordonnées numériques sont requises." });
  }

  const [longitude, latitude] = coords;

  if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
    return res.status(400).json({ message: "Coordonnées hors limites." });
  }

  const technicien = await User.findOneAndUpdate(
    { _id: req.user.id, role: "technicien" },
    {
      $set: {
        location: { type: "Point", coordinates: coords },
        positionUpdatedAt: new Date()
      }
    },
    { returnDocument: "after", runValidators: true }
  );

  if (!technicien) {
    return res.status(404).json({ message: "Technicien introuvable." });
  }

  return res.json({
    location: technicien.location,
    positionUpdatedAt: technicien.positionUpdatedAt
  });
}

module.exports = { modifierDisponibilite, modifierPosition };
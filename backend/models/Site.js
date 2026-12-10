const mongoose = require("mongoose");

function coordonneesValides(coords) {
  if (!Array.isArray(coords) || coords.length !== 2) {
    return false;
  }

  const [longitude, latitude] = coords;

  return (
    Number.isFinite(longitude) && longitude >= -180 && longitude <= 180 &&
    Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
  );
}

const pointSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["Point"],
    required: true
  },
  coordinates: {
    type: [Number],
    required: true,
    validate: {
      validator: coordonneesValides,
      message: "Coordonnées géographiques invalides."
    }
  }
}, { _id: false });


const siteSchema = new mongoose.Schema({
  nom: { type: String, required: true, trim: true },
  adresse: { type: String, required: true, trim: true },
  client: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  secteur: { type: mongoose.Schema.Types.ObjectId, ref: "Secteur", required: true },
  localisationFigee: { type: Boolean, default: false },
  location: { type: pointSchema, required: true }
});

module.exports = mongoose.model("Site", siteSchema);
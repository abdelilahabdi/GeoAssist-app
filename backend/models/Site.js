const mongoose = require("mongoose");
const pointSchema = require("./pointSchema");






const siteSchema = new mongoose.Schema({
  nom: { type: String, required: true, trim: true },
  adresse: { type: String, required: true, trim: true },
  client: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  secteur: { type: mongoose.Schema.Types.ObjectId, ref: "Secteur", required: true },
  localisationFigee: { type: Boolean, default: false },
  location: { type: pointSchema, required: true }
});

module.exports = mongoose.model("Site", siteSchema);
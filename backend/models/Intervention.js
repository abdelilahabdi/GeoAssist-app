const mongoose = require("mongoose");
const pointSchema = require("./pointSchema");

const ObjectId = mongoose.Schema.Types.ObjectId;
const statuts = ["a_prendre_en_charge", "affectee", "en_cours", "terminee"];

const evenementSchema = new mongoose.Schema({
  statut: { type: String, enum: statuts, required: true },
  acteur: { type: ObjectId, ref: "User", required: true },
  date: { type: Date, required: true }
}, { _id: false });

const noteSchema = new mongoose.Schema({
  texte: { type: String, required: true, trim: true, validate: valeur => [...valeur].length <= 1000 },
  auteur: { type: ObjectId, ref: "User", required: true },
  date: { type: Date, required: true }
});

const interventionSchema = new mongoose.Schema({
  titre: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  client: { type: ObjectId, ref: "User", required: true },
  site: { type: ObjectId, ref: "Site", required: true },
  secteur: { type: ObjectId, ref: "Secteur", required: true },
  location: { type: pointSchema, required: true },
  technicien: { type: ObjectId, ref: "User", default: null },
  statut: { type: String, enum: statuts, required: true },
  dateCreation: { type: Date, required: true },
  dateCloture: { type: Date, default: null },
  historique: [evenementSchema],
  notes: [noteSchema]
});

const statutsActifs = ["affectee", "en_cours"];

interventionSchema.index({ location: "2dsphere" });
interventionSchema.index({ technicien: 1 }, {
  name: "une_mission_active_par_technicien",
  unique: true,
  partialFilterExpression: { technicien: { $type: "objectId" }, statut: { $in: statutsActifs } }
});

interventionSchema.statics.missionActiveDuTechnicien = function (technicienId) {
  return this.exists({ technicien: technicienId, statut: { $in: statutsActifs } });
};

module.exports = mongoose.model("Intervention", interventionSchema);
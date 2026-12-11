const mongoose = require("mongoose");
const pointSchema = require("./pointSchema");


const userSchema = new mongoose.Schema({
  nom: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    unique: true
  },
  passwordHash: {
    type: String,
    required: true,
    select: false
  },
    role: {
    type: String,
    required: true,
    enum: ["client", "technicien"]
  },
  disponible: {
    type: Boolean
  },

  location: { type: pointSchema },
positionUpdatedAt: { type: Date }
});

module.exports = mongoose.model("User", userSchema);
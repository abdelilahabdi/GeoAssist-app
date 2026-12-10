const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const requireTechnicien = require("../middlewares/requireTechnicien");
const { modifierDisponibilite } = require("../controllers/technicienController");

const router = express.Router();

router.patch("/me/disponibilite", requireAuth, requireTechnicien, modifierDisponibilite);

module.exports = router;
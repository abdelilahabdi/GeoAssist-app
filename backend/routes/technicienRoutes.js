const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const requireTechnicien = require("../middlewares/requireTechnicien");
const { modifierDisponibilite , modifierPosition  } = require("../controllers/technicienController");

const router = express.Router();

router.patch("/me/disponibilite", requireAuth, requireTechnicien, modifierDisponibilite);
router.patch("/me/position", requireAuth, requireTechnicien, modifierPosition);


module.exports = router;
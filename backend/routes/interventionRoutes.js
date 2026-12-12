const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const requireClient = require("../middlewares/requireClient");
const requireTechnicien = require("../middlewares/requireTechnicien");
const {
  creerIntervention,
  listerMesInterventions,
  rechercherInterventionsProches,
  consulterIntervention,
  prendreEnCharge,
  modifierStatut,
  ajouterNote
} = require("../controllers/interventionController");

const router = express.Router();

router.get("/", requireAuth, listerMesInterventions);
router.post("/", requireAuth, requireClient, creerIntervention);
router.get("/proches", requireAuth, requireTechnicien, rechercherInterventionsProches);
router.get("/:id", requireAuth, consulterIntervention);
router.post("/:id/notes", requireAuth, ajouterNote);
router.patch("/:id/prise-en-charge", requireAuth, requireTechnicien, prendreEnCharge);
router.patch("/:id/statut", requireAuth, requireTechnicien, modifierStatut);


module.exports = router;
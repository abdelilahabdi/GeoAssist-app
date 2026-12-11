const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const requireClient = require("../middlewares/requireClient");
const requireTechnicien = require("../middlewares/requireTechnicien");
const {
  creerIntervention,
  listerMesInterventions,
  rechercherInterventionsProches,
  consulterIntervention
} = require("../controllers/interventionController");

const router = express.Router();

router.get("/", requireAuth, listerMesInterventions);
router.post("/", requireAuth, requireClient, creerIntervention);
router.get("/proches", requireAuth, requireTechnicien, rechercherInterventionsProches);
router.get("/:id", requireAuth, consulterIntervention);


module.exports = router;
const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const requireClient = require("../middlewares/requireClient");
const { creerIntervention , listerMesInterventions , consulterIntervention } = require("../controllers/interventionController");

const router = express.Router();

router.get("/", requireAuth, listerMesInterventions);
router.post("/", requireAuth, requireClient, creerIntervention);
router.get("/:id", requireAuth, consulterIntervention);


module.exports = router;
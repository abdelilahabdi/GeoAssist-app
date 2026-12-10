const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const requireClient = require("../middlewares/requireClient");
const { creerIntervention } = require("../controllers/interventionController");

const router = express.Router();

router.post("/", requireAuth, requireClient, creerIntervention);

module.exports = router;
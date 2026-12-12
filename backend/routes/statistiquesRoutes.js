const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const requireClient = require("../middlewares/requireClient");
const statistiquesParSecteur = require("../controllers/statistiquesController");

const router = express.Router();

router.get("/secteurs", requireAuth, requireClient, statistiquesParSecteur);

module.exports = router;

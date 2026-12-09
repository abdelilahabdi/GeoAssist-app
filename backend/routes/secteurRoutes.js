const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const requireClient = require("../middlewares/requireClient");
const listerSecteurs = require("../controllers/secteurController");

const router = express.Router();

router.get("/", requireAuth, requireClient, listerSecteurs);

module.exports = router;
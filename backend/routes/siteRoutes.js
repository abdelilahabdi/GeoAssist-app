const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const requireClient = require("../middlewares/requireClient");
const { listerMesSites , creerSite  } = require("../controllers/siteController");

const router = express.Router();

router.get("/", requireAuth, requireClient, listerMesSites);
router.post("/", requireAuth, requireClient, creerSite);


module.exports = router;
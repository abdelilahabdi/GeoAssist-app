const express = require("express") ;
const mongoose = require("mongoose") ;
const Intervention = require("./models/Intervention");
const login = require("./controllers/authController");
const requireAuth = require("./middlewares/requireAuth");
const gestionErreurs = require("./middlewares/gestionErreurs");
const secteurRoutes = require("./routes/secteurRoutes");
const siteRoutes = require("./routes/siteRoutes");
const interventionRoutes = require("./routes/interventionRoutes");
const technicienRoutes = require("./routes/technicienRoutes");
const statistiquesRoutes = require("./routes/statistiquesRoutes");

const app = express() ;


app.use(express.json());

app.use("/api/secteurs", secteurRoutes);

app.use("/api/sites", siteRoutes);

app.use("/api/interventions", interventionRoutes);
app.use("/api/techniciens", technicienRoutes);
app.use("/api/statistiques", statistiquesRoutes);
app.post("/api/auth/login", login);

app.get("/api/auth/me", requireAuth, (req,res) => {
    res.json(req.user);
});

app.get("/", (req,res) => {
    res.json({ message : "welcome en GeoAssist"});
}) ;

app.use("/api", (req, res) => {
    res.status(404).json({ message: "Route API introuvable." });
});
app.use(gestionErreurs);

async function startServer () {
    try {
        await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/geoassist");
        await Intervention.init();
        console.log("MongoDB connected");
    

app.listen(3000 , () => {
    console.log("GeoAssist is running on port 3000");
}) ;
} catch (error) {
    console.error(error.message);
    await mongoose.disconnect();
    process.exitCode = 1;
}

}

startServer() ;
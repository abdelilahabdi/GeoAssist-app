const { before, after, test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const Intervention = require("../models/Intervention");
const routes = require("../routes/interventionRoutes");
const { preparerSignalement } = require("../services/interventionService");

const baseTest = "geoassist_us09_test_" + randomUUID().replaceAll("-", "");
const origine = { type: "Point", coordinates: [-7.5898, 33.5731] };
let serveur;
let url;

before(async () => {
  const uri = process.env.MONGODB_TEST_URI || "mongodb://127.0.0.1:27017";
  await mongoose.connect(uri, { dbName: baseTest, serverSelectionTimeoutMS: 5000 });
  await Intervention.init();
  process.env.JWT_SECRET = randomUUID();
  const app = express();
  app.use(express.json());
  app.use("/api/interventions", routes);
  serveur = app.listen(0, "127.0.0.1");
  await once(serveur, "listening");
  url = "http://127.0.0.1:" + serveur.address().port + "/api/interventions";
});

after(async () => {
  if (serveur) await new Promise(resolve => serveur.close(resolve));
  try {
    if (mongoose.connection.name === baseTest && mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
    }
  } finally {
    await mongoose.disconnect();
  }
});

function creerTechnicien() {
  return User.create({
    nom: "Technicien", email: randomUUID() + "@example.test", passwordHash: "test",
    role: "technicien", disponible: true, location: origine
  });
}

function creerDemande(titre, location = origine) {
  const site = { _id: new mongoose.Types.ObjectId(), secteur: new mongoose.Types.ObjectId(), location };
  return Intervention.create(preparerSignalement(site, new mongoose.Types.ObjectId(), titre, "Test"));
}

function prendre(technicien, id, rayon = 5) {
  const token = jwt.sign({ sub: technicien.id }, process.env.JWT_SECRET, { expiresIn: "5m" });
  return fetch(url + "/" + id + "/prise-en-charge", {
    method: "PATCH",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ rayon })
  });
}

function verifierHistorique(demande, technicien) {
  assert.equal(demande.statut, "affectee");
  assert.equal(demande.technicien.toString(), technicien.id);
  assert.deepEqual(demande.historique.map(e => e.statut), ["a_prendre_en_charge", "affectee"]);
  assert.equal(demande.historique[1].acteur.toString(), technicien.id);
  assert.ok(demande.historique[1].date instanceof Date);
}

test("deux techniciens sur une intervention : 200 et 409, une seule affectation", async () => {
  const techniciens = await Promise.all([creerTechnicien(), creerTechnicien()]);
  const demande = await creerDemande("Pompe");
  const reponses = await Promise.all(techniciens.map(technicien => prendre(technicien, demande.id)));
  assert.deepEqual(reponses.map(r => r.status).sort(), [200, 409]);
  const gagnant = techniciens[reponses.findIndex(r => r.status === 200)];
  verifierHistorique(await Intervention.findById(demande.id), gagnant);
});

test("un technicien sur deux interventions : 200 et 409, la seconde reste ouverte", async () => {
  const technicien = await creerTechnicien();
  const demandes = await Promise.all([creerDemande("Climatisation"), creerDemande("Ventilation")]);
  const reponses = await Promise.all(demandes.map(demande => prendre(technicien, demande.id)));
  assert.deepEqual(reponses.map(r => r.status).sort(), [200, 409]);
  const gagne = reponses.findIndex(r => r.status === 200);
  verifierHistorique(await Intervention.findById(demandes[gagne].id), technicien);
  const ouverte = await Intervention.findById(demandes[1 - gagne].id);
  assert.equal(ouverte.statut, "a_prendre_en_charge");
  assert.equal(ouverte.technicien, null);
  assert.deepEqual(ouverte.historique.map(e => e.statut), ["a_prendre_en_charge"]);
});

test("la prise vérifie le rayon, le dernier point enregistré et l'ID demandé", async () => {
  const technicien = await creerTechnicien();
  const loin = { type: "Point", coordinates: [-6.84, 34.02] };
  const cible = await creerDemande("Intervention demandée", loin);
  await creerDemande("Intervention voisine");
  for (const rayon of [null, "5", 0.09, 50.01]) {
    assert.equal((await prendre(technicien, cible.id, rayon)).status, 400);
  }
  assert.equal((await prendre(technicien, cible.id, 50)).status, 409);
  await User.updateOne({ _id: technicien._id }, { $unset: { location: 1 } });
  assert.equal((await prendre(technicien, cible.id)).status, 409);
  await User.updateOne({ _id: technicien._id }, { location: loin });
  const succes = await prendre(technicien, cible.id, 0.1);
  assert.equal(succes.status, 200);
  assert.equal((await succes.json())._id, cible.id);
  verifierHistorique(await Intervention.findById(cible.id), technicien);
});

test("MongoDB interdit une deuxième mission active et libère le technicien à la clôture", async () => {
  const technicien = await creerTechnicien();
  const premiere = await creerDemande("Mission active");
  const suivante = await creerDemande("Mission suivante");
  assert.equal((await prendre(technicien, premiere.id)).status, 200);
  for (const statut of ["affectee", "en_cours"]) {
    await Intervention.updateOne({ _id: premiere._id }, { statut });
    await assert.rejects(
      Intervention.updateOne({ _id: suivante._id }, { statut: "affectee", technicien: technicien._id }).exec(),
      { code: 11000, keyPattern: { technicien: 1 } }
    );
  }
  await Intervention.updateOne({ _id: premiere._id }, { statut: "terminee" });
  assert.equal((await prendre(technicien, suivante.id)).status, 200);
  verifierHistorique(await Intervention.findById(suivante.id), technicien);
});

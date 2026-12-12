const { before, after, test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Intervention = require("../models/Intervention");
const Secteur = require("../models/Secteur");
const User = require("../models/User");
const routes = require("../routes/statistiquesRoutes");

const baseTest = "geoassist_stats_test_" + randomUUID().replaceAll("-", "");
const periode = { debut: "2026-12-31", fin: "2027-01-01" };
let serveur, url, meryem, autreClient, technicien;

function compte(nom, role) {
  return User.create({ nom, role, email: nom + "@example.test", passwordHash: "test" });
}

function signalement(client, secteur, creation, minutes) {
  const dateCreation = new Date(creation);
  return {
    client: client._id, secteur: secteur._id, site: new mongoose.Types.ObjectId(),
    titre: "Panne", description: "Test", location: { type: "Point", coordinates: [-7.58, 33.57] },
    dateCreation,
    statut: minutes === undefined ? "a_prendre_en_charge" : "terminee",
    dateCloture: minutes === undefined ? null : new Date(dateCreation.getTime() + minutes * 60000)
  };
}

before(async () => {
  const uri = process.env.MONGODB_TEST_URI || "mongodb://127.0.0.1:27017";
  await mongoose.connect(uri, { dbName: baseTest, serverSelectionTimeoutMS: 5000 });
  process.env.JWT_SECRET = randomUUID();
  [meryem, autreClient, technicien] = await Promise.all([
    compte("Meryem", "client"), compte("Salma", "client"), compte("Amine", "technicien")
  ]);
  const [centre, ancien, nord] = await Secteur.create([
    { code: "C", libelle: "Centre" }, { code: "A", libelle: "Ancien", actif: false },
    { code: "N", libelle: "Nord" }
  ]);
  await Intervention.insertMany([
    signalement(meryem, centre, "2026-12-31T00:00:00Z", 30),
    signalement(meryem, centre, "2026-12-31T23:59:59.999Z", 90),
    signalement(meryem, centre, "2026-12-31T12:00:00Z"),
    signalement(meryem, ancien, "2026-12-31T12:00:00Z", 15),
    signalement(meryem, nord, "2026-12-31T12:00:00Z"),
    signalement(autreClient, centre, "2026-12-31T12:00:00Z", 240),
    signalement(meryem, centre, "2026-12-30T23:59:59.999Z", 120),
    signalement(meryem, centre, "2027-01-01T00:00:00Z", 300)
  ]);
  const app = express();
  app.use("/api/statistiques", routes);
  serveur = app.listen(0, "127.0.0.1");
  await once(serveur, "listening");
  url = "http://127.0.0.1:" + serveur.address().port + "/api/statistiques/secteurs";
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

function obtenir(utilisateur, params) {
  const headers = {};
  if (utilisateur) headers.Authorization = "Bearer " + jwt.sign({ sub: utilisateur.id }, process.env.JWT_SECRET);
  return fetch(url + "?" + new URLSearchParams(params), { headers });
}

test("agrège les signalements du client, inclut le secteur inactif et ignore les ouverts dans la moyenne", async () => {
  const reponse = await obtenir(meryem, { ...periode, client: autreClient.id });
  assert.equal(reponse.status, 200);
  assert.deepEqual(await reponse.json(), [
    { secteur: "Ancien", total: 1, terminees: 1, delaiMoyenMinutes: 15 },
    { secteur: "Centre", total: 3, terminees: 2, delaiMoyenMinutes: 60 },
    { secteur: "Nord", total: 1, terminees: 0, delaiMoyenMinutes: null }
  ]);

  const autres = await obtenir(autreClient, periode);
  assert.deepEqual(await autres.json(), [{ secteur: "Centre", total: 1, terminees: 1, delaiMoyenMinutes: 240 }]);
  const vide = await obtenir(meryem, { debut: "2026-01-01", fin: "2026-02-01" });
  assert.equal(vide.status, 200);
  assert.deepEqual(await vide.json(), []);
});

test("compare les instants, début inclus et fin exclue, même avec un décalage horaire", async () => {
  const reponse = await obtenir(meryem, { debut: "2026-12-31T01:00:00+01:00", fin: "2026-12-31T12:00:00Z" });
  assert.equal(reponse.status, 200);
  assert.deepEqual(await reponse.json(), [{ secteur: "Centre", total: 1, terminees: 1, delaiMoyenMinutes: 30 }]);
});

test("refuse un accès sans session ou technicien et les bornes absentes, invalides, égales ou inversées", async () => {
  assert.equal((await obtenir(null, periode)).status, 401);
  assert.equal((await obtenir(technicien, periode)).status, 403);
  for (const params of [
    { debut: periode.debut }, { fin: periode.fin }, { ...periode, debut: "pas-une-date" },
    { ...periode, debut: "2026-02-30" }, { ...periode, fin: "2027-01-01T10:61:00Z" },
    { ...periode, fin: periode.debut }, { debut: periode.fin, fin: periode.debut }
  ]) {
    assert.equal((await obtenir(meryem, params)).status, 400, JSON.stringify(params));
  }
});

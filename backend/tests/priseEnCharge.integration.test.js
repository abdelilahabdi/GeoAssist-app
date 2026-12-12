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

function creerCompte(nom, role) {
  return User.create({
    nom, email: randomUUID() + "@example.test", passwordHash: "test",
    role, disponible: true, location: origine
  });
}

function creerTechnicien() {
  return creerCompte("Technicien", "technicien");
}

function creerDemande(titre, location = origine, clientId = new mongoose.Types.ObjectId()) {
  const site = { _id: new mongoose.Types.ObjectId(), secteur: new mongoose.Types.ObjectId(), location };
  return Intervention.create(preparerSignalement(site, clientId, titre, "Test"));
}

function appeler(utilisateur, methode, chemin, donnees) {
  const token = jwt.sign({ sub: utilisateur.id }, process.env.JWT_SECRET, { expiresIn: "5m" });
  return fetch(url + chemin, {
    method: methode,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(donnees)
  });
}

function modifier(technicien, chemin, donnees) {
  return appeler(technicien, "PATCH", chemin, donnees);
}

function prendre(technicien, id, rayon = 5) {
  return modifier(technicien, "/" + id + "/prise-en-charge", { rayon });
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

test("seul le technicien affecté avance la mission, une fois par étape, même indisponible", async () => {
  const amine = await creerTechnicien();
  const autre = await creerTechnicien();
  const mission = await creerDemande("Pompe à réparer");
  const changer = (acteur, statut) => modifier(acteur, "/" + mission.id + "/statut", { statut });
  assert.equal((await prendre(amine, mission.id)).status, 200);
  await User.updateOne({ _id: amine._id }, { disponible: false });

  assert.equal((await changer(autre, "en_cours")).status, 404);
  assert.equal((await changer(amine, "terminee")).status, 409);
  assert.equal((await changer(amine, "affectee")).status, 409);
  const affectee = await Intervention.findById(mission.id);
  verifierHistorique(affectee, amine);
  assert.equal(affectee.dateCloture, null);

  for (const statut of ["en_cours", "terminee"]) {
    const reponses = await Promise.all([changer(amine, statut), changer(amine, statut)]);
    assert.deepEqual(reponses.map(r => r.status).sort(), [200, 409]);
    const succes = await reponses.find(r => r.ok).json();
    assert.equal(succes.statut, statut);
    if (statut === "en_cours") assert.equal(succes.dateCloture, null);
  }
  assert.equal((await changer(amine, "en_cours")).status, 409);

  const terminee = await Intervention.findById(mission.id);
  assert.deepEqual(terminee.historique.map(e => e.statut), ["a_prendre_en_charge", "affectee", "en_cours", "terminee"]);
  for (const evenement of terminee.historique.slice(-2)) {
    assert.equal(evenement.acteur.toString(), amine.id);
    assert.ok(evenement.date instanceof Date);
  }
  assert.equal(terminee.dateCloture.getTime(), terminee.historique.at(-1).date.getTime());
  assert.equal(terminee.technicien.toString(), amine.id);
  assert.equal(await Intervention.missionActiveDuTechnicien(amine.id), null);
  assert.equal((await User.findById(amine.id)).disponible, false);
});

test("les participants ajoutent des notes datées, y compris sur une ancienne intervention", async () => {
  const [meryem, amine, autreClient, autreTechnicien] = await Promise.all([
    creerCompte("Meryem", "client"), creerCompte("Amine", "technicien"),
    creerCompte("Autre client", "client"), creerTechnicien()
  ]);
  const demande = await creerDemande("Pompe", origine, meryem._id);
  await Intervention.collection.updateOne({ _id: demande._id }, { $unset: { notes: "" } });
  const chemin = "/" + demande.id;
  const noter = (acteur, body) => appeler(acteur, "POST", chemin + "/notes", body);
  const detail = async acteur => {
    const reponse = await appeler(acteur, "GET", chemin);
    assert.equal(reponse.status, 200);
    return reponse.json();
  };

  assert.deepEqual((await detail(meryem)).notes, []);
  assert.equal((await noter(amine, { texte: "Pas encore affecté" })).status, 404);
  for (const texte of ["", "  \n  ", 42, null, {}, "a".repeat(1001)]) {
    assert.equal((await noter(meryem, { texte })).status, 400);
  }
  const reponse = await noter(meryem, { texte: " x ", auteur: amine.id, date: "2000-01-01" });
  assert.equal(reponse.status, 201);
  const premiere = await reponse.json();
  assert.equal(premiere.texte, "x");
  assert.deepEqual(premiere.auteur, { _id: meryem.id, nom: "Meryem" });
  assert.ok(Date.parse(premiere.date) >= demande.dateCreation.getTime());

  assert.equal((await prendre(amine, demande.id)).status, 200);
  const avant = await detail(amine);
  const limite = "🔧".repeat(1000);
  const ajouts = await Promise.all([
    noter(amine, { texte: " " + limite + " " }), noter(meryem, { texte: "Accès confirmé" })
  ]);
  assert.deepEqual(ajouts.map(r => r.status), [201, 201]);
  for (const acteur of [autreClient, autreTechnicien]) {
    assert.equal((await noter(acteur, { texte: "Note privée" })).status, 404);
    assert.equal((await noter(acteur, { texte: "" })).status, 404);
    assert.equal((await appeler(acteur, "GET", chemin)).status, 404);
  }
  const apres = await detail(meryem);
  assert.equal(apres.statut, avant.statut);
  assert.deepEqual(apres.historique, avant.historique);
  assert.equal(apres.notes.length, 3);
  assert.deepEqual(apres.notes[0], premiere);
  assert.equal(apres.notes.find(n => n.texte === limite).auteur.nom, "Amine");
  assert.deepEqual((await detail(amine)).notes, apres.notes);
});

test("une note en concurrence avec la clôture est ajoutée avant celle-ci ou refusée", async () => {
  const meryem = await creerCompte("Meryem", "client");
  const amine = await creerTechnicien();
  const mission = await creerDemande("Ventilation", origine, meryem._id);
  const chemin = "/" + mission.id;
  const noter = acteur => appeler(acteur, "POST", chemin + "/notes", { texte: "Observation" });
  assert.equal((await prendre(amine, mission.id)).status, 200);
  assert.equal((await modifier(amine, chemin + "/statut", { statut: "en_cours" })).status, 200);
  assert.equal((await noter(amine)).status, 201);
  const [note, cloture] = await Promise.all([
    noter(meryem), modifier(amine, chemin + "/statut", { statut: "terminee" })
  ]);
  assert.equal(cloture.status, 200);
  assert.ok([201, 409].includes(note.status));
  for (const acteur of [meryem, amine]) assert.equal((await noter(acteur)).status, 409);
  assert.equal((await noter(await creerTechnicien())).status, 404);
  const finale = await Intervention.findById(mission.id);
  assert.equal(finale.statut, "terminee");
  assert.equal(finale.notes.length, note.status === 201 ? 2 : 1);
  assert.deepEqual(finale.historique.map(e => e.statut), ["a_prendre_en_charge", "affectee", "en_cours", "terminee"]);
});

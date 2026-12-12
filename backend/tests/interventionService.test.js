const { test } = require("node:test");
const assert = require("node:assert/strict");
const Intervention = require("../models/Intervention");
const { preparerPriseEnCharge } = require("../services/interventionService");
const { prendreEnCharge, modifierStatut } = require("../controllers/interventionController");

test("la prise en charge prépare le statut, le technicien et un événement daté dans la même mise à jour", () => {
  const technicienId = "65aa00000000000000000001";
  const debut = Date.now();
  const modification = preparerPriseEnCharge(technicienId);

  assert.deepEqual(modification.$set, { technicien: technicienId, statut: "affectee" });
  const evenement = modification.$push.historique;
  assert.equal(evenement.statut, "affectee");
  assert.equal(evenement.acteur, technicienId);
  assert.ok(evenement.date instanceof Date);
  assert.ok(evenement.date.getTime() >= debut && evenement.date.getTime() <= Date.now());
});

test("un technicien indisponible ou déjà occupé reçoit un refus avant toute écriture", async (t) => {
  const missionActive = t.mock.method(Intervention, "missionActiveDuTechnicien", async () => true);
  const ecrire = t.mock.method(Intervention, "findOneAndUpdate", () => assert.fail("Écriture inattendue"));
  for (const disponible of [false, true]) {
    const req = {
      params: { id: "65aa00000000000000000002" }, body: { rayon: 5 },
      user: { id: "65aa00000000000000000001", disponible, location: { type: "Point", coordinates: [0, 0] } }
    };
    const res = {
      status(code) { this.statusCode = code; return this; },
      json(corps) { this.corps = corps; }
    };
    await prendreEnCharge(req, res);
    assert.equal(res.statusCode, 409);
    assert.match(res.corps.message, disponible ? /mission active/ : /indisponible/);
  }
  assert.equal(missionActive.mock.callCount(), 1);
  assert.equal(ecrire.mock.callCount(), 0);
});

test("Amine ne peut pas terminer sa mission encore affectée", async (t) => {
  const mission = {
    _id: "65aa00000000000000000002",
    technicien: "65aa00000000000000000001",
    statut: "affectee"
  };
  const correspond = filtre => Object.entries(filtre).every(([champ, valeur]) => mission[champ] === valeur);
  const ecriture = t.mock.method(Intervention, "findOneAndUpdate", async filtre => correspond(filtre) ? mission : null);
  t.mock.method(Intervention, "exists", async filtre => correspond(filtre));
  const req = { params: { id: mission._id }, user: { id: mission.technicien }, body: { statut: "terminee" } };
  const res = {
    status(code) { this.statusCode = code; return this; },
    json(corps) { this.corps = corps; }
  };

  await modifierStatut(req, res);
  assert.equal(res.statusCode, 409);
  assert.deepEqual(ecriture.mock.calls[0].arguments[0], { ...mission, statut: "en_cours" });
});

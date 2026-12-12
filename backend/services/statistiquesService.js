const { Types } = require("mongoose");
const Intervention = require("../models/Intervention");
const Secteur = require("../models/Secteur");

function calculerStatistiques(clientId, debut, fin) {
  const terminee = { $eq: ["$statut", "terminee"] };
  const delaiMinutes = { $divide: [{ $subtract: ["$dateCloture", "$dateCreation"] }, 60000] };

  return Intervention.aggregate([
    { $match: { client: new Types.ObjectId(clientId), dateCreation: { $gte: debut, $lt: fin } } },
    {
      $group: {
        _id: "$secteur",
        total: { $sum: 1 },
        terminees: { $sum: { $cond: [terminee, 1, 0] } },
        delaiMoyenMinutes: { $avg: { $cond: [terminee, delaiMinutes, null] } }
      }
    },
    {
      $lookup: {
        from: Secteur.collection.name,
        localField: "_id",
        foreignField: "_id",
        as: "secteur"
      }
    },
    { $unwind: "$secteur" },
    { $sort: { "secteur.libelle": 1, _id: 1 } },
    { $project: { _id: 0, secteur: "$secteur.libelle", total: 1, terminees: 1, delaiMoyenMinutes: 1 } }
  ]);
}

module.exports = calculerStatistiques;

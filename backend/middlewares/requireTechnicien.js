function requireTechnicien(req, res, next) {
  if (req.user.role !== "technicien") {
    return res.status(403).json({ message: "Accès réservé aux techniciens." });
  }

  next();
}

module.exports = requireTechnicien;
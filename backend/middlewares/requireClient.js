function requireClient(req, res, next) {
  if (req.user.role !== "client") {
    return res.status(403).json({ message: "Accès réservé aux clients." });
  }

  next();
}

module.exports = requireClient;
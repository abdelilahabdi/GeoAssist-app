function gestionErreurs(erreur, req, res, next) {
  if (res.headersSent) return next(erreur);

  if (Number.isInteger(erreur.status) && erreur.status >= 400 && erreur.status < 500) {
    const message = erreur.type === "entity.parse.failed"
      ? "Le corps de la requête contient un JSON invalide."
      : "Requête invalide.";
    return res.status(erreur.status).json({ message });
  }

  console.error(erreur);
  return res.status(500).json({ message: "Erreur interne du serveur." });
}

module.exports = gestionErreurs;

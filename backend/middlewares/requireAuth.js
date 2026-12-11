const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function requireAuth(req, res, next) {
  const authorization = req.get("Authorization") || "";
  const [type, token] = authorization.split(" ");

  if (type.toLowerCase() !== "bearer" || !token) {
    return res.status(401).json({ message: "Connexion requise" });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"]
    });
  } catch {
    return res.status(401).json({ message: "Session invalide ou expirée" });
  }

  const user = await User.findById(payload.sub).select("nom email role disponible location");

  if (!user) {
    return res.status(401).json({ message: "Connexion requise" });
  }

  req.user = { id: user.id, nom: user.nom, email: user.email, role: user.role };

  if (user.role === "technicien") {
    req.user.disponible = user.disponible === true;
    req.user.location = user.location?.toObject() ?? null;
  }

  next();
}

module.exports = requireAuth;
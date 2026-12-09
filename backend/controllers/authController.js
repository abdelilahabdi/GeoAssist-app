const jwt = require("jsonwebtoken");
const verifierIdentifiants = require("../services/authService");

async function login(req, res) {
  const { email, password } = req.body || {};

  if (typeof email !== "string" || !email.trim() ||
      typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Email et mot de passe requis" });
  }

  const user = await verifierIdentifiants(email, password);

  if (!user) {
    return res.status(401).json({ message: "Identifiants incorrects" });
  }

  const token = jwt.sign(
    { sub: user.id },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  return res.json({ token, user });
}

module.exports = login;
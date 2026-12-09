const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function seedUsers() {
  const password = process.env.SEED_PASSWORD;

  if (!password) {
    throw new Error("SEED_PASSWORD is required");
  }

  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/geoassist");

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await User.updateOne(
      { email: "salma@example.com" },
      {
        $setOnInsert: {
          nom: "Salma",
          email: "salma@example.com",
          passwordHash: passwordHash,
          role: "client"
        }
      },
      { upsert: true }
    );

    console.log("Nouveaux comptes :", result.upsertedCount);
  } finally {
    await mongoose.disconnect();
  }
}

seedUsers().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
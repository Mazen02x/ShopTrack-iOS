const express = require("express");
const crypto = require("crypto");

const app = express();
app.use(express.json()); // parse JSON request bodies into req.body

// ----- In-memory "database" (resets when the server restarts) -----
const seedProducts = [
  { id: 1, name: "Wireless Headphones", priceCents: 7999, description: "Noise-cancelling over-ear headphones.", imageName: "headphones", stock: 15 },
  { id: 2, name: "Running Shoes", priceCents: 11950, description: "Lightweight shoes for daily runs.", imageName: "shoe", stock: 8 },
  { id: 3, name: "iPhone Case", priceCents: 1999, description: "Shockproof clear case with raised edges.", imageName: "iphone", stock: 40 },
  { id: 4, name: "Smart Watch", priceCents: 24999, description: "Fitness tracking, heart rate and GPS.", imageName: "applewatch", stock: 5 },
  { id: 5, name: "USB-C Cable", priceCents: 99, description: "1 meter braided charging cable.", imageName: "cable.connector", stock: 100 },
  { id: 6, name: "Bluetooth Speaker", priceCents: 4950, description: "Waterproof portable speaker.", imageName: "hifispeaker", stock: 12 },
  { id: 7, name: "Laptop Backpack", priceCents: 5999, description: "Fits laptops up to 16 inches.", imageName: "backpack", stock: 0 },
  { id: 8, name: "Coffee Mug", priceCents: 1250, description: "Ceramic mug, 350 ml.", imageName: "mug", stock: 30 },
  { id: 9, name: "Desk Lamp", priceCents: 3499, description: "LED lamp with adjustable brightness.", imageName: "lamp.desk", stock: 7 },
  { id: 10, name: "Yoga Mat", priceCents: 2999, description: "Non-slip mat, 6 mm thick.", imageName: "figure.yoga", stock: 20 },
];

let users = [];      // { id, name, email, password }
let tokens = {};     // token -> userId
let orders = [];     // { id, userId, items, totalCents, createdAt }
let products = structuredClone(seedProducts);

// ----- Health check -----
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// ----- Register -----
app.post("/auth/register", (req, res) => {
  const { name, email, password } = req.body ?? {};

  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email and password are required" });
  }
  if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Name, email and password must be text" });
  }
  if (name.trim().length < 1 || name.trim().length > 50) {
    return res.status(400).json({ error: "Name must be 1-50 characters" });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: "Invalid email format" });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ error: "Email already registered" });
  }

  const user = { id: users.length + 1, name, email, password };
  users.push(user);

  const token = crypto.randomUUID();
  tokens[token] = user.id;

  res.status(201).json({ token, user: publicUser(user) });
});

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Never send the password back to the client
function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

// ----- Auth middleware: protects routes that need a logged-in user -----
function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? "";
  const token = header.replace("Bearer ", "");
  const userId = tokens[token];
  if (!userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  req.user = users.find(u => u.id === userId);
  next();
}

// ----- Login -----
app.post("/auth/login", (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Email and password must be text" });
  }

  // Same message for unknown email and wrong password, so registered emails can't be discovered
  const user = users.find(
    u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = crypto.randomUUID();
  tokens[token] = user.id;

  res.json({ token, user: publicUser(user) });
});

// TODO: products, profile, orders and test reset endpoints go here

app.listen(3000, () => {
  console.log("ShopTrack API running on http://localhost:3000");
});
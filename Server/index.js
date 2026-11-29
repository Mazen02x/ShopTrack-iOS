const express = require("express");
const crypto = require("crypto");

const app = express();
app.use(express.json()); // parse JSON request bodies into req.body

// ----- In-memory "database" (resets when the server restarts) -----
const seedProducts = [
  { id: 1, name: "Wireless Headphones", priceCents: 7999, description: "Noise-cancelling over-ear headphones.", imageName: "headphones", stock: 15 },
  { id: 2, name: "Running Shoes", priceCents: 11950, description: "Lightweight shoes for daily runs.", imageName: "shoe", stock: 8 },
  // TODO: add at least 8 more products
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
  // TODO: validate email format, password length >= 8, name length 1-50

  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ error: "Email already registered" });
  }

  const user = { id: users.length + 1, name, email, password };
  users.push(user);

  const token = crypto.randomUUID();
  tokens[token] = user.id;

  res.status(201).json({ token, user: publicUser(user) });
});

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

// TODO: your endpoints go here

app.listen(3000, () => {
  console.log("ShopTrack API running on http://localhost:3000");
});
const express = require("express");
const fs = require("fs");
const app = express();

// ==========================================
// INGA UNGA DETAILS PODUNGA
// ==========================================
const MY_UPI_ID = "sanjay26052008@okicici";       // Unga Normal GPay UPI ID
const SECRET_LINK = "https://www.gorecenter.com"; // Token potta open aagura link
const ADMIN_PASS = "sonthox123";             // Admin page password
// ==========================================

app.use(express.json());
app.use(express.static(__dirname));

const DB_FILE = "./database.json";

function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ pending: [], approved: [] }));
  }
  return JSON.parse(fs.readFileSync(DB_FILE));
}

function saveDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

app.get("/api/config", (req, res) => {
  res.json({ upiId: MY_UPI_ID });
});

app.post("/api/submit-utr", (req, res) => {
  const { utr } = req.body;
  const db = loadDB();

  const exists = db.pending.some(p => p.utr === utr) || db.approved.some(a => a.utr === utr);
  if (exists) {
    return res.json({ success: false, message: "THIS UTR IS ALREADY SUBMITTED" });
  }

  db.pending.push({ utr, time: new Date().toLocaleTimeString() });
  saveDB(db);
  console.log(`[PENDING APPROVAL] UTR: ${utr}`);
  res.json({ success: true });
});

app.get("/api/check-status/:utr", (req, res) => {
  const { utr } = req.params;
  const db = loadDB();

  const found = db.approved.find(a => a.token && a.utr === utr);
  if (found) {
    return res.json({ status: "APPROVED", token: found.token });
  }
  const isPending = db.pending.some(p => p.utr === utr);
  if (isPending) {
    return res.json({ status: "PENDING" });
  }
  res.json({ status: "REJECTED" });
});

app.post("/api/verify-token", (req, res) => {
  const { token } = req.body;
  const db = loadDB();

  const idx = db.approved.findIndex(a => a.token === token && !a.used);
  if (idx !== -1) {
    db.approved[idx].used = true;
    saveDB(db);
    res.json({ success: true, secretLink: SECRET_LINK });
  } else {
    res.json({ success: false, message: "INVALID OR ALREADY USED TOKEN" });
  }
});

app.post("/api/admin/list", (req, res) => {
  if (req.body.pass !== ADMIN_PASS) return res.status(401).json({ success: false });
  res.json({ success: true, pending: loadDB().pending });
});

app.post("/api/admin/approve", (req, res) => {
  if (req.body.pass !== ADMIN_PASS) return res.status(401).json({ success: false });
  const { utr } = req.body;
  const db = loadDB();

  db.pending = db.pending.filter(p => p.utr !== utr);
  const newToken = "CM-" + Math.floor(100000 + Math.random() * 900000);
  db.approved.push({ utr, token: newToken, used: false });
  saveDB(db);

  console.log(`[APPROVED] UTR: ${utr} -> TOKEN: ${newToken}`);
  res.json({ success: true, token: newToken });
});

app.post("/api/admin/reject", (req, res) => {
  if (req.body.pass !== ADMIN_PASS) return res.status(401).json({ success: false });
  const { utr } = req.body;
  const db = loadDB();
  db.pending = db.pending.filter(p => p.utr !== utr);
  saveDB(db);
  res.json({ success: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`CYBER MAFIA Server running on http://localhost:${PORT}`));
setInterval(() => {}, 10000); // Server never auto-exits!

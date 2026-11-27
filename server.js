const express = require("express");
const app = express();

// ==========================================
// INGA UNGA DETAILS PODUNGA
// ==========================================
const MY_UPI_ID = "sanjay26052008@okicici";
const SECRET_LINK = "https://www.gorecenter.com"; 
const ADMIN_PASS = "sonthox123";
// ==========================================

app.use(express.json());
app.use(express.static(__dirname));

// Direct Memory Database (Fast & Reliable on Render)
let db = { pending: [], approved: [] };

app.get("/api/config", (req, res) => {
  res.json({ upiId: MY_UPI_ID });
});

app.post("/api/submit-utr", (req, res) => {
  const { utr } = req.body;
  const exists = db.pending.some(p => p.utr === utr) || db.approved.some(a => a.utr === utr);
  if (exists) {
    return res.json({ success: false, message: "THIS UTR IS ALREADY SUBMITTED" });
  }
  db.pending.push({ utr, time: new Date().toLocaleTimeString() });
  console.log(`[PENDING APPROVAL] UTR: ${utr}`);
  res.json({ success: true });
});

app.get("/api/check-status/:utr", (req, res) => {
  const { utr } = req.params;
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
  const idx = db.approved.findIndex(a => a.token === token && !a.used);
  if (idx !== -1) {
    db.approved[idx].used = true;
    res.json({ success: true, secretLink: SECRET_LINK });
  } else {
    res.json({ success: false, message: "INVALID OR ALREADY USED TOKEN" });
  }
});

app.post("/api/admin/list", (req, res) => {
  if (req.body.pass !== ADMIN_PASS) return res.status(401).json({ success: false });
  res.json({ success: true, pending: db.pending });
});

app.post("/api/admin/approve", (req, res) => {
  if (req.body.pass !== ADMIN_PASS) return res.status(401).json({ success: false });
  const { utr } = req.body;
  db.pending = db.pending.filter(p => p.utr !== utr);
  const newToken = "CM-" + Math.floor(100000 + Math.random() * 900000);
  db.approved.push({ utr, token: newToken, used: false });
  console.log(`[APPROVED] UTR: ${utr} -> TOKEN: ${newToken}`);
  res.json({ success: true, token: newToken });
});

app.post("/api/admin/reject", (req, res) => {
  if (req.body.pass !== ADMIN_PASS) return res.status(401).json({ success: false });
  const { utr } = req.body;
  db.pending = db.pending.filter(p => p.utr !== utr);
  res.json({ success: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`CYBER MAFIA Server running on port ${PORT}`));

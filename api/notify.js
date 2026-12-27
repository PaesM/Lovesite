const webpush = require("web-push");

const FIREBASE_API_KEY = "AIzaSyAb2HCl1CXBWR2EMM0_2OJkPq1OefVb9Bk"; // the same public key as in src/firebase.js
const MESSAGES = {
  vent: "posted in Talk it out 💬",
  comment: "commented in Talk it out 💬",
  mood: "shared today's mood 💗",
  reason: "dropped something in your jar 🍯",
};

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  const { idToken, subscription, type, from } = req.body || {};
  if (!idToken || !MESSAGES[type] || !["M", "K"].includes(from) ||
      !String(subscription?.endpoint).startsWith("https://")) return res.status(400).end();

  // only the two of you can send
  const who = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  }).then((r) => r.json());
  const allowed = (process.env.ALLOWED_UIDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!allowed.includes(who.users?.[0]?.localId)) return res.status(401).end();

  webpush.setVapidDetails("https://lovesite-beta.vercel.app",
    process.env.REACT_APP_VAPID_PUBLIC, process.env.VAPID_PRIVATE);
  try {
    await webpush.sendNotification(subscription, JSON.stringify({ title: "Langga 💗", body: `${from} ${MESSAGES[type]}` }));
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err.statusCode, err.body);
    res.status(502).end();
  }
};

import { useEffect, useRef, useState } from "react";
import { collection, addDoc, doc, setDoc, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";
import { notify } from "./notify";

export default function Jar({ role, partner, today, onClose }) {
  const [reasons, setReasons] = useState(null);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const picked = useRef("");

  useEffect(
    () => onSnapshot(collection(db, "reasons"),
      (snap) => setReasons(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => setStatus("Couldn't open the jar. Check your connection.")),
    []
  );

  const mine = (reasons || []).filter((r) => r.from === partner);
  const todays = mine.find((r) => r.seenOn === today);
  const unseen = mine.filter((r) => !r.seenOn);

  // pick one per day: unseen first (random), otherwise the one seen longest ago
  useEffect(() => {
    if (!mine.length || todays || picked.current === today) return;
    picked.current = today;
    const next = unseen.length
      ? unseen[Math.floor(Math.random() * unseen.length)]
      : [...mine].sort((a, b) => a.seenOn.localeCompare(b.seenOn))[0];
    setDoc(doc(db, "reasons", next.id), { seenOn: today }, { merge: true })
      .catch(() => setStatus("Couldn't pick a reason. Try again."));
  });

  const add = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setStatus("Adding...");
    try {
      await addDoc(collection(db, "reasons"), { text: text.trim(), from: role, seenOn: "" });
      notify(role, "reason");
      setText("");
      setStatus(`Dropped into ${partner}'s jar 💗`);
    } catch {
      setStatus("Couldn't add it. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="card" style={{ position: "relative" }} onClick={(e) => e.stopPropagation()}>
        <button className="pill" onClick={onClose} aria-label="Close"
          style={{ position: "absolute", top: 12, right: 12, width: 34, height: 34, padding: 0, fontSize: 16 }}>✕</button>
        <h2 style={{ marginTop: 34 }}>🍯 Today's reason</h2>
        <p style={{ fontSize: 24, fontWeight: 600, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
          {!reasons ? "Opening..." : todays ? todays.text : `Your jar is empty. Ask ${partner} to fill it 🥺`}
        </p>
        {reasons && <small>{unseen.length} new left in your jar</small>}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Write a reason for ${partner}...`}
          style={{ width: "100%", boxSizing: "border-box", height: 42, padding: 10, resize: "none", margin: "14px 0 8px", border: "none", background: "#fff0f5" }}
        />
        <button className="pill" onClick={add} disabled={busy}>Add to their jar</button>
        <small style={{ display: "block", minHeight: 20, margin: "6px 0" }}>{status}</small>
      </div>
    </div>
  );
}

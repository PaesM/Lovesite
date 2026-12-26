import { useEffect, useState } from "react";
import { collection, addDoc, deleteDoc, doc, setDoc, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";

export default function Vent({ role }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("open");
  const [items, setItems] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    return onSnapshot(collection(db, "vents"),
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => setError("Couldn't load. Check your connection."));
  }, [open]);

  const run = async (action) => {
    setError("");
    try { await action(); } catch { setError("That didn't save. Try again."); }
  };

  const add = () => {
    if (!text.trim()) return;
    run(async () => {
      await addDoc(collection(db, "vents"), { text: text.trim(), from: role, createdAt: Date.now(), fixed: false });
      setText("");
      setTab("open");
    });
  };

  const partner = role === "M" ? "K" : "M";
  const isFixed = (i) => i.fixed || (i.fixedM && i.fixedK);
  const confirmed = (i) => i.fixed || i[`fixed${role}`];
  const toggle = (i) => run(() => {
    const change = { [`fixed${role}`]: !confirmed(i), fixed: false };
    if (i.fixed) change[`fixed${partner}`] = true; // older entries marked fixed
    return setDoc(doc(db, "vents", i.id), change, { merge: true });
  });

  const shown = items
    .filter((i) => !!isFixed(i) === (tab === "fixed"))
    .sort((a, b) => b.createdAt - a.createdAt);

  const small = { padding: "6px 12px", fontSize: 13 };

  return (
    <>
      <button className="pill" onClick={() => setOpen(true)}>💬 Talk it out</button>
      {open && (
        <div className="overlay" style={{ display: "block", overflowY: "auto", background: "#ffe9f0" }}>
          <div style={{ maxWidth: 420, margin: "0 auto", padding: "20px 16px 40px" }}>
            <button className="pill" style={small} onClick={() => setOpen(false)}>← Back</button>
            <h2>💬 Talk it out</h2>
            <small>We both see this. It's us against the problem.</small>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="I felt... when... and I wish..."
              style={{ width: "100%", boxSizing: "border-box", height: 90, padding: 12, margin: "14px 0 8px" }}
            />
            <button className="pill" onClick={add}>Share</button>
            {error && <p>{error}</p>}
            <div style={{ display: "flex", justifyContent: "center", gap: 8, margin: "18px 0" }}>
              {[["open", "To work on"], ["fixed", "Fixed 💗"]].map(([key, label]) => (
                <button key={key} className="pill" style={{ ...small, opacity: tab === key ? 1 : 0.5 }} onClick={() => setTab(key)}>{label}</button>
              ))}
            </div>
            {!shown.length && <p>{tab === "open" ? "Nothing to work on right now 🤍" : "Nothing here yet."}</p>}
            {shown.map((i) => (
              <div key={i.id} className="card" style={{ width: "auto", padding: 16, marginBottom: 12, textAlign: "left" }}>
                <small><b style={{ fontSize: "inherit" }}>{i.from}</b> · {new Date(i.createdAt).toLocaleDateString()}</small>
                <p style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{i.text}</p>
                {!isFixed(i) && (
                  <small style={{ display: "block", marginBottom: 8 }}>
                    M {i.fixedM ? "✓" : "…"} | K {i.fixedK ? "✓" : "…"}
                  </small>
                )}
                <button className="pill" style={small} onClick={() => toggle(i)}>
                  {isFixed(i) ? "Not fixed yet" : confirmed(i) ? `Undo (waiting for ${partner})` : "I think it's fixed ✓"}
                </button>
                {i.from === role && (
                  <button style={{ ...small, marginLeft: 8, background: "none", border: 0, cursor: "pointer" }}
                    onClick={() => window.confirm("Delete this?") && run(() => deleteDoc(doc(db, "vents", i.id)))}>Delete</button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

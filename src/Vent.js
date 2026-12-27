import { useEffect, useState } from "react";
import { collection, addDoc, deleteDoc, doc, setDoc, onSnapshot, arrayUnion } from "firebase/firestore";
import { db } from "./firebase";
import { notify } from "./notify";

export default function Vent({ role }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("open");
  const [items, setItems] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState({});
  const [seen, setSeen] = useState(null);

  useEffect(() => {
    return onSnapshot(collection(db, "vents"),
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => setError("Couldn't load. Check your connection."));
  }, []);

  useEffect(
    () => onSnapshot(doc(db, "seen", role),
      (snap) => setSeen(snap.data()?.vents || 0),
      () => {}),
    [role]
  );

  // newest post or comment from the other person
  const latest = Math.max(0, ...items.flatMap((i) => [
    i.from !== role ? i.createdAt : 0,
    ...(i.comments || []).filter((c) => c.from !== role).map((c) => c.at)
  ]));
  const hasNew = seen !== null && latest > seen;

  useEffect(() => {
    if (open && hasNew) setDoc(doc(db, "seen", role), { vents: latest }, { merge: true }).catch(() => {});
  }, [open, hasNew, latest, role]);

  const run = async (action) => {
    setError("");
    try { await action(); } catch { setError("That didn't save. Try again."); }
  };

  const add = () => {
    if (!text.trim()) return;
    run(async () => {
      await addDoc(collection(db, "vents"), { text: text.trim(), from: role, createdAt: Date.now(), fixed: false });
      notify(role, "vent");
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

  const comment = (i) => {
    const body = (drafts[i.id] || "").trim();
    if (!body) return;
    run(async () => {
      await setDoc(doc(db, "vents", i.id), { comments: arrayUnion({ from: role, text: body, at: Date.now() }) }, { merge: true });
      notify(role, "comment");
      setDrafts((d) => ({ ...d, [i.id]: "" }));
    });
  };

  const shown = items
    .filter((i) => !!isFixed(i) === (tab === "fixed"))
    .sort((a, b) => b.createdAt - a.createdAt);

  const small = { padding: "6px 12px", fontSize: 13 };

  return (
    <>
      <button className="pill" style={{ position: "relative" }} onClick={() => setOpen(true)}>
        💬 Talk it out
        {hasNew && !open && (
          <span style={{ position: "absolute", top: -8, right: -14, background: "#ffd84d", color: "#6b3b57", borderRadius: 999, padding: "2px 7px", fontSize: 11 }}>new</span>
        )}
      </button>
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
                {(i.comments || []).map((c) => (
                  <div key={c.at + c.from} style={{ background: "#fff0f5", borderRadius: 12, padding: "6px 10px", marginBottom: 6, fontSize: 14, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                    <b style={{ fontSize: "inherit" }}>{c.from}</b> · <small>{new Date(c.at).toLocaleDateString()}</small>
                    <div>{c.text}</div>
                  </div>
                ))}
                <div style={{ display: "flex", gap: 6, margin: "8px 0 12px" }}>
                  <input
                    value={drafts[i.id] || ""}
                    onChange={(e) => setDrafts((d) => ({ ...d, [i.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && comment(i)}
                    placeholder="Add a comment..."
                    style={{ flex: 1, minWidth: 0, padding: "8px 12px", fontSize: 14 }}
                  />
                  <button className="pill" style={small} onClick={() => comment(i)}>Send</button>
                </div>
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

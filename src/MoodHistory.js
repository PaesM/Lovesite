import { useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "./firebase";
import { MOODS } from "./config";

const lastWeek = () => Array.from({ length: 7 }, (_, n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const key = [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((x) => String(x).padStart(2, "0")).join("-");
  return { key, name: n === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) };
});

export default function MoodHistory() {
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState(null);
  const [error, setError] = useState("");

  const show = async () => {
    setOpen(true);
    setDays(null);
    setError("");
    try {
      setDays(await Promise.all(lastWeek().map(async (d) => ({
        ...d, moods: (await getDoc(doc(db, "moods", d.key))).data() || {}
      }))));
    } catch {
      setError("Couldn't load. Check your connection.");
    }
  };

  const face = (label) => {
    if (!label) return "…";
    const m = MOODS.find((x) => x.label === label);
    return (<>{m && <div style={{ whiteSpace: "nowrap" }}>{m.emoji}</div>}<small>{label}</small></>);
  };

  const row = { display: "grid", gridTemplateColumns: "80px 1fr 1fr", alignItems: "center", gap: 6, padding: "8px 0", borderBottom: "1px solid #ffe0ea", fontSize: 13 };

  return (
    <>
      <button className="pill" onClick={show}>📅 Mood history</button>
      {open && (
        <div className="overlay" onClick={() => setOpen(false)}>
          <div className="card" style={{ maxHeight: "85vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <h2>This week</h2>
            {error && <p>{error}</p>}
            {!days && !error && <p>Loading...</p>}
            {days && <div style={row}><span /><strong>M</strong><strong>K</strong></div>}
            {days && days.map((d) => (
              <div key={d.key} style={row}>
                <span>{d.name}{d.key.endsWith("-04-11") && <b style={{ display: "block", fontSize: 12, color: "#ff5c8a" }}>Happy Anniversary! 💖</b>}</span>
                <div>{face(d.moods.M)}</div>
                <div>{face(d.moods.K)}</div>
              </div>
            ))}
            <button className="pill" style={{ marginTop: 12 }} onClick={() => setOpen(false)}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}

import { useEffect, useState } from "react";
import { doc, setDoc, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";

export default function Extras({ role }) {
  const partner = role === "M" ? "K" : "M";
  const [seenAt, setSeenAt] = useState(0);
  const [, setTick] = useState(0);

  // say "I'm here" every 30s while the app is on screen
  useEffect(() => {
    const ref = doc(db, "presence", role);
    const ping = () => setDoc(ref, { at: document.visibilityState === "visible" ? Date.now() : 0 }).catch(() => {});
    ping();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") ping();
      setTick((n) => n + 1);
    }, 30000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, [role]);

  useEffect(
    () => onSnapshot(doc(db, "presence", partner),
      (snap) => setSeenAt(snap.data()?.at || 0), () => {}),
    [partner]
  );

  const online = Date.now() - seenAt < 75000;
  const now = new Date();
  const years = now.getFullYear() - 2025;
  const anniversary = now.getMonth() === 3 && now.getDate() === 11 && years > 0;

  return (
    <>
      {anniversary && (
        <div className="anniversary">
          <div>🎉 💖 🎉</div>
          <strong>Happy Anniversary!</strong>
          <span>{years} {years === 1 ? "year" : "years"} of us</span>
        </div>
      )}
      {online && (
        <div style={{ marginTop: 16 }}>
          <span className="online">🟢 {partner} is here right now</span>
        </div>
      )}
    </>
  );
}

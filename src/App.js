import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Jar from "./Jar";
// Firebase (ONLY Firestore now)
import { db } from "./firebase";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  setDoc,
  onSnapshot
} from "firebase/firestore";
import { MOODS } from "./config";
import Vent from "./Vent";
import MoodHistory from "./MoodHistory";
import NotifyButton from "./NotifyButton";
import { notify } from "./notify";
import Extras from "./Extras";
// ================= NAVBAR =================
function Navbar() {
  return (
    <>
      <nav 
        style={{
          position: "fixed",
          top: 0,
          width: "100%",
          padding: "15px",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: "30px",
          background: "rgba(255,255,255,0.2)",
          backdropFilter: "blur(15px)",
          zIndex: 1000,
          borderBottom: "1px solid rgba(255,255,255,0.3)",
          fontFamily: "'Minimo', sans-serif"
        }}>
        <a href="#home">🏠︎ Home</a>
      </nav>
    </>
  );
}
// ================= FOOTER =================
function Footer(){
  return (
    <footer>
    </footer>
  );
}

// ================= CLOUDINARY UPLOAD =================
const uploadToCloudinary = async (file) => {
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "love_uploads");

    const res = await fetch(
      "https://api.cloudinary.com/v1_1/dodjabpms/image/upload",
      {
        method: "POST",
        body: formData
      }
    );

    const data = await res.json();

    if (!res.ok || !data.secure_url) {
      throw new Error(data.error?.message || "Upload failed");
    }

    return data.secure_url;
  } catch (err) {
    console.error(err);
    return null;
  }
};

// ================= BURST SYSTEM =================
function random(min, max) {
  return Math.random() * (max - min) + min;
}

function createBurst(x, y) {
  const particles = [];
  const count = 14; // slightly smaller burst

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;

    // 🔥 smaller explosion radius
    const distance = random(20, 60);

    particles.push({
      id: Math.random(),
      x,
      y,

      // final position target (radial explosion)
      tx: x + Math.cos(angle) * distance,
      ty: y + Math.sin(angle) * distance,

      size: random(10, 14),
      symbol: Math.random() > 0.5 ? "❤️" : "✨"
    });
  }

  return particles;
}

// ================= MAIN APP =================
const byDate = (a, b) =>
  (b.createdAt || 0) - (a.createdAt || 0) ||
  (b.date || "").localeCompare(a.date || "");

export default function App({ role, onLogout }) {
  const audioRef = useRef(null);
const [playing, setPlaying] = useState(false);
const [started, setStarted] = useState(false);

const songs = [
  { title: "Espresso", src: "/espresso.mp3" },
  { title: "Needy", src: "/needy.mp3" },
  { title: "Paragraphs", src: "/paragraphs.mp3" },
  { title: "Seasons", src: "/seasons.mp3" },
  { title: "Tiptoe", src: "/tiptoe.mp3" },
  { title: "Misty", src: "/misty.mp3" },
  { title: "Valentine", src: "/valentine.mp3" }  
];

const [currentSong, setCurrentSong] = useState(0);

const startMusic = () => {
  if (!started && audioRef.current) {
    audioRef.current.play().catch(() => {});
    setPlaying(true);
    setStarted(true);
  }
};
  const [moments, setMoments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bursts, setBursts] = useState([]);
  const startDate = new Date("2025-04-11"); 
  const getDaysTogether = () => {
  const now = new Date();
  const diff = now - startDate;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
  };
  const [showSecret, setShowSecret] = useState(false);
  const [draft, setDraft] = useState("");
  const [saved, setSaved] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [popup, setPopup] = useState(null);
  const [moods, setMoods] = useState({});
  const [, setTick] = useState(0);
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((n) => String(n).padStart(2, "0")).join("-");
  const partner = role === "M" ? "K" : "M";
  const moodOf = (who) => MOODS.find((m) => m.label === moods[who]);
  const [secretNotes, setSecretNotes] = useState({
  M: "",
  K: ""
  });
  const [selectedImageIndex, setSelectedImageIndex] = useState(null);
  const theme = {
  M: {
    background: "linear-gradient(180deg,#bcd4ff,#e9e0ff 55%,#ffe4ef)",
    accent: "#ff4d6d"
  },
  K: {
    background: "linear-gradient(180deg,#ffc9d6,#ffe3ea 55%,#e6edff)",
    accent: "#4d79ff"
  }
};
  const [newMoment, setNewMoment] = useState({
    title: "",
    description: "",
    image: null,
    date: ""
  });
  // refresh every minute so a new day starts on its own
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(
    () => onSnapshot(doc(db, "secret", "notes"),
      (snap) => setSecretNotes({ M: "", K: "", ...snap.data() }),
      (err) => console.error(err)),
    []
  );

  useEffect(() => {
    setMoods({});
    return onSnapshot(doc(db, "moods", today),
      (snap) => setMoods(snap.data() || {}),
      (err) => console.error(err));
  }, [today]);

  const openLetter = () => {
    setDraft(secretNotes[role] || "");
    setSaved("");
    setShowSecret(true);
  };

  const saveNote = async () => {
    setSaved("Saving...");
    try {
      await setDoc(doc(db, "secret", "notes"), { [role]: draft }, { merge: true });
      setSaved("Saved 💗");
    } catch (err) {
      console.error(err);
      setSaved("Couldn't save. Try again.");
    }
  };

  const pickMood = async (label) => {
    try {
      await setDoc(doc(db, "moods", today), { [role]: label }, { merge: true });
      notify(role, "mood");
      setPopup(null);
    } catch (err) {
      console.error(err);
      alert("Couldn't save your mood. Try again.");
    }
  };
  const handleClick = (e) => {
    const newBurst = createBurst(e.clientX, e.clientY);
    setBursts((prev) => [...prev, ...newBurst]);

    setTimeout(() => {
      setBursts((prev) =>
        prev.filter((_, i) => i >= newBurst.length ? false : true)
      );
    }, 1200);
  };
  useEffect(() => {
    const fetchMoments = async () => {
      try {
        const snapshot = await getDocs(collection(db, "moments"));

        const data = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data()
        })) || [];

        setMoments(data.sort(byDate));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchMoments();
  }, []);

  const handleAddMoment = async (e) => {
    if (busy) return;
    if (!newMoment.image || !newMoment.date) {
      setStatus("Pick a date and a photo first 💗");
      return;
    }
    const fileInput = e.target.parentElement.querySelector('input[type="file"]');
    setBusy(true);
    setStatus("Uploading...");
    try {
      const imageUrl = await uploadToCloudinary(newMoment.image);
      if (!imageUrl) throw new Error("upload failed");
      const moment = {
        title: newMoment.title,
        description: newMoment.description,
        date: newMoment.date,
        image: imageUrl,
        uploadedBy: role,
        createdAt: Date.now()
      };
      const ref = await addDoc(collection(db, "moments"), moment);
      setMoments((prev) => [...prev, { id: ref.id, ...moment }].sort(byDate));
      setNewMoment({ title: "", description: "", image: null, date: "" });
      fileInput.value = "";
      setStatus("Added 💗");
    } catch (err) {
      console.error(err);
      setStatus("Couldn't add it. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const deleteMoment = async (id) => {
    if (!window.confirm("Delete this moment for both of you?")) return;
    try {
      await deleteDoc(doc(db, "moments", id));
      setMoments((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      console.error(err);
      alert("Couldn't delete it. Try again.");
    }
  };
const cuteInput = {
  padding: "10px",
  borderRadius: "10px",
  border: "1px solid #2e2b2b",
  outline: "none",
  fontSize: "14px",
  background: "white"
};
  return (
    <main
      className="cute"
      onClick={(e) => {
        if (
          !e.target.closest("input, button, select, textarea, .overlay")
        ) {
          handleClick(e);
        }
      }}
      style={{
      fontFamily: "'Minimo', sans-serif",
      color: "#333",
      overflow: "hidden",
      transform: "none",
      transition: "background 0.8s ease, transform 0.15s ease",
      background: theme[role].background
      }}
    >
      <Navbar />

      {/* 💥 BURSTS */}
      <AnimatePresence>
        {bursts.map((b) => (
          <motion.div
          key={b.id}
          initial={{ opacity: 1, scale: 1, x: b.x, y: b.y }}
          animate={{
            x: b.tx,
            y: b.ty,
            opacity: 0,
            scale: 0.6
          }}
          transition={{
            duration: 1.6, // 🐢 slow-mo feel
            ease: "easeOut"
          }}
          style={{
            position: "fixed",
            left: 0,
            top: 0,
            fontSize: b.size,
            pointerEvents: "none",
            zIndex: 9999
          }}
          >
            {b.symbol}
          </motion.div>
  ))}
      </AnimatePresence>

      {/* IMAGE VIEWER (SWIPE GALLERY) */}
      <AnimatePresence>
  {selectedImageIndex !== null && (
    <motion.div
      onClick={() => setSelectedImageIndex(null)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.9)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 9999
      }}
    >
      {/* ✅ CLOSE BUTTON (NEW) */}
      <button
        onClick={(e) => {
          e.stopPropagation(); // prevents closing + swipe conflict
          setSelectedImageIndex(null);
        }}
        style={{
          position: "absolute",
          top: 20,
          right: 20,
          zIndex: 10000,
          padding: "10px 15px",
          borderRadius: "8px",
          border: "none",
          cursor: "pointer",
          background: "white",
          fontWeight: "bold"
        }}
      >
        Close ✖
      </button>

      <motion.img
        key={selectedImageIndex}
        src={moments[selectedImageIndex]?.image}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        onDragEnd={(e, info) => {
          if (info.offset.x < -100) {
            setSelectedImageIndex((prev) =>
              prev < moments.length - 1 ? prev + 1 : prev
            );
          } else if (info.offset.x > 100) {
            setSelectedImageIndex((prev) =>
              prev > 0 ? prev - 1 : prev
            );
          }
        }}
        style={{
          maxWidth: "90%",
          maxHeight: "90%",
          borderRadius: "10px"
        }}
      />

      {/* LEFT CLICK */}
      <div
        onClick={(e) => {
          e.stopPropagation();
          setSelectedImageIndex((prev) =>
            prev > 0 ? prev - 1 : prev
          );
        }}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: "30%",
          height: "100%"
        }}
      />

      {/* RIGHT CLICK */}
      <div
        onClick={(e) => {
          e.stopPropagation();
          setSelectedImageIndex((prev) =>
            prev < moments.length - 1 ? prev + 1 : prev
          );
        }}
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          width: "30%",
          height: "100%"
        }}
      />
    </motion.div>
  )}
</AnimatePresence>

      {/* HOME */}
      <section
        id="home"
        style={{
          minHeight: "100vh",
          padding: "80px 0 30px",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          background: "transparent",
          textAlign: "center"
        }}
      >
        <div>
  <div className="floaties" aria-hidden="true">{["💗","🌸","✨","💕","🎀","💗"].map((e,i)=><span key={i}>{e}</span>)}</div>
  <h1 className="name">
    Langga ❤️
  </h1>

  <p className="face">
    ≽ ^⎚ ˕ ⎚^ ≼
  </p>
  <h2 className="days">
    together for<b>{getDaysTogether()}</b>days 💕
  </h2>
  <audio ref={audioRef} loop>
  <source src={songs[currentSong].src} type="audio/mpeg" />
</audio>

<div onClick={startMusic} className="player">

  {/* 🎵 SONG SELECTOR */}
        <select
          value={currentSong}
          onChange={(e) => {
            const index = Number(e.target.value);
            setCurrentSong(index);

            const audio = audioRef.current;
            audio.src = songs[index].src;
            audio.play();
            setPlaying(true);
          }}
          onClick={(e) => e.stopPropagation()}
          style={{
            padding: "5px 10px",
            borderRadius: "8px",
            border: "none",
            outline: "none"
          }}
        >
          {songs.map((song, i) => (
            <option key={i} value={i}>
              {song.title}
            </option>
          ))}
        </select>

        {/* ▶ PLAY / PAUSE */}
        <button
          onClick={(e) => {
            e.stopPropagation();

            const audio = audioRef.current;

            if (!playing) {
              audio.src = songs[currentSong].src;
              audio.play();
            } else {
              audio.pause();
            }

            setPlaying(!playing);
          }}
          onMouseEnter={(e) => {
          e.target.style.transform = "scale(1.05)";
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = "scale(1)";
          }}
          style={{
          transition: "0.2s ease",
          padding: "2px 8px",
          borderRadius: "10px",
          border: "none",
          cursor: "pointer",
          fontSize: "18px",
          background: "rgba(255,255,255,0.8)",
          backdropFilter: "blur(10px)",
          fontFamily: "'Minimo', sans-serif"
          }}
        >
          {playing ? "Pause ⏸" : "Play ▶"}
        </button>

        {/* ⏭ NEXT */}
        <button
          onClick={(e) => {
            e.stopPropagation();

            const next = (currentSong + 1) % songs.length;
            setCurrentSong(next);

            const audio = audioRef.current;
            audio.src = songs[next].src;
            audio.play();

            setPlaying(true);
          }}
          onMouseEnter={(e) => {
          e.target.style.transform = "scale(1.05)";
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = "scale(1)";
          }}
          style={{
          transition: "0.2s ease",
          padding: "2px 8px",
          borderRadius: "10px",
          border: "none",
          cursor: "pointer",
          fontSize: "18px",
          background: "rgba(255,255,255,0.8)",
          backdropFilter: "blur(10px)",
          fontFamily: "'Minimo', sans-serif"
          }}
        >
          Next ⏭
        </button>
                </div>
  <Extras role={role} />
  <div className="daily">
    <button className="pill" onClick={() => setPopup("reason")}>🍯 Today's reason</button>
    <button className="pill" onClick={() => setPopup("mood")}>How are you today?</button>
    <Vent role={role} />
    <NotifyButton role={role} />
        <div className="days">
      <span>As of today, <b style={{ fontSize: "inherit", color: "inherit" }}>{partner}</b> is feeling:</span>
      <span style={{ fontSize: 28, color: "#ff5c8a", whiteSpace: "nowrap" }}>
        {moodOf(partner)?.emoji || "…"}
      </span>
      <span>{moodOf(partner)?.label || "not picked yet"}</span>
      {moodOf(partner) && <small>{moodOf(partner).line}</small>}
      <small style={{ marginTop: 8, opacity: 0.7 }}>
        You: {moodOf(role)?.label || "not picked yet"}
      </small>
    </div>
    <MoodHistory />
  </div>
</div>
      </section>

      {/* MOMENTS */}
        <section className="moments">
  <h1 style={{ textAlign: "center", marginBottom: "20px" }}>
    Our Moments ❤️
  </h1>

  {/* 💖 ADD MOMENT CARD */}
      <div
        style={{
          maxWidth: "500px",
          margin: "0 auto 30px auto",
          padding: "20px",
          borderRadius: "20px",
          background: "rgba(255,255,255,0.7)",
          backdropFilter: "blur(10px)",
          boxShadow: "0 8px 25px rgba(0,0,0,0.1)",
          display: "flex",
          flexDirection: "column",
          gap: "10px"
        }}
      >
        <input
          placeholder="💖 Title"
          value={newMoment.title}
          onChange={(e) =>
            setNewMoment({ ...newMoment, title: e.target.value })
          }
          style={cuteInput}
        />

        <input
          type="date"
          value={newMoment.date}
          onChange={(e) =>
            setNewMoment({ ...newMoment, date: e.target.value })
          }
          style={cuteInput}
        />

        <input
          placeholder="💌 Description"
          value={newMoment.description}
          onChange={(e) =>
            setNewMoment({ ...newMoment, description: e.target.value })
          }
          style={cuteInput}
        />

        <input
          type="file"
          onChange={(e) =>
            setNewMoment({ ...newMoment, image: e.target.files[0] })
          }
          style={{
            padding: "10px",
            borderRadius: "10px",
            border: "1px solid #333131",
            background: "white"
          }}
        />

        <button
          onClick={handleAddMoment}
          disabled={busy}
          onMouseEnter={(e) => {
          e.target.style.transform = "scale(1.05)";
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = "scale(1)";
          }}
          style={{
          transition: "0.2s ease",
            marginTop: "10px",
            background: "linear-gradient(135deg, #ff6fa3, #ff4d6d)",
            color: "white",
            border: "none",
            padding: "10px",
            borderRadius: "10px",
            cursor: "pointer",
            fontWeight: "bold"
          }}
        >
          {busy ? "Uploading..." : "Add Moment 💕"}
        </button>
        {status && <small style={{ textAlign: "center" }}>{status}</small>}
      </div>

      {loading && <p style={{ textAlign: "center" }}>Loading...</p>}

      {/* ✅ GRID (UNCHANGED — THIS HAS YOUR DELETE BUTTON) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
          gap: 20
        }}
      >
        {moments.map((m, index) => (
          <div
            key={m.id}
            className="polaroid"
            style={{
              background: "white",
              borderRadius: "15px",
              overflow: "hidden",
              boxShadow: "0 5px 15px rgba(0,0,0,0.1)",
              transition: "transform 0.2s ease",
              cursor: "pointer"
            }}
          >
            <img
              src={m.image}
              alt={m.title}
              onClick={() => setSelectedImageIndex(index)}
              onMouseEnter={(e) => {
                e.target.style.transform = "scale(1.05)";
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = "scale(1)";
                }}
                style={{
                transition: "0.2s ease",
                width: "100%",
                height: 200,
                objectFit: "cover"
              }}
            />

            <div style={{ padding: "15px" }}>
              <h3 style={{ marginBottom: "5px" }}>{m.title}</h3>
              <small style={{ color: "#888" }}>{m.date}</small>
              <small style={{ color: "#555", display: "block", marginTop: "4px" }}>
                Uploaded by: <b>{m.uploadedBy}</b>
              </small>
              <p
                style={{
                  marginTop: "10px",
                  fontSize: "14px",
                  lineHeight: "1.4",
                  maxHeight: "60px",
                  overflow: "hidden",
                  textOverflow: "ellipsis"
                }}
              >
                {m.description}
              </p>

              {/* 🔥 DELETE BUTTON IS HERE */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteMoment(m.id);
                }}
                onMouseEnter={(e) => {
                  e.target.style.transform = "scale(1.05)";
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.transform = "scale(1)";
                  }}
                  style={{
                  transition: "0.2s ease",
                  marginTop: "10px",
                  background: "#ff4d6d",
                  color: "white",
                  border: "none",
                  padding: "6px 12px",
                  borderRadius: "8px",
                  cursor: "pointer"
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
      </section>

      <div
  style={{
    position: "fixed",
    top: 8,
    right: 15,
    display: "flex",
    gap: "10px",
    zIndex: 1000
  }}
>
  <button
    onClick={onLogout}
    title="Log out"
    style={{ padding: "10px 15px", borderRadius: 10, border: "none", cursor: "pointer",
      background: theme[role].accent, color: "white", fontWeight: "bold" }}
  >
    {role} · Log out
  </button>

  {/* SECRET BUTTON */}
  <button
    onClick={openLetter}
    style={{
      padding: "10px 15px",
      borderRadius: 10,
      border: "none",
      cursor: "pointer",
      background: "rgba(255,255,255,0.7)",
      backdropFilter: "blur(10px)",
      fontWeight: "bold"
    }}
  >
    💌
  </button>
</div>

{/* SECRET */}
<AnimatePresence>
  {showSecret && (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: "fixed",
        inset: 0,
        background: "linear-gradient(160deg, #ff9fbb, #ffd6e2)",
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 40
      }}
    >
      <h1 style={{ color: "white" }}>💌 Things I Love About You</h1>

      {/* VIEW BOTH NOTES */}
      <div style={{ display: "flex", gap: 40, marginTop: 20 }}>
        
        <div className="note" style={{ color: "#224f63" }}>
          <h3>M Note</h3>
          <p style={{
          whiteSpace: "pre-wrap",
          wordBreak: "break-word"
          }}>
          {secretNotes.M || "..."}
          </p>
        </div>

        <div className="note" style={{ color: "#ca3662" }}>
          <h3>K Note</h3>
          <p style={{
          whiteSpace: "pre-wrap",
          wordBreak: "break-word"
          }}>
          {secretNotes.K || "..."}
          </p>
        </div>
      </div>

      {/* ONLY EDIT OWN NOTE */}
      <textarea
        value={draft}
        onChange={(e) => { setDraft(e.target.value); setSaved(""); }}
        style={{
          width: "100%",
          maxWidth: 300,
          height: 100,
          padding: 15,
          borderRadius: 15,
          border: "none",
          outline: "none",
          marginTop: 20,
          whiteSpace: "pre-wrap"
        }}
      />

      <button className="pill" style={{ marginTop: 12 }} onClick={saveNote}>Save my note</button>
      <small style={{ minHeight: 20 }}>{saved}</small>

      <button
        onClick={() => setShowSecret(false)}
        style={{
          marginTop: 20,
          padding: "10px 20px",
          borderRadius: 10,
          border: "none",
          cursor: "pointer"
        }}
      >
        Close
      </button>
    </motion.div>
  )}
</AnimatePresence>

            {popup === "reason" && (
        <Jar role={role} partner={partner} today={today} onClose={() => setPopup(null)} />
      )}

      {popup === "mood" && (
        <div className="overlay" onClick={() => setPopup(null)}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <h2>How are you today?</h2>
            <div className="grid">
              {MOODS.map((m) => (
                <button key={m.label} className={moods[role] === m.label ? "on" : ""} onClick={() => pickMood(m.label)}>
                  <span>{m.emoji}</span>{m.label}
                </button>
              ))}
            </div>
            <button className="pill" onClick={() => setPopup(null)}>Close</button>
          </div>
        </div>
      )}

      <Footer/>
    </main>
  );
}
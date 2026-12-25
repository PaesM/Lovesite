import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "./firebase";
import { USERS } from "./config";
import App from "./App";

export default function Gate() {
  const [user, setUser] = useState(undefined);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  const login = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setError("Couldn't sign in. Check your email, password and connection.");
    }
  };

  if (user === undefined) return <div className="cute login">💗</div>;
  const role = user && USERS[user.uid];
  if (role) return <App role={role} onLogout={() => signOut(auth)} />;

  return (
    <div className="cute login">
      <form onSubmit={login}>
        <h1>Just us 💗</h1>
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button type="submit">Come in</button>
        {error && <p>{error}</p>}
        {user && (
          <p>This account isn't in config.js. <button type="button" onClick={() => signOut(auth)}>Log out</button></p>
        )}
      </form>
    </div>
  );
}

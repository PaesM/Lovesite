import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, auth } from "./firebase";

const KEY = process.env.REACT_APP_VAPID_PUBLIC;
export const canNotify = () =>
  !!KEY && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

// save this phone so the other person can reach it
export async function enableNotifications(role) {
  if ((await Notification.requestPermission()) !== "granted") return false;
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: KEY }));
  await setDoc(doc(db, "push", role), { subscription: JSON.stringify(sub) });
  return true;
}

// tell the other person; never blocks or breaks what you were doing
export async function notify(role, type) {
  try {
    const snap = await getDoc(doc(db, "push", role === "M" ? "K" : "M"));
    const saved = snap.data()?.subscription;
    if (!saved) return;
    const idToken = await auth.currentUser.getIdToken();
    await fetch("/api/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, subscription: JSON.parse(saved), type, from: role }),
    });
  } catch (err) {
    console.error(err);
  }
}

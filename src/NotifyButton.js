import { useEffect, useState } from "react";
import { canNotify, enableNotifications } from "./notify";

export default function NotifyButton({ role }) {
  const [state, setState] = useState("off");

  useEffect(() => {
    if (canNotify() && Notification.permission === "granted") {
      enableNotifications(role).then(() => setState("on")).catch(() => {});
    }
  }, [role]);

  if (!canNotify() || state === "on") return null;

  const turnOn = async () => {
    try {
      setState((await enableNotifications(role)) ? "on" : "blocked");
    } catch (err) {
      console.error(err);
      setState("failed");
    }
  };

  return (
    <button className="pill" onClick={turnOn}>
      {{ off: "🔔 Turn on notifications", on: "🔔 Notifications on ✓",
         blocked: "Allow them in phone settings", failed: "Didn't work, tap to retry" }[state]}
    </button>
  );
}

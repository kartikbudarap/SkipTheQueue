import { useEffect, useState } from "react";
import { io } from "socket.io-client";

export default function useOrderRealtime({
  authToken,
  onSnapshot,
  onOrder,
  refreshOrders,
}) {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!authToken) {
      setConnected(false);
      return undefined;
    }

    const socket = io(import.meta.env.VITE_API_URL, {
      auth: { token: authToken },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 8,
    });

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("connect_error", () => setConnected(false));
    socket.on("orders:snapshot", onSnapshot);
    socket.on("order:created", onOrder);
    socket.on("order:updated", onOrder);

    return () => {
      socket.off("orders:snapshot", onSnapshot);
      socket.off("order:created", onOrder);
      socket.off("order:updated", onOrder);
      socket.disconnect();
    };
  }, [authToken, onOrder, onSnapshot]);

  useEffect(() => {
    if (!authToken || connected) return undefined;
    const interval = window.setInterval(
      () => refreshOrders().catch(() => {}),
      5000,
    );
    return () => window.clearInterval(interval);
  }, [authToken, connected, refreshOrders]);

  return connected;
}

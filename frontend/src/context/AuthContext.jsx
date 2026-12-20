import socket from "../api/socket";
import { useCartStore } from "../store/cartStore";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import client from "../api/client";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const clear = () => {
    socket.disconnect();
    useCartStore.setState({ cart: { items: [] } });
    setUser(null);
  };

  useEffect(() => {
    localStorage.removeItem("gokart_token");
    let active = true;
    const check = async () => {
      try {
        const { data } = await client.get("/auth/me");
        if (active) setUser(data.user);
      } catch {
        if (active) clear();
      } finally {
        if (active) setLoading(false);
      }
    };
    check();
    window.addEventListener("session-expired", clear);
    return () => {
      active = false;
      window.removeEventListener("session-expired", clear);
    };
  }, []);

  useEffect(() => {
    if (user?.role !== "admin") return;
    let active = true;
    const verify = async () => {
      try {
        const { data } = await client.get("/auth/me");
        if (active && data.user.role !== "admin") clear();
      } catch {
        if (active) clear();
      }
    };
    const timer = setInterval(verify, 60_000);
    window.addEventListener("focus", verify);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", verify);
    };
  }, [user]);

  const login = ({ user: authUser }) => {
    clear();
    setUser(authUser);
  };

  const logout = async () => {
    await client.post("/auth/logout");
    clear();
  };

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);

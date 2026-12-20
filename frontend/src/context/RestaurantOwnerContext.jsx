import { createContext, useContext, useEffect, useState } from "react";
import client from "../api/client";
import { useAuth } from "./AuthContext";

const RestaurantOwnerContext = createContext(null);
export const useRestaurantOwner = () => useContext(RestaurantOwnerContext);

export const RestaurantOwnerProvider = ({ children }) => {
  const { user, loading } = useAuth();
  const [owner, setOwner] = useState(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    localStorage.removeItem("portalToken");
    if (loading) return;
    if (user || !location.pathname.startsWith("/portal/")) {
      setOwner(null);
      setLoading(false);
      return;
    }
    let active = true;
    client.get("/portal/profile").then(({ data }) => {
      if (active) setOwner(data.owner);
    }).catch(() => {
      if (active) setOwner(null);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [user, loading]);

  async function request(path, payload, method = "post") {
    setError("");
    try {
      const { data } = await client[method]("/portal/" + path, payload);
      return data;
    } catch (err) {
      const message = err.response?.data?.message || "Request failed";
      setError(message);
      throw new Error(message);
    }
  }

  const value = {
    owner, restaurant: owner?.restaurant, isLoading, error, isAuthenticated: !!owner && !user,
    login: async (loginId, password) => setOwner((await request("login", { loginId, password })).owner),
    register: data => request("register", data),
    logout: async () => {
      await request("logout", {});
      setOwner(null);
    },
    updateProfile: async profile => {
      const data = await request("profile", profile, "put");
      setOwner(previous => ({ ...previous, ...data.owner }));
      return data;
    },
    changePassword: (currentPassword, newPassword, confirmPassword) =>
      request("change-password", { currentPassword, newPassword, confirmPassword })
  };
  return <RestaurantOwnerContext.Provider value={value}>{children}</RestaurantOwnerContext.Provider>;
};

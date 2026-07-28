import { create } from "zustand";
import client from "../api/client";

export const useCartStore = create((set) => ({
  cart: { items: [] },
  loading: false,
  fetchCart: async () => {
    set({ loading: true });
    try {
      const { data } = await client.get("/user/cart");
      set({ cart: data.cart || { items: [] } });
    } finally {
      set({ loading: false });
    }
  },
  addToCart: async (foodItemId, quantity = 1) => {
    await client.post("/user/cart", { foodItemId, quantity });
    const { data } = await client.get("/user/cart");
    set({ cart: data.cart || { items: [] } });
  },
  updateCartItemQuantity: async (foodItemId, quantity) => {
    await client.patch(`/user/cart/${foodItemId}`, { quantity });
    const { data } = await client.get("/user/cart");
    set({ cart: data.cart || { items: [] } });
  },
  removeFromCart: async (foodItemId) => {
    await client.delete(`/user/cart/${foodItemId}`);
    const { data } = await client.get("/user/cart");
    set({ cart: data.cart || { items: [] } });
  }
}));

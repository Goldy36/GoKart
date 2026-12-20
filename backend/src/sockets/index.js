import cookieParser from "cookie-parser";
import { cookieName, resolveSession } from "../models/Session.js";
import DeliveryPartner from "../models/DeliveryPartner.js";

let ioRef = null;

export const initSocket = (io) => {
  ioRef = io;
  io.engine.use(cookieParser());
  io.use(async (socket, next) => {
    try {
      const identity = await resolveSession(socket.request.cookies[cookieName]);
      if (!identity) return next(new Error("Please sign in"));
      const { user, session } = identity;
      if (user.role === "user") socket.data.room = "user:" + user._id;
      if (session.restaurant) socket.data.room = "restaurant:" + session.restaurant;
      if (user.role === "delivery") {
        const partner = await DeliveryPartner.findOne({ user: user._id });
        if (partner) socket.data.room = "delivery:" + partner._id;
      }
      if (!socket.data.room) return next(new Error("Access denied"));
      next();
    } catch {
      next(new Error("Access denied"));
    }
  });
  io.on("connection", socket => socket.join(socket.data.room));
};

// Recheck access before sending private data, even for previously connected tabs.
async function publish(room, event, payload) {
  if (!ioRef) return;
  for (const id of ioRef.sockets.adapter.rooms.get(room) || []) {
    const socket = ioRef.sockets.sockets.get(id);
    if (!socket) continue;
    try {
      if (await resolveSession(socket.request.cookies[cookieName])) socket.emit(event, payload);
      else socket.disconnect(true);
    } catch {
      socket.disconnect(true);
    }
  }
}

export const emitOrderUpdate = (order) => {
  if (!ioRef) return;
  void publish(`user:${order.user}`, "order:update", order);
  void publish(`restaurant:${order.restaurant}`, "order:update", order);
  if (order.deliveryPartner) {
    void publish(`delivery:${order.deliveryPartner}`, "order:update", order);
  }
};

export const emitRestaurantNewOrder = (restaurantId, order) => {
  if (!ioRef) return;
  void publish(`restaurant:${restaurantId}`, "restaurant:new-order", order);
};

export const emitRestaurantNotification = (restaurantId, notification) => {
  if (!ioRef) return;
  void publish(`restaurant:${restaurantId}`, "restaurant:notification", notification);
};

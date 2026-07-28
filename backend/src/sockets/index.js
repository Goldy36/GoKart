let ioRef = null;

export const initSocket = (io) => {
  ioRef = io;
  io.on("connection", (socket) => {
    socket.on("join:user", (userId) => socket.join(`user:${userId}`));
    socket.on("join:restaurant", (restaurantId) => socket.join(`restaurant:${restaurantId}`));
    socket.on("join:delivery", (deliveryPartnerId) => socket.join(`delivery:${deliveryPartnerId}`));
    socket.on("disconnect", () => {});
  });
};

export const emitOrderUpdate = (order) => {
  if (!ioRef) return;
  ioRef.to(`user:${order.user}`).emit("order:update", order);
  ioRef.to(`restaurant:${order.restaurant}`).emit("order:update", order);
  if (order.deliveryPartner) {
    ioRef.to(`delivery:${order.deliveryPartner}`).emit("order:update", order);
  }
};

export const emitRestaurantNewOrder = (restaurantId, order) => {
  if (!ioRef) return;
  ioRef.to(`restaurant:${restaurantId}`).emit("restaurant:new-order", order);
};

export const emitRestaurantNotification = (restaurantId, notification) => {
  if (!ioRef) return;
  ioRef.to(`restaurant:${restaurantId}`).emit("restaurant:notification", notification);
};

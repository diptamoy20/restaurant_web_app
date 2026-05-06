import prisma from "./config/db.js";

export const socketHandler = (io) => {
  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    // User registers their socket (called on login/app open)
    socket.on("register", async (userId) => {
      if (!userId) return;
      await prisma.user.update({
        where: { id: userId },
        data: { socketId: socket.id, isOnline: true },
      });
      console.log(`User ${userId} registered with socket ${socket.id}`);
    });

    socket.on("disconnect", async () => {
      // Clear socket ID on disconnect
      try {
        await prisma.user.updateMany({
          where: { socketId: socket.id },
          data: { socketId: null, isOnline: false },
        });
        console.log("Client disconnected:", socket.id);
      } catch (err) {
        console.error("Socket disconnect error:", err.message);
      }
    });
  });
};

import { io } from "socket.io-client";

let socketInstance = null;

export function connectSocket(serverUrl, userId) {
  if (!userId) {
    return null;
  }

  if (!socketInstance) {
    socketInstance = io(serverUrl, { withCredentials: true });
  }

  socketInstance.off("connect");
  socketInstance.on("connect", () => {
    socketInstance.emit("register", userId);
  });

  if (socketInstance.connected) {
    socketInstance.emit("register", userId);
  }

  return socketInstance;
}

export function getSocket() {
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}

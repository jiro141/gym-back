const { WebSocketServer } = require("ws");
const { saveFingerprintToClient } = require("../controllers/fingerprintController");

function startWebSocketServer() {
  const wss = new WebSocketServer({ port: 8080 });
  console.log("🚀 Servidor WebSocket escuchando en ws://localhost:8080");

  wss.on("connection", (ws) => {
    console.log("📡 ESP32 conectado");

    ws.on("message", async (message) => {
      try {
        const data = JSON.parse(message);
        console.log("📥 Datos biométricos recibidos:", data);

        // Enviar a controlador para descifrar y guardar en DB
        await saveFingerprintToClient(data);
      } catch (err) {
        console.error("❌ Error procesando mensaje:", err);
      }
    });

    ws.on("close", () => console.log("🔌 ESP32 desconectado"));
  });
}

module.exports = { startWebSocketServer };

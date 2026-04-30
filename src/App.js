const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser"); // Aunque Express tiene su propio middleware JSON, es válido mantener esto si se usan otras configuraciones.
const sequelize = require("./config/database");

// Rutas
const userRoutes = require("./routes/userRoutes");
const clientRoutes = require("./routes/clientRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const totalPaymentRoutes = require("./routes/totalPaymentRoutes");
const rutinasRoutes = require("./routes/rutinasRoutes");
const fingerprintRoutes = require("./routes/fingerprintRoutes");

const app = express();
const PORT = process.env.PORT || 5000;
const base64 = require("base-64");

const telegramService = require("./services/telegramService");

// Inicialización del cron job (por ejemplo, para resetear asistencia)
require("./jobs/resetAttendance");

// Shim para btoa y atob en Node.js
global.btoa = function (string) {
  return base64.encode(string);
};

global.atob = function (encodedString) {
  return base64.decode(encodedString);
};

// Middleware de CORS y Body Parser
app.use(cors());
app.use(bodyParser.json());

// Endpoint para agregar chat ID de Telegram
app.get("/api/telegram/set-chat-id", async (req, res) => {
  try {
    const { token } = req.query;
    if (token !== "8648747920:AAFclvbLj7eVsZPClLjK-E9RWJOAFTwcZZs") {
      return res.status(401).json({ error: "Token inválido" });
    }

    const response = await fetch(
      `${telegramService.TELEGRAM_API}/getUpdates`
    );
    const data = await response.json();

    if (data.result && data.result.length > 0) {
      const chatId = data.result[0].message.chat.id;
      telegramService.addChatId(chatId);
      return res.json({ 
        success: true, 
        chatId,
        message: "Chat ID agregado.",
        allChatIds: telegramService.getChatIds()
      });
    }

    res.json({ 
      success: false, 
      message: "No se encontró chat ID. Envía un mensaje al bot @ferreirafitnessbot primero." 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Agregar chat ID manualmente
app.post("/api/telegram/chat-id", (req, res) => {
  const { chatId } = req.body;
  if (!chatId) {
    return res.status(400).json({ error: "chatId requerido" });
  }
  telegramService.addChatId(chatId);
  res.json({ success: true, allChatIds: telegramService.getChatIds() });
});

// Obtener todos los chat IDs
app.get("/api/telegram/chat-ids", (req, res) => {
  res.json({ chatIds: telegramService.getChatIds() });
});

// Eliminar un chat ID
app.delete("/api/telegram/chat-id/:chatId", (req, res) => {
  const { chatId } = req.params;
  telegramService.removeChatId(parseInt(chatId));
  res.json({ success: true, allChatIds: telegramService.getChatIds() });
});

// Rutas API
app.use("/api/users", userRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/payments", paymentRoutes); // Rutas para CRUD de pagos
app.use("/api/total-payments", totalPaymentRoutes);
app.use("/api/rutinas", rutinasRoutes);

// Sincronización con la base de datos y lanzamiento del servidor
sequelize
  .sync({ force: false })
  .then(() => {
    console.log("Database & tables created!");
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Unable to connect to the database:", err);
  });
process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err.message);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});

module.exports = app;

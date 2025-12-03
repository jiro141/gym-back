// =========================================================
//  fingerprintClient.js
//  Cliente WebSocket para comunicarse con el ESP32 y comparar huellas HEX
// =========================================================

const WebSocket = require("ws");

// =========================================================
//  CONFIGURACIÓN
// =========================================================
const ESP32_WS_URL = "ws://192.168.0.106/ws";
let ws = null;

let isConnected = false;
let reconnecting = false;
let lastMessageTime = null;

// Variables de huellas
let referenceFingerprint = null; // HEX
let referenceChecksum = null;
let totalComparisons = 0;

// =========================================================
//  FUNCIÓN PRINCIPAL DE CONEXIÓN
// =========================================================
function connectToESP32() {
  if (reconnecting) return;
  reconnecting = true;

  console.log(`🔗 Intentando conectar con el ESP32 en ${ESP32_WS_URL}...`);
  ws = new WebSocket(ESP32_WS_URL);

  ws.on("open", () => {
    isConnected = true;
    reconnecting = false;
    console.log("✅ Conectado al servidor WebSocket del ESP32");
  });

  ws.on("close", () => {
    isConnected = false;
    console.log("🔌 Conexión WebSocket cerrada. Reintentando en 5 segundos...");
    setTimeout(connectToESP32, 5000);
  });

  ws.on("error", (err) => {
    isConnected = false;
    console.error("❌ Error WebSocket:", err.message);
    console.log("⏳ Reintentando conexión en 5 segundos...");
    setTimeout(connectToESP32, 5000);
  });

  // =========================================================
  //  RECEPCIÓN DE MENSAJES DESDE EL ESP32
  // =========================================================
  ws.on("message", (message) => {
    try {
      lastMessageTime = new Date();
      const data = JSON.parse(message.toString());

      if (data.type !== "fingerprint_template") {
        console.log("📨 Evento no reconocido:", data.type);
        return;
      }

      // =========================================================
      //  PROCESAR TEMPLATE HEXADECIMAL
      // =========================================================
      const hexString = data.data;
      if (typeof hexString !== "string" || hexString.length !== 1024) {
        console.error("⚠️ Template inválido o longitud incorrecta.");
        return;
      }

      const checksum = calculateChecksumHex(hexString);
      console.log(`Template: ${hexString}`)
      console.log(`🖐 Nueva huella recibida (${hexString.length / 2} bytes)`);
      console.log(`🧮 Checksum: ${checksum}`);

      // =========================================================
      //  SI NO EXISTE REFERENCIA, GUARDARLA
      // =========================================================
      if (!referenceFingerprint) {
        referenceFingerprint = hexString;
        referenceChecksum = checksum;
        console.log("🆕 Huella de referencia guardada correctamente ✅");
        return;
      }

      // =========================================================
      //  COMPARAR CON REFERENCIA (HEX DIRECTO)
      // =========================================================
      totalComparisons++;
      console.log(`🔍 Comparación #${totalComparisons}`);

      const isSame = compareHexFingerprints(referenceFingerprint, hexString);
      if (isSame) {
        console.log(
          `🟢 Coincidencia detectada (Comparación #${totalComparisons})`
        );
      } else {
        console.log(`🔴 Huella diferente (Comparación #${totalComparisons})`);
      }
    } catch (err) {
      console.error("❌ Error procesando mensaje:", err);
    }
  });
}

// =========================================================
//  FUNCIÓN DE COMPARACIÓN DE HUELLAS EN HEX
// =========================================================
function compareHexFingerprints(hexA, hexB) {
  if (hexA.length !== hexB.length) {
    console.log("⚠️ Longitudes distintas, no se puede comparar.");
    return false;
  }

  let same = 0;
  for (let i = 0; i < hexA.length; i++) {
    if (hexA[i] === hexB[i]) same++;
  }

  const similarity = (same / hexA.length) * 100;
  console.log(`📊 Similitud HEX: ${similarity.toFixed(2)}%`);
  return similarity >= 95; // Umbral de coincidencia
}

// =========================================================
//  FUNCIÓN PARA CALCULAR CHECKSUM DESDE HEX
// =========================================================
function calculateChecksumHex(hexString) {
  let sum = 0;
  for (let i = 0; i < hexString.length; i += 2) {
    const byte = parseInt(hexString.substr(i, 2), 16);
    if (!isNaN(byte)) sum += byte;
  }
  return sum;
}

// =========================================================
//  MONITOR DE ESTADO (cada 10s)
// =========================================================
setInterval(() => {
  if (!isConnected) {
    console.log("📡 Estado: ❌ No conectado al ESP32");
    return;
  }

  if (lastMessageTime) {
    const diff = Math.floor((Date.now() - lastMessageTime.getTime()) / 1000);
    if (diff > 10) {
      console.log(`⏱️ No se han recibido datos en ${diff} segundos.`);
    } else {
      console.log(`✅ Último mensaje hace ${diff}s`);
    }
  } else {
    console.log("🕓 Conectado pero aún no se han recibido datos...");
  }
}, 10000);

// =========================================================
//  INICIAR CONEXIÓN AUTOMÁTICAMENTE
// =========================================================
connectToESP32();

// =========================================================
//  MANEJAR CIERRE DEL PROCESO
// =========================================================
process.on("SIGINT", () => {
  console.log("\n🧾 Estado actual:");
  if (referenceFingerprint) {
    console.log(`📌 Checksum referencia: ${referenceChecksum}`);
    console.log(`📏 Longitud HEX: ${referenceFingerprint.length}`);
  } else {
    console.log("⚠️ No se ha recibido huella de referencia aún.");
  }
  console.log(`🔁 Comparaciones totales: ${totalComparisons}`);
  console.log("👋 Cerrando cliente...");
  process.exit();
});

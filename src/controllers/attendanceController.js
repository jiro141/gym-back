const Client = require("../models/client");
const Attendance = require("../models/attendance");
const { Sequelize } = require("sequelize");

// Convierte array a JSON
function descriptorToJson(descriptorArray) {
  return descriptorArray.reduce((json, value, index) => {
    json[index] = value;
    return json;
  }, {});
}

// Convierte JSON a Float32Array
function jsonToDescriptor(json) {
  const values = Object.values(json).map(parseFloat);
  return new Float32Array(values);
}

// Carga clientes con fingerprintData válido
async function loadClientsWithFingerprints() {
  return await Client.findAll({
    where: {
      fingerprintData: { [Sequelize.Op.not]: null },
    },
  });
}

// Controlador principal
exports.markAttendance = async (req, res) => {
  try {
    const { idNumber, fingerprintData = null } = req.body;
    let client;

    // Si se envía ID, buscar directamente
    if (idNumber) {
      client = await Client.findOne({ where: { idNumber } });

      if (!client) {
        return res.status(404).json({ error: "Client not found by idNumber" });
      }
    } 
    // Si se envía fingerprintData, (por ahora solo validar)
    else if (fingerprintData) {
      console.warn("Fingerprint recognition not implemented yet.");
      return res
        .status(501)
        .json({ error: "Fingerprint comparison not yet implemented" });
    } 
    else {
      return res
        .status(400)
        .json({ error: "Either idNumber or fingerprintData must be provided" });
    }

    // Registrar asistencia
    const newAttendance = await Attendance.create({
      date: new Date(),
      userId: client.id,
    });

    client.attendance = true;
    await client.save();

    res.status(200).json({
      message: "Attendance marked successfully",
      client,
      attendance: newAttendance,
    });
  } catch (error) {
    console.error("Error en markAttendance:", error);
    res.status(500).json({ error: error.toString() });
  }
};

const crypto = require("crypto");

const AES_KEY = Buffer.from("24617941495F4B65795F313233212A23", "hex"); // clave idéntica al ESP32
const AES_IV = Buffer.alloc(16, 0);

function decryptTemplate(base64Data) {
  try {
    const encryptedData = Buffer.from(base64Data, "base64");
    const decipher = crypto.createDecipheriv("aes-128-ecb", AES_KEY, AES_IV);
    decipher.setAutoPadding(true);
    const decrypted = Buffer.concat([
      decipher.update(encryptedData),
      decipher.final(),
    ]);
    return decrypted;
  } catch (err) {
    console.error("❌ Error descifrando template:", err);
    return null;
  }
}

module.exports = { decryptTemplate };

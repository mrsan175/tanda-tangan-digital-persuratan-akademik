// Code Untuk Enkripsi Data
const crypto = require("crypto");

const encrypt = (data) => {
  const algorithm = "aes-128-cbc";
  const encryptionKeys = process.env.SECRET_KEY;
  const iv = crypto.randomBytes(16);
  const key = Buffer.from(encryptionKeys, "hex");
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(data, "utf8"),
    cipher.final(),
  ]);
  const ivBase64 = iv.toString("base64");
  const encryptedBase64 = encrypted.toString("base64");
  return ivBase64 + ":" + encryptedBase64;
};

const decrypt = (encryptedData) => {
  if (!encryptedData || !encryptedData.includes(":")) {
    return null;
  }

  try {
    const algorithm = "aes-128-cbc";
    const encryptionKeys = process.env.SECRET_KEY;

    if (!encryptionKeys) {
      return null;
    }

    const [ivBase64, encryptedBase64] = encryptedData.split(":");
    const iv = Buffer.from(ivBase64, "base64");
    const encrypted = Buffer.from(encryptedBase64, "base64");
    const key = Buffer.from(encryptionKeys, "hex");

    const decipher = crypto.createDecipheriv(algorithm, key, iv);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);

    return decrypted.toString("utf8");
  } catch (error) {
    return null;
  }
};

const decryptAndDecompress = (encryptedData) => {
  if (!encryptedData || !encryptedData.includes(":")) {
    return null;
  }

  try {
    const algorithm = "aes-128-cbc";
    const encryptionKeys = process.env.SECRET_KEY;
    const pako = require("pako");

    if (!encryptionKeys) {
      return null;
    }

    const [ivBase64, encryptedBase64] = encryptedData.split(":");

    // 🔒 SECURITY FIX 1: Validate Base64 format strictly
    if (!isValidBase64(ivBase64) || !isValidBase64(encryptedBase64)) {
      return null;
    }

    const iv = Buffer.from(ivBase64, "base64");
    const encrypted = Buffer.from(encryptedBase64, "base64");

    // 🔒 SECURITY FIX 2: Validate IV length (must be exactly 16 bytes for AES)
    if (iv.length !== 16) {
      return null;
    }

    // 🔒 SECURITY FIX 3: Validate minimum ciphertext length
    if (encrypted.length < 16 || encrypted.length % 16 !== 0) {
      return null;
    }

    const key = Buffer.from(encryptionKeys, "hex");

    const decipher = crypto.createDecipheriv(algorithm, key, iv);

    let decrypted;
    try {
      decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    } catch (decryptError) {
      return null;
    }

    // Convert Buffer to Uint8Array for pako compatibility
    const decryptedArray = new Uint8Array(decrypted);

    // 🔒 SECURITY FIX 4: Validate decompression
    let decompressedData;
    try {
      decompressedData = pako.inflateRaw(decryptedArray, { to: "string" });
    } catch (decompressError) {
      return null;
    }

    // 🔒 SECURITY FIX 5: Validate decompressed data format
    if (!isValidDecompressedFormat(decompressedData)) {
      return null;
    }

    return decompressedData;
  } catch (error) {
    return null;
  }
};

// Helper functions for security validation
function isValidBase64(str) {
  if (!str || typeof str !== "string") return false;

  // Base64 regex: only A-Z, a-z, 0-9, +, /, = (padding)
  const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;

  if (!base64Regex.test(str)) return false;

  // Check padding rules
  if (str.includes("=")) {
    const paddingIndex = str.indexOf("=");
    // Padding can only be at the end
    const afterPadding = str.slice(paddingIndex);
    if (afterPadding.replace(/=/g, "").length > 0) return false;
    // Max 2 padding chars
    if (str.length - paddingIndex > 2) return false;
  }

  return true;
}

function isValidDecompressedFormat(data) {
  if (!data || typeof data !== "string") return false;

  // Should contain expected delimiters
  if (!data.includes("#") || !data.includes(":")) return false;

  // Should have minimum reasonable length
  if (data.length < 20) return false;

  // Should not contain obvious corruption indicators
  if (data.includes("\0") || data.includes("\uFFFD")) return false;

  return true;
}

module.exports = { encrypt, decrypt, decryptAndDecompress };

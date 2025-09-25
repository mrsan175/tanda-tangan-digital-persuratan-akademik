// Code Untuk Generate QR Code

const QRCode = require("qrcode");
const fs = require("fs");
const path = require("path");

const generateQRCodeWithImage = async (data, customPath = null) => {
  try {
    const qrCodeDir = path.resolve(__dirname, "../templates/qr-code");
    const qrOutputPath = customPath || path.join(qrCodeDir, "qr-code.png");

    const outputDir = path.dirname(qrOutputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    await QRCode.toFile(qrOutputPath, data, {
      width: 300,
      margin: 2,
    });

    return qrOutputPath;
  } catch (error) {
    console.error("Error generating QR Code:", error);
    throw new Error("Gagal menghasilkan QR Code");
  }
};

module.exports = {
  generateQRCodeWithImage,
  generateQRCode: generateQRCodeWithImage,
};

const generateDocument = require("../utils/generate-document");
const generateFieldData = require("./fields");
const path = require("path");

const serviceDocument = async ({ type, data, otp }) => {
  try {
    const documentData = await generateFieldData(type, data);
    if (!documentData || Object.keys(documentData).length === 0) {
      throw new Error(
        `Field untuk dokumen dengan tipe "${type}" tidak ditemukan.`
      );
    }

    const { filePath, no_surat, qrCode } = await generateDocument(
      type,
      documentData
    );

    // Get file name from path
    const fileName = path.basename(filePath);

    // Convert absolute paths to relative paths for API response
    const relativeFilePath = filePath
      .replace(__dirname.replace("services", ""), "")
      .replace(/\\/g, "/");
    const relativeQRPath = qrCode
      .replace(__dirname.replace("services", ""), "")
      .replace(/\\/g, "/");

    return {
      success: true,
      message: "Dokumen berhasil dibuat",
      filePath: relativeFilePath,
      fileName: fileName,
      no_surat: no_surat,
      qrCodePath: relativeQRPath,
      timestamp: new Date().toISOString(),
      documentType: type.toUpperCase(),
    };
  } catch (error) {
    throw new Error(
      `Terjadi kesalahan dalam proses pembuatan dokumen ${type.toUpperCase()}: ${
        error.message
      }`
    );
  }
};

module.exports = {
  serviceDocument,
};

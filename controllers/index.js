const { serviceDocument } = require("../services");
const {
  allDocumet,
  createDocument,
  deleteDocument,
  document,
  editDocument,
} = require("../services/documents");

const generateDocument = async (req, res) => {
  try {
    const { type, otp } = req.params;
    const data = req.body;

    console.log(`Generating document type: ${type}`);
    console.log("Request data:", JSON.stringify(data, null, 2));

    const result = await serviceDocument({ type, otp, data });

    console.log("Document generated successfully:", result);
    res.json(result);
  } catch (error) {
    console.error("Error generating document:", error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: "Failed to generate document",
    });
  }
};

const allDocuments = async (req, res) => {
  try {
    const result = await allDocumet();
    res.status(200).json({
      data: result,
      status: "success",
      message: "Data berhasil diambil",
    });
  } catch (error) {
    res.status(500).send("Server mengalami masalah");
  }
};

const getDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await document(id);
    res.status(200).json({
      data: result,
      status: "success",
      message: "Data berhasil diambil",
    });
  } catch (error) {
    res.status(500).send("Server mengalami masalah");
  }
};

const createDocuments = async (req, res) => {
  try {
    const { data, include } = req.body;
    const result = await createDocument(data, include);
    res.status(200).json({
      data: result,
      status: "success",
      message: "Data berhasil ditambahkan",
    });
  } catch (error) {
    res.status(500).send("Server mengalami masalah");
  }
};

const updateDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;
    const result = await editDocument(id, data);
    res.status(200).json({
      data: result,
      status: "success",
      message: "Data berhasil diubah",
    });
  } catch (error) {
    res.status(500).send("Server mengalami masalah");
  }
};

const removeDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await deleteDocument(id);
    res.status(200).json({
      data: result,
      status: "success",
      message: "Data berhasil dihapus",
    });
  } catch (error) {
    res.status(500).send("Server mengalami masalah");
  }
};

module.exports = {
  generateDocument,
  allDocuments,
  getDocument,
  createDocuments,
  updateDocument,
  removeDocument,
};

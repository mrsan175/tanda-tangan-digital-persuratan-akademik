const express = require("express");
const router = express.Router();
const path = require("path");
const fs = require("fs");
const {
  generateDocument,
  allDocuments,
  getDocument,
  createDocuments,
  updateDocument,
  removeDocument,
} = require("../controllers");

// router.post('/request-document', sendVerificationCode);

// generate document
router.post("/generate-document/:type", generateDocument);

// Download routes
router.get("/download/docx/:filePath(*)", (req, res) => {
  try {
    const filePath = decodeURIComponent(req.params.filePath);
    const fullPath = path.join(__dirname, "..", filePath);

    if (fs.existsSync(fullPath)) {
      const fileName = path.basename(fullPath);
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${fileName}"`
      );
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      );
      res.sendFile(fullPath);
    } else {
      res.status(404).json({ error: "File not found" });
    }
  } catch (error) {
    console.error("Download DOCX error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/download/pdf/:filePath(*)", (req, res) => {
  try {
    const filePath = decodeURIComponent(req.params.filePath);
    const fullPath = path.join(__dirname, "..", filePath);

    if (fs.existsSync(fullPath)) {
      const fileName = path.basename(fullPath);
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${fileName}"`
      );
      res.setHeader("Content-Type", "application/pdf");
      res.sendFile(fullPath);
    } else {
      res.status(404).json({ error: "PDF file not found" });
    }
  } catch (error) {
    console.error("Download PDF error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// QR Code route
router.get("/templates/qr-code/:filename", (req, res) => {
  try {
    const filename = req.params.filename;
    const qrCodePath = path.join(
      __dirname,
      "..",
      "templates",
      "qr-code",
      filename
    );

    if (fs.existsSync(qrCodePath)) {
      res.setHeader("Content-Type", "image/png");
      res.sendFile(qrCodePath);
    } else {
      res.status(404).json({ error: "QR Code not found" });
    }
  } catch (error) {
    console.error("QR Code serving error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Print preview route - convert DOCX to HTML for printing
router.get("/print-preview/:filePath(*)", async (req, res) => {
  try {
    const mammoth = require("mammoth");
    const filePath = decodeURIComponent(req.params.filePath);
    const fullPath = path.join(__dirname, "..", filePath);

    if (!fs.existsSync(fullPath)) {
      return res.status(404).send(`
        <html>
          <body>
            <h1>File tidak ditemukan</h1>
            <p>File ${filePath} tidak dapat ditemukan.</p>
          </body>
        </html>
      `);
    }

    // Convert DOCX to HTML
    const result = await mammoth.convertToHtml({ path: fullPath });
    const htmlContent = result.value;

    // Create print-friendly HTML
    const printHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Print Preview - ${path.basename(filePath)}</title>
        <style>
          body {
            font-family: 'Times New Roman', serif;
            max-width: 210mm;
            margin: 0 auto;
            padding: 20mm;
            line-height: 1.6;
            color: #000;
            background: white;
          }
          
          .print-header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
          }
          
          .print-controls {
            position: fixed;
            top: 10px;
            right: 10px;
            background: #f0f0f0;
            padding: 10px;
            border-radius: 5px;
            z-index: 1000;
          }
          
          .print-controls button {
            margin: 5px;
            padding: 8px 15px;
            background: #007bff;
            color: white;
            border: none;
            border-radius: 3px;
            cursor: pointer;
          }
          
          .print-controls button:hover {
            background: #0056b3;
          }
          
          .document-content {
            margin: 20px 0;
          }
          
          @media print {
            .print-controls {
              display: none !important;
            }
            
            body {
              margin: 0;
              padding: 15mm;
            }
            
            .print-header {
              border-bottom: 1px solid #333;
              margin-bottom: 20px;
            }
          }
          
          @page {
            size: A4;
            margin: 20mm;
          }
          
          /* Style for document content */
          .document-content p {
            margin: 10px 0;
            text-align: justify;
          }
          
          .document-content table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
          }
          
          .document-content table td,
          .document-content table th {
            border: 1px solid #333;
            padding: 8px;
            text-align: left;
          }
          
          .document-content table th {
            background-color: #f5f5f5;
            font-weight: bold;
          }
        </style>
        <script>
          function printDoc() {
            window.print();
          }
          
          function closeWindow() {
            window.close();
          }
        </script>
      </head>
      <body>
        <div class="print-controls">
          <button onclick="printDoc()">🖨️ Print</button>
          <button onclick="closeWindow()">❌ Tutup</button>
        </div>
        
        <div class="print-header">
          <h2>DOKUMEN KKP - PT. IDE KREATIF ASIA</h2>
          <p><strong>File:</strong> ${path.basename(filePath)}</p>
          <p><strong>Generated:</strong> ${new Date().toLocaleDateString(
            "id-ID"
          )}</p>
        </div>
        
        <div class="document-content">
          ${htmlContent}
        </div>
        
        <div style="margin-top: 40px; text-align: center; font-size: 12px; color: #666;">
          <p>Dokumen ini dibuat secara otomatis oleh sistem Generator Dokumen KKP</p>
          <p>© ${new Date().getFullYear()} PT. Ide Kreatif Asia - Program Studi Informatika</p>
        </div>
      </body>
      </html>
    `;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(printHtml);
  } catch (error) {
    console.error("Print preview error:", error);
    res.status(500).send(`
      <html>
        <body>
          <h1>Error</h1>
          <p>Gagal memuat preview dokumen: ${error.message}</p>
          <p>Silakan coba download file DOCX untuk melihat dokumen.</p>
        </body>
      </html>
    `);
  }
});

// Download QR Code route
router.get("/download/qrcode/:filePath(*)", (req, res) => {
  try {
    const filePath = decodeURIComponent(req.params.filePath);
    const fullPath = path.join(__dirname, "..", filePath);

    if (fs.existsSync(fullPath)) {
      const fileName = path.basename(fullPath);
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${fileName}"`
      );
      res.setHeader("Content-Type", "image/png");
      res.sendFile(fullPath);
    } else {
      res.status(404).json({ error: "QR Code file not found" });
    }
  } catch (error) {
    console.error("Download QR Code error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Convert to PDF route
router.post("/convert-to-pdf", async (req, res) => {
  try {
    const { filePath, fileName } = req.body;

    if (!filePath || !fileName) {
      return res.status(400).json({
        success: false,
        error: "FilePath and fileName are required",
      });
    }

    // Import the PDF conversion utility
    const { convertToPDF } = require("../utils/convert-to-pdf");

    const fullPath = path.join(__dirname, "..", filePath);
    const pdfFileName = fileName.replace(".docx", ".pdf");
    const pdfPath = path.join(path.dirname(fullPath), pdfFileName);

    console.log("Converting DOCX to PDF:", fullPath);

    try {
      // Convert DOCX to PDF
      const result = await convertToPDF(fullPath, pdfPath);

      if (result.success) {
        res.json({
          success: true,
          pdfPath: pdfPath
            .replace(__dirname + "\\..\\", "")
            .replace(/\\/g, "/"),
          pdfFileName: pdfFileName,
          method: result.method || "LibreOffice",
          message: `Successfully converted to PDF using ${
            result.method || "LibreOffice"
          }`,
        });
      } else {
        throw new Error(result.error || "PDF conversion failed");
      }
    } catch (conversionError) {
      console.error("PDF conversion failed:", conversionError.message);

      // Return fallback response with instructions
      res.status(422).json({
        success: false,
        fallback: true,
        error: "PDF conversion tidak tersedia",
        message: "LibreOffice tidak terdeteksi pada sistem",
        instructions: {
          windows:
            "Install LibreOffice dari https://libreoffice.org untuk fitur PDF",
          alternative: "Gunakan Microsoft Word untuk convert DOCX ke PDF",
          steps: [
            "Download file DOCX",
            "Buka di Microsoft Word",
            "File → Save As → PDF",
            "Atau gunakan online converter seperti SmallPDF",
          ],
        },
      });
    }
  } catch (error) {
    console.error("Convert to PDF error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error: " + error.message,
    });
  }
});

// document routes
router.get("/documents", allDocuments);
router.get("/document/:id", getDocument);
router.put("/document/:id", updateDocument);
router.post("/document", createDocuments);
router.delete("/document/:id", removeDocument);

module.exports = router;

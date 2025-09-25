const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");

// Try to use docx-pdf library
let docxPdf;
try {
  docxPdf = require("docx-pdf");
} catch (error) {
  console.log("docx-pdf not available");
}

// Try to use libreoffice-convert library
let libre;
try {
  libre = require("libreoffice-convert");
} catch (error) {
  console.log("libreoffice-convert not available");
}

/**
 * Create a user-friendly fallback PDF
 */
function createInformativePDF(inputPath, outputPath) {
  const fileName = path.basename(inputPath, ".docx");
  const fallbackContent = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
/Resources <<
/Font <<
/F1 5 0 R
/F2 6 0 R
>>
>>
>>
endobj

4 0 obj
<<
/Length 400
>>
stream
BT
/F2 16 Tf
50 720 Td
(PDF CONVERSION NOTIFICATION) Tj
0 -40 Td
/F1 12 Tf
(Document: ${fileName}.docx) Tj
0 -25 Td
(PDF conversion is not available on this system.) Tj
0 -30 Td
(To get the PDF version of this document:) Tj
0 -25 Td
(1. Download the DOCX file) Tj
0 -20 Td
(2. Open in Microsoft Word) Tj
0 -20 Td
(3. File > Save As > PDF) Tj
0 -30 Td
(Alternative options:) Tj
0 -20 Td
(- Use Google Docs: Upload DOCX > Download as PDF) Tj
0 -20 Td
(- Online converters: SmallPDF, ILovePDF, etc.) Tj
0 -20 Td
(- Install LibreOffice for automatic conversion) Tj
0 -40 Td
(The DOCX file contains all the content and formatting.) Tj
ET
endstream
endobj

5 0 obj
<<
/Type /Font
/Subtype /Type1
/BaseFont /Helvetica
>>
endobj

6 0 obj
<<
/Type /Font
/Subtype /Type1
/BaseFont /Helvetica-Bold
>>
endobj

xref
0 7
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000250 00000 n 
0000000700 00000 n 
0000000757 00000 n 
trailer
<<
/Size 7
/Root 1 0 R
>>
startxref
819
%%EOF`;

  try {
    fs.writeFileSync(outputPath, fallbackContent);
    return true;
  } catch (error) {
    console.error("Failed to create informative PDF:", error);
    return false;
  }
}

/**
 * Try docx-pdf conversion with proper error handling
 */
function tryDocxPdfConversion(inputPath, outputPath) {
  return new Promise((resolve) => {
    if (!docxPdf) {
      resolve({ success: false, error: "docx-pdf library not available" });
      return;
    }

    console.log("Attempting PDF conversion with docx-pdf...");

    const options = {
      format: "Letter",
      orientation: "portrait",
      border: "10mm",
      timeout: 30000,
    };

    docxPdf(inputPath, outputPath, options, (err, result) => {
      if (err) {
        console.log("docx-pdf conversion failed:", err.message);
        resolve({ success: false, error: err.message });
      } else {
        // Verify the output file
        if (fs.existsSync(outputPath)) {
          const stats = fs.statSync(outputPath);
          if (stats.size > 1000) {
            console.log(
              `PDF conversion successful: ${outputPath} (${stats.size} bytes)`
            );
            resolve({
              success: true,
              outputPath: outputPath,
              method: "docx-pdf",
              size: stats.size,
            });
          } else {
            console.log("PDF file too small, likely empty or corrupted");
            fs.unlinkSync(outputPath);
            resolve({
              success: false,
              error: "Generated PDF file is too small",
            });
          }
        } else {
          console.log("PDF conversion completed but output file not found");
          resolve({ success: false, error: "Output file not created" });
        }
      }
    });
  });
}

/**
 * Try libreoffice-convert library
 */
function tryLibreOfficeConversion(inputPath, outputPath) {
  return new Promise((resolve) => {
    if (!libre) {
      resolve({
        success: false,
        error: "libreoffice-convert library not available",
      });
      return;
    }

    console.log("Attempting PDF conversion with libreoffice-convert...");

    try {
      const docxBuffer = fs.readFileSync(inputPath);

      libre.convert(docxBuffer, ".pdf", undefined, (err, pdfBuffer) => {
        if (err) {
          console.log("libreoffice-convert failed:", err.message);
          resolve({ success: false, error: err.message });
        } else {
          try {
            fs.writeFileSync(outputPath, pdfBuffer);
            const stats = fs.statSync(outputPath);

            if (stats.size > 1000) {
              console.log(
                `PDF conversion successful: ${outputPath} (${stats.size} bytes)`
              );
              resolve({
                success: true,
                outputPath: outputPath,
                method: "libreoffice-convert",
                size: stats.size,
              });
            } else {
              console.log("Generated PDF is too small");
              fs.unlinkSync(outputPath);
              resolve({
                success: false,
                error: "Generated PDF file is too small",
              });
            }
          } catch (writeError) {
            console.log("Failed to write PDF file:", writeError.message);
            resolve({ success: false, error: writeError.message });
          }
        }
      });
    } catch (error) {
      console.log("Error reading DOCX file:", error.message);
      resolve({ success: false, error: error.message });
    }
  });
}

/**
 * Main PDF conversion function
 */
const convertToPDF = async (inputPath, outputPath) => {
  // Validate input
  if (!fs.existsSync(inputPath)) {
    return {
      success: false,
      error: "Input file tidak ditemukan",
    };
  }

  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  console.log(`Converting DOCX to PDF: ${inputPath} -> ${outputPath}`);

  // Try Method 1: docx-pdf library
  const docxPdfResult = await tryDocxPdfConversion(inputPath, outputPath);
  if (docxPdfResult.success) {
    return {
      success: true,
      outputPath: outputPath,
      message: "Berhasil dikonversi ke PDF menggunakan docx-pdf",
      method: docxPdfResult.method,
      size: docxPdfResult.size,
    };
  }

  // Try Method 2: libreoffice-convert library
  const libreResult = await tryLibreOfficeConversion(inputPath, outputPath);
  if (libreResult.success) {
    return {
      success: true,
      outputPath: outputPath,
      message: "Berhasil dikonversi ke PDF menggunakan libreoffice-convert",
      method: libreResult.method,
      size: libreResult.size,
    };
  }

  // All methods failed - create informative fallback PDF
  console.log(
    "All PDF conversion methods failed, creating informative fallback PDF"
  );
  const fallbackCreated = createInformativePDF(inputPath, outputPath);

  if (fallbackCreated) {
    return {
      success: false,
      fallback: true,
      outputPath: outputPath,
      error: "PDF conversion tidak tersedia pada sistem ini",
      message:
        "File informasi PDF dibuat - silakan download DOCX untuk dokumen lengkap",
      instructions: {
        title: "Cara convert ke PDF:",
        steps: [
          "Download file DOCX",
          "Buka di Microsoft Word",
          "File → Save As → PDF",
          "Atau gunakan online converter",
        ],
        alternatives: [
          "Google Docs: Upload DOCX → Download as PDF",
          "Online: SmallPDF, ILovePDF, PDF24",
          "Install LibreOffice untuk auto conversion",
        ],
      },
    };
  } else {
    return {
      success: false,
      error: "Gagal membuat PDF dan fallback PDF",
      message: "Silakan gunakan file DOCX - semua konten tersedia di file DOCX",
    };
  }
};

/**
 * Legacy function for backward compatibility
 */
const convertDocxToPdf = (inputPath, outputDir) => {
  const outputFileName = path.basename(inputPath, ".docx") + ".pdf";
  const outputPath = path.join(outputDir, outputFileName);

  return convertToPDF(inputPath, outputPath).then((result) => {
    if (result.success) {
      return result.outputPath;
    } else {
      throw new Error(result.error);
    }
  });
};

module.exports = {
  convertToPDF,
  convertDocxToPdf,
};

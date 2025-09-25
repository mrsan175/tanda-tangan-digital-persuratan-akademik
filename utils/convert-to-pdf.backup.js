const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");

// Try to use libreoffice-convert library as primary method
let libre;
try {
  libre = require("libreoffice-convert");
} catch (error) {
  console.log("libreoffice-convert not available");
}

// Try to use docx-pdf as secondary method
let docxPdf;
try {
  docxPdf = require("docx-pdf");
} catch (error) {
  console.log("docx-pdf not available");
}

// Simple function to create a fallback PDF if all conversions fail
function createFallbackPDF(inputPath, outputPath) {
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
>>
>>
>>
endobj

4 0 obj
<<
/Length 100
>>
stream
BT
/F1 12 Tf
50 700 Td
(PDF Conversion Failed - Please use DOCX file) Tj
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

xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000250 00000 n 
0000000400 00000 n 
trailer
<<
/Size 6
/Root 1 0 R
>>
startxref
474
%%EOF`;

  try {
    fs.writeFileSync(outputPath, fallbackContent);
    return true;
  } catch (error) {
    console.error("Failed to create fallback PDF:", error);
    return false;
  }
}

/**
 * Konversi file Word (.docx) ke PDF menggunakan multiple methods
 * @param {string} inputPath - Path file input .docx
 * @param {string} outputPath - Path lengkap untuk file output .pdf
 * @returns {Promise<Object>} Result object dengan status dan informasi
 */
const convertToPDF = async (inputPath, outputPath) => {
  // Validasi input file
  if (!fs.existsSync(inputPath)) {
    return {
      success: false,
      error: "Input file tidak ditemukan",
    };
  }

  const outputDir = path.dirname(outputPath);

  // Buat direktori output jika belum ada
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Method 1: Try libreoffice-convert library
  if (libre) {
    try {
      console.log(
        "Converting DOCX to PDF using libreoffice-convert library..."
      );

      const docxBuffer = fs.readFileSync(inputPath);

      return new Promise((resolve) => {
        libre.convert(docxBuffer, ".pdf", undefined, (err, pdfBuffer) => {
          if (err) {
            console.log("libreoffice-convert failed:", err.message);
            // Create fallback PDF
            createFallbackPDF(inputPath, outputPath);
            resolve({
              success: false,
              fallback: true,
              error: "PDF conversion failed - fallback PDF created",
              outputPath: outputPath,
              message:
                "PDF conversion tidak berhasil, silakan gunakan file DOCX",
            });
          } else {
            try {
              fs.writeFileSync(outputPath, pdfBuffer);

              // Validate PDF file
              const stats = fs.statSync(outputPath);
              if (stats.size < 1000) {
                console.log("PDF file too small, likely corrupted");
                createFallbackPDF(inputPath, outputPath);
                resolve({
                  success: false,
                  fallback: true,
                  error: "PDF conversion produced invalid file",
                  outputPath: outputPath,
                  message:
                    "PDF conversion tidak berhasil, silakan gunakan file DOCX",
                });
              } else {
                console.log(
                  `PDF conversion successful using library: ${outputPath}`
                );
                resolve({
                  success: true,
                  outputPath: outputPath,
                  message:
                    "Berhasil dikonversi ke PDF menggunakan libreoffice-convert",
                  method: "libreoffice-convert library",
                });
              }
            } catch (writeError) {
              console.log("Failed to write PDF file:", writeError.message);
              createFallbackPDF(inputPath, outputPath);
              resolve({
                success: false,
                fallback: true,
                error: "Failed to write PDF file",
                outputPath: outputPath,
                message:
                  "PDF conversion tidak berhasil, silakan gunakan file DOCX",
              });
            }
          }
        });
      });
    } catch (error) {
      console.log("libreoffice-convert error:", error.message);
    }
  }

  // If libreoffice-convert is not available, try LibreOffice command line
  const commandResult = await tryLibreOfficeCommand(inputPath, outputPath);

  if (!commandResult.success) {
    // Create fallback PDF as last resort
    createFallbackPDF(inputPath, outputPath);
    return {
      success: false,
      fallback: true,
      error: "All PDF conversion methods failed",
      outputPath: outputPath,
      message:
        "PDF conversion tidak tersedia - silakan gunakan file DOCX atau install LibreOffice",
      instructions: {
        windows: "Download LibreOffice dari https://libreoffice.org",
        alternative: "Atau gunakan Microsoft Word untuk convert DOCX ke PDF",
      },
    };
  }

  return commandResult;
};

/**
 * Try LibreOffice command line with Windows path detection
 */
async function tryLibreOfficeCommand(inputPath, outputPath) {
  const outputDir = path.dirname(outputPath);

  // Common LibreOffice installation paths on Windows
  const possiblePaths = [
    "libreoffice",
    '"C:\\Program Files\\LibreOffice\\program\\soffice.exe"',
    '"C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe"',
    "soffice",
    '"C:\\Program Files\\LibreOffice\\program\\soffice.com"',
  ];

  for (const libreOfficePath of possiblePaths) {
    try {
      const command = `${libreOfficePath} --headless --convert-to pdf --outdir "${outputDir}" "${inputPath}"`;
      console.log(`Trying LibreOffice command: ${command}`);

      const result = await executeCommand(command);

      if (result.success) {
        // Check if PDF was created
        const expectedPdfName = path.basename(inputPath, ".docx") + ".pdf";
        const actualPdfPath = path.join(outputDir, expectedPdfName);

        if (fs.existsSync(actualPdfPath)) {
          // Rename if necessary
          if (actualPdfPath !== outputPath) {
            try {
              fs.renameSync(actualPdfPath, outputPath);
            } catch (renameError) {
              console.warn("Could not rename PDF file:", renameError.message);
            }
          }

          console.log(
            `PDF conversion successful using LibreOffice: ${outputPath}`
          );
          return {
            success: true,
            outputPath: outputPath,
            message: "Berhasil dikonversi ke PDF menggunakan LibreOffice",
            method: "LibreOffice command line",
          };
        }
      }
    } catch (error) {
      console.log(`LibreOffice path ${libreOfficePath} failed:`, error.message);
      continue;
    }
  }

  // All methods failed
  return {
    success: false,
    error:
      "Konversi PDF gagal. Silakan install LibreOffice atau gunakan file DOCX.",
    fallback: true,
    originalPath: inputPath,
    instructions: {
      windows: "Download LibreOffice dari https://libreoffice.org",
      alternative: "Atau gunakan Microsoft Word untuk convert DOCX ke PDF",
    },
  };
}

/**
 * Execute command with promise
 */
function executeCommand(command) {
  return new Promise((resolve) => {
    exec(command, (error, stdout, stderr) => {
      if (error) {
        resolve({ success: false, error: error.message, stderr });
      } else {
        resolve({ success: true, stdout, stderr });
      }
    });
  });
}

/**
 * Legacy function untuk backward compatibility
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

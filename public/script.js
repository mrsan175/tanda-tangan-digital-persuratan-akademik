// Global variables
let currentDocument = null;
let currentQRCode = null;

// Show PDF installation instructions
function showPDFInstructions(instructions) {
  // Create modal if it doesn't exist
  if (!document.getElementById("pdfInstructionsModal")) {
    const modalHTML = `
        <div class="modal fade" id="pdfInstructionsModal" tabindex="-1" aria-labelledby="pdfInstructionsModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header bg-warning text-dark">
                        <h5 class="modal-title" id="pdfInstructionsModalLabel">
                            <i class="fas fa-exclamation-triangle me-2"></i>
                            PDF Conversion Tidak Tersedia
                        </h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body">
                        <div class="alert alert-info">
                            <h6 class="alert-heading">Untuk mengaktifkan fitur PDF:</h6>
                            <div id="pdfInstructionContent"></div>
                        </div>
                        <div class="alert alert-success">
                            <h6 class="alert-heading">Alternatif:</h6>
                            <ul class="mb-0">
                                <li>Download file DOCX dan buka di Microsoft Word</li>
                                <li>Di Word: File → Save As → PDF</li>
                                <li>Atau gunakan online converter seperti SmallPDF</li>
                            </ul>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-primary" onclick="downloadDOCX()">
                            <i class="fas fa-download me-2"></i>Download DOCX
                        </button>
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Tutup</button>
                    </div>
                </div>
            </div>
        </div>`;
    document.body.insertAdjacentHTML("beforeend", modalHTML);
  }

  // Update content
  const contentDiv = document.getElementById("pdfInstructionContent");
  let content = "";

  if (instructions) {
    if (instructions.windows) {
      content += `<p><strong>Windows:</strong> ${instructions.windows}</p>`;
    }
    if (instructions.alternative) {
      content += `<p><strong>Alternatif:</strong> ${instructions.alternative}</p>`;
    }
    if (instructions.steps) {
      content += "<ol>";
      instructions.steps.forEach((step) => {
        content += `<li>${step}</li>`;
      });
      content += "</ol>";
    }
  } else {
    content = `
            <ol>
                <li>Download dan install LibreOffice dari <a href="https://libreoffice.org" target="_blank">https://libreoffice.org</a></li>
                <li>Restart aplikasi setelah instalasi</li>
                <li>Coba lagi fitur PDF</li>
            </ol>
        `;
  }

  contentDiv.innerHTML = content;

  // Show modal
  const modal = new bootstrap.Modal(
    document.getElementById("pdfInstructionsModal")
  );
  modal.show();
}

// API Configuration
const API_BASE_URL = "http://localhost:8001/api";

// DOM Elements
const documentForm = document.getElementById("documentForm");
const loadingSection = document.getElementById("loadingSection");
const resultSection = document.getElementById("resultSection");
const qrCodeImage = document.getElementById("qrCodeImage");
const fileName = document.getElementById("fileName");

// Initialize the application
document.addEventListener("DOMContentLoaded", function () {
  console.log("Document Generator App Initialized");

  // Add default student if none exists
  const studentsContainer = document.getElementById("studentsContainer");
  if (studentsContainer.children.length === 0) {
    addStudent();
  }

  // Form submission handler
  documentForm.addEventListener("submit", handleFormSubmit);

  // Add sample data for testing
  fillSampleData();
});

// Fill sample data for easy testing
function fillSampleData() {
  document.getElementById("kepada").value =
    "Bapak/Ibu Pimpinan PT. Ide Kreatif Asia";
  document.getElementById("tempat_tujuan").value = "PT. Ide Kreatif Asia";
  document.getElementById("nama_prodi").value = "Informatika";
  document.getElementById("nama_ttd").value = "Bapak Rektor";

  // Fill student data
  const studentNames = document.querySelectorAll(".student-name");
  const studentNims = document.querySelectorAll(".student-nim");

  if (studentNames.length > 0) {
    studentNames[0].value = "Muhammad Ikhsan Nur";
    studentNims[0].value = "105841100820";
  }
}

// Add new student row
function addStudent() {
  const studentsContainer = document.getElementById("studentsContainer");
  const studentCount = studentsContainer.children.length;

  const studentRow = document.createElement("div");
  studentRow.className = "student-row";
  studentRow.innerHTML = `
        <div class="row align-items-center">
            <div class="col-md-5">
                <label class="form-label">Nama Mahasiswa</label>
                <input type="text" class="form-control student-name" 
                       placeholder="Nama Mahasiswa ${
                         studentCount + 1
                       }" required>
            </div>
            <div class="col-md-5">
                <label class="form-label">NIM</label>
                <input type="text" class="form-control student-nim" 
                       placeholder="NIM Mahasiswa ${studentCount + 1}" required>
            </div>
            <div class="col-md-2">
                <label class="form-label d-block">&nbsp;</label>
                <button type="button" class="btn btn-remove" onclick="removeStudent(this)">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;

  studentsContainer.appendChild(studentRow);
}

// Remove student row
function removeStudent(button) {
  const studentsContainer = document.getElementById("studentsContainer");
  if (studentsContainer.children.length > 1) {
    button.closest(".student-row").remove();
  } else {
    alert("Minimal harus ada satu mahasiswa!");
  }
}

// Handle form submission
async function handleFormSubmit(event) {
  event.preventDefault();

  try {
    // Show loading
    showLoading();

    // Collect form data
    const formData = collectFormData();

    // Validate form data
    if (!validateFormData(formData)) {
      hideLoading();
      return;
    }

    // Send request to API
    const response = await generateDocument(formData);

    if (response.success) {
      // Show success result
      showResult(response);
    } else {
      throw new Error(response.message || "Gagal generate dokumen");
    }
  } catch (error) {
    console.error("Error generating document:", error);
    hideLoading();
    showError("Terjadi kesalahan: " + error.message);
  }
}

// Collect form data
function collectFormData() {
  const studentNames = document.querySelectorAll(".student-name");
  const studentNims = document.querySelectorAll(".student-nim");

  const tableData = [];
  for (let i = 0; i < studentNames.length; i++) {
    if (studentNames[i].value.trim() && studentNims[i].value.trim()) {
      tableData.push({
        nama_mahasiswa: studentNames[i].value.trim(),
        nim: studentNims[i].value.trim(),
      });
    }
  }

  return {
    kepada: document.getElementById("kepada").value.trim(),
    tempat_tujuan: document.getElementById("tempat_tujuan").value.trim(),
    nama_prodi: document.getElementById("nama_prodi").value.trim(),
    nama_ttd: document.getElementById("nama_ttd").value.trim(),
    tableData: tableData,
  };
}

// Validate form data
function validateFormData(data) {
  if (
    !data.kepada ||
    !data.tempat_tujuan ||
    !data.nama_prodi ||
    !data.nama_ttd
  ) {
    alert("Mohon lengkapi semua field yang diperlukan!");
    return false;
  }

  if (data.tableData.length === 0) {
    alert("Minimal harus ada satu data mahasiswa!");
    return false;
  }

  return true;
}

// Generate document via API
async function generateDocument(data) {
  const response = await fetch(`${API_BASE_URL}/generate-document/kkp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const result = await response.json();
  return result;
}

// Show loading state
function showLoading() {
  document.querySelector(".form-section").style.display = "none";
  resultSection.style.display = "none";
  loadingSection.style.display = "block";
}

// Hide loading state
function hideLoading() {
  loadingSection.style.display = "none";
  document.querySelector(".form-section").style.display = "block";
}

// Show result
function showResult(response) {
  hideLoading();

  // Store current document info
  currentDocument = response;

  // Update UI with result
  if (response.qrCodePath) {
    // Convert path to URL for QR code display
    let qrCodeUrl = response.qrCodePath.replace(/\\/g, "/").replace("be/", "");

    // For display, use the dedicated QR code route
    if (qrCodeUrl.includes("templates/qr-code/")) {
      const filename = qrCodeUrl.split("/").pop();
      qrCodeImage.src = `${API_BASE_URL}/templates/qr-code/${filename}`;
    } else {
      qrCodeImage.src = `${API_BASE_URL}/${qrCodeUrl}`;
    }

    currentQRCode = qrCodeUrl;
  }

  if (response.fileName) {
    fileName.textContent = response.fileName;
  }

  // Show result section
  resultSection.style.display = "block";

  // Scroll to result
  resultSection.scrollIntoView({ behavior: "smooth" });
}

// Show error message
function showError(message) {
  alert("Error: " + message);
}

// Download DOCX file
async function downloadDOCX() {
  if (!currentDocument || !currentDocument.filePath) {
    alert("Tidak ada dokumen yang tersedia untuk didownload!");
    return;
  }

  try {
    const filePath = currentDocument.filePath
      .replace(/\\/g, "/")
      .replace("be/", "");
    const response = await fetch(
      `${API_BASE_URL}/download/docx/${encodeURIComponent(filePath)}`
    );

    if (response.ok) {
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = currentDocument.fileName || "document.docx";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } else {
      throw new Error("Gagal download file DOCX");
    }
  } catch (error) {
    console.error("Download DOCX error:", error);
    alert("Gagal download file DOCX: " + error.message);
  }
}

// Download PDF file
async function downloadPDF() {
  if (!currentDocument) {
    alert("Tidak ada dokumen yang tersedia untuk diconvert ke PDF!");
    return;
  }

  try {
    showNotification("Sedang mengkonversi ke PDF...", "info");

    // Request PDF conversion
    const response = await fetch(`${API_BASE_URL}/convert-to-pdf`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        filePath: currentDocument.filePath,
        fileName: currentDocument.fileName,
      }),
    });

    const result = await response.json();

    if (response.ok && result.success) {
      showNotification(
        `PDF berhasil dibuat menggunakan ${result.method}!`,
        "success"
      );

      // Download the PDF
      const pdfResponse = await fetch(
        `${API_BASE_URL}/download/pdf/${encodeURIComponent(result.pdfPath)}`
      );
      const blob = await pdfResponse.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.pdfFileName || "document.pdf";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } else {
      // Handle conversion failure
      if (result.fallback) {
        showNotification(
          "PDF conversion tidak tersedia. Menggunakan DOCX sebagai gantinya.",
          "warning"
        );

        // Show instructions modal
        showPDFInstructions(result.instructions);

        // Fallback to DOCX download
        await downloadDOCX();
      } else {
        throw new Error(result.error || "Gagal convert ke PDF");
      }
    }
  } catch (error) {
    console.error("Download PDF error:", error);
    showNotification(
      "Gagal convert ke PDF. Silakan gunakan file DOCX.",
      "danger"
    );

    // Show PDF installation instructions
    showPDFInstructions({
      windows:
        "Install LibreOffice dari https://libreoffice.org untuk fitur PDF",
      alternative: "Atau gunakan Microsoft Word untuk convert DOCX ke PDF",
    });
  }
}

// Download QR Code
async function downloadQR() {
  if (!currentQRCode) {
    alert("Tidak ada QR Code yang tersedia untuk didownload!");
    return;
  }

  try {
    const downloadUrl = `${API_BASE_URL}/download/qrcode/${encodeURIComponent(
      currentQRCode
    )}`;
    const response = await fetch(downloadUrl);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "qr-code.png";
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (error) {
    console.error("Download QR error:", error);
    alert("Gagal download QR Code: " + error.message);
  }
}

// Print document
async function printDocument() {
  if (!currentDocument) {
    alert("Tidak ada dokumen yang tersedia untuk diprint!");
    return;
  }

  try {
    // Create URL for print preview
    const printUrl = `${API_BASE_URL}/print-preview/${encodeURIComponent(
      currentDocument.filePath
    )}`;

    // Open print preview in new window
    const printWindow = window.open(
      printUrl,
      "_blank",
      "width=800,height=900,scrollbars=yes"
    );

    if (!printWindow) {
      alert(
        "Pop-up blocker mencegah membuka window print. Silakan izinkan pop-up untuk situs ini."
      );
      return;
    }

    // Focus on the new window
    printWindow.focus();
  } catch (error) {
    console.error("Print error:", error);
    alert("Gagal membuka print preview: " + error.message);
  }
}

// Reset form
function resetForm() {
  if (
    confirm(
      "Apakah Anda yakin ingin membuat dokumen baru? Data yang sudah diisi akan hilang."
    )
  ) {
    // Reset form
    documentForm.reset();

    // Clear students container and add one default
    const studentsContainer = document.getElementById("studentsContainer");
    studentsContainer.innerHTML = "";
    addStudent();

    // Hide result section
    resultSection.style.display = "none";

    // Show form section
    document.querySelector(".form-section").style.display = "block";

    // Reset global variables
    currentDocument = null;
    currentQRCode = null;

    // Fill sample data again
    fillSampleData();

    // Scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

// Helper function to format file size
function formatFileSize(bytes) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

// Show notification
function showNotification(message, type = "success") {
  const notification = document.createElement("div");
  notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
  notification.style.cssText =
    "top: 20px; right: 20px; z-index: 9999; max-width: 300px;";
  notification.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;

  document.body.appendChild(notification);

  // Auto remove after 5 seconds
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification);
    }
  }, 5000);
}

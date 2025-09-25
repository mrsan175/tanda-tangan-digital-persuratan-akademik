const express = require("express");
const route = require("./routes/index");
const path = require("path");
const server = express();
const PORT = 8001;
const cors = require("cors");

server.use(express.json());
server.use(express.urlencoded({ extended: true }));
server.use(cors());

// Serve static files (HTML, CSS, JS)
server.use(express.static(path.join(__dirname, "public")));

// Serve QR code images
server.use(
  "/templates/qr-code",
  express.static(path.join(__dirname, "templates/qr-code"))
);

// Serve output documents
server.use(
  "/templates/output",
  express.static(path.join(__dirname, "templates/output"))
);

server.use("/api", route);

server.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Web Interface available at http://localhost:${PORT}`);
});

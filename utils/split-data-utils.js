const { encrypt } = require("./encrypt-utils");
const pako = require("pako");

const generateShortStringData = (data) => {
  // Code Untuk Generate String Pendek
  const mainFields = [
    data.kepada,
    data.tempat_tujuan,
    data.nama_prodi,
    data.nama_ttd,
    data.tanggal_hijriyah,
    data.tanggal_masehi,
  ].join("#");
  const tableData = data.tableData
    .map((item) => `${item.no}:${item.nama_mahasiswa}:${item.nim}`)
    .join("|");
  const dataFields = `${mainFields}#${tableData}`;

  const encryptetDataWithoutPako = encrypt(dataFields);
  // Code Untuk Kompres data
  const compressedFields = pako.deflate(dataFields, { level: 9, raw: true });
  const encryptedData = encrypt(compressedFields);

  // console.log("---PRE PROCESSING DATA---");
  // console.log("Data mentah:\n", JSON.stringify(data, null, 2));
  // console.log("---------------------------------------");
  // console.log("Data setelah preprocessing:\n", dataFields);
  // console.log(encryptedData);
  // console.log("\n", "---SEBELUM DIKOMPRES DAN DIENKRIPSI---");
  // console.log(
  //   "Data enkripsi yang belum terkompres:",
  //   "\n",
  //   encryptetDataWithoutPako
  // );
  // console.log(
  //   "Panjang data enkripsi yang belum terkompres:",
  //   encryptetDataWithoutPako.length,
  //   "karakter"
  // );
  // console.log("---DATA SETELAH DIKOMPRES DAN DIENKRIPSI---");
  // console.log("Data yang telah terkompres:\n", compressedFields);
  // console.log("----------------------------------------------");
  // console.log(
  //   "Panjang data sebelum terkompres:",
  //   dataFields.length,
  //   "karakter"
  // );
  // console.log(
  //   "Panjang data yang telah terkompres:",
  //   compressedFields.length,
  //   "karakter"
  // );
  return encryptedData;
};

module.exports = { generateShortStringData };

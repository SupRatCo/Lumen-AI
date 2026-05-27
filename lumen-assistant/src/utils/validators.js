function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function cleanFileName(value) {
  return String(value || "lumen")
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function timestampForFile(date = new Date(), includeSeconds = true) {
  const pad = (n) => String(n).padStart(2, "0");
  const parts = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    pad(date.getHours()),
    pad(date.getMinutes())
  ];
  if (includeSeconds) parts.push(pad(date.getSeconds()));
  return `${parts[0]}-${parts[1]}-${parts[2]}-${parts[3]}-${parts[4]}${includeSeconds ? `-${parts[5]}` : ""}`;
}

module.exports = { normalizeText, isHttpUrl, cleanFileName, timestampForFile };

const fs = require("fs");
const path = require("path");
const { shell } = require("electron");
const { paths, ensureDataDirs } = require("../utils/paths");
const { timestampForFile } = require("../utils/validators");

function createNote(text) {
  const body = String(text || "").trim();
  if (!body) return { ok: false, message: "La nota está vacía. Dime qué quieres guardar." };
  ensureDataDirs();
  const filePath = path.join(paths.notesDir, `note-${timestampForFile(new Date(), false)}.txt`);
  fs.writeFileSync(filePath, `${body}\n`, "utf8");
  return { ok: true, message: "Listo, guardé la nota.", data: { filePath, text: body } };
}

function listNotes() {
  ensureDataDirs();
  const notes = fs
    .readdirSync(paths.notesDir)
    .filter((file) => file.endsWith(".txt"))
    .sort()
    .map((file) => {
      const filePath = path.join(paths.notesDir, file);
      const preview = fs.readFileSync(filePath, "utf8").trim().slice(0, 160);
      return { file, filePath, preview };
    });

  if (!notes.length) return { ok: true, message: "Todavía no tienes notas guardadas.", data: { notes } };
  const summary = notes.map((note) => `- ${note.file}: ${note.preview}`).join("\n");
  return { ok: true, message: `Estas son tus notas:\n${summary}`, data: { notes } };
}

async function openNotesFolder() {
  ensureDataDirs();
  await shell.openPath(paths.notesDir);
  return { ok: true, message: "Abrí la carpeta de notas.", data: { folder: paths.notesDir } };
}

module.exports = { createNote, listNotes, openNotesFolder };

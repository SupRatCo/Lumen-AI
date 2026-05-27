const { dialog } = require("electron");

async function confirmAction(parentWindow, action) {
  const detailLines = Object.entries(action.payload || {})
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");

  const result = await dialog.showMessageBox(parentWindow, {
    type: "warning",
    buttons: ["Cancelar", "Permitir"],
    defaultId: 0,
    cancelId: 0,
    title: "Confirmar acción de Lumen",
    message: "Lumen quiere ejecutar esta acción:",
    detail: `Tipo: ${action.intent}${detailLines ? `\n${detailLines}` : ""}\n\n¿Permitir?`
  });

  return result.response === 1;
}

module.exports = { confirmAction };

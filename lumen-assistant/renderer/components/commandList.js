const commands = [
  "Hola Lumen",
  "¿Qué puedes hacer?",
  "Dime la fecha y hora exacta",
  "Abre el bloc de notas",
  "Abre la calculadora",
  "Abre Pinterest",
  "Busca tutoriales de cómo jugar al Catán en YouTube",
  "Pon Charlie's Inferno en Spotify",
  "Abre Discord y ve al servidor Project Side",
  "Toma una captura de pantalla",
  "Crea una nota que diga revisar el proyecto de Lumen",
  "Muéstrame mis notas",
  "Abre la carpeta de capturas",
  "Cambia a modo widget"
];

export function renderCommandList(container) {
  container.innerHTML = "<h2>Comandos</h2>";
  const list = document.createElement("div");
  list.className = "command-items";
  for (const command of commands) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = command;
    button.dataset.command = command;
    list.appendChild(button);
  }
  container.appendChild(list);
}

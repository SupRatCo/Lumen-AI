# Lumen

Lumen es un asistente IA de escritorio para Windows construido con Electron, Node.js, HTML, CSS y JavaScript. La primera versión combina chat, comandos locales seguros, voz básica, widget flotante y una arquitectura modular preparada para crecer.

## Requisitos

- Windows 10/11.
- Node.js 20 o superior.
- Visual Studio Code recomendado.
- Una API key de OpenAI si quieres respuestas IA online.

## Instalación

```bash
npm install
```

Copia `.env.example` a `.env` y completa tu clave si quieres usar IA online:

```env
OPENAI_API_KEY=put_your_key_here
AI_MODEL=gpt-4.1-mini
```

No subas tu `.env` real al repositorio.

## Ejecutar

```bash
npm start
npm run dev
```

En PowerShell con política restrictiva puedes usar:

```powershell
npm.cmd start
```

## Compilar

```bash
npm run build
```

## Comandos útiles

- `Hola Lumen`
- `¿Qué puedes hacer?`
- `Dime la fecha y hora exacta`
- `Abre el bloc de notas`
- `Abre la calculadora`
- `Abre Pinterest`
- `Abre YouTube`
- `Busca tutoriales de cómo jugar al Catán en YouTube`
- `Pon Charlie's Inferno en Spotify`
- `Abre Discord`
- `Abre Discord y ve al servidor Project Side`
- `Toma una captura de pantalla`
- `Crea una nota que diga revisar el proyecto de Lumen`
- `Muéstrame mis notas`
- `Abre la carpeta de capturas`
- `Cambia a modo widget`
- `Vuelve a ventana completa`

## Atajos globales

- `Ctrl + Shift + L`: mostrar u ocultar Lumen.
- `Ctrl + Shift + M`: activar micrófono.
- `Ctrl + Shift + S`: tomar captura.
- `Ctrl + Shift + W`: cambiar entre ventana y widget.

## Seguridad

Lumen separa conversación, detección de intención, permisos y ejecución. Las acciones seguras se ejecutan directamente; las sensibles requieren confirmación; las peligrosas se bloquean. El modelo de IA no ejecuta comandos del sistema: solo puede responder texto, y las herramientas locales pasan por módulos internos.

Acciones bloqueadas o restringidas incluyen formatear discos, borrar masivamente, tocar carpetas del sistema, leer contraseñas, desactivar antivirus, ejecutar scripts desconocidos o controlar mouse/teclado sin permiso.

## Datos locales

- Notas: `data/notes/`
- Capturas: `data/screenshots/`
- Logs: `data/logs/`
- Memoria e historial: `data/memory/`

La memoria local guarda preferencias como nombre, voz, tema, opacidad del widget, modo Spotify y enlaces de Discord.

## Limitaciones actuales

- La voz usa Web Speech API y SpeechSynthesis si el runtime de Electron/Windows las expone.
- Spotify V1 abre la app o búsqueda web; no reproduce automáticamente sin OAuth/API.
- Discord V1 abre app/web o enlaces guardados; no navega servidores no configurados.
- La búsqueda online general queda preparada, pero no se activa salvo futura integración.
- El widget baja opacidad y habilita click-through al pasar el mouse; se recupera con atajo, bandeja o ventana principal.

## Futuro

- Spotify OAuth con reproducción real.
- Discord avanzado con servidores/canales y automatización visual.
- Análisis visual de pantalla con IA.
- Automatización de navegador con confirmaciones.
- Wake word local: `Lumen`, `Hey Lumen`, `Oye Lumen`.

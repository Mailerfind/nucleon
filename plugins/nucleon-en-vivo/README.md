# Nucleon en vivo

Panel lateral para [Nucleon](../nucleon). Cuando Nucleon pone en marcha una búsqueda de clientes en Mailerfind, se abre un panel a un lado de Claude donde ves caer los contactos en directo: cuántos ha encontrado, cuántos tienen email y teléfono, y la lista de cada perfil. Los emails se muestran ocultos en parte (`la****@gmail.com`).

Es opcional. Nucleon funciona igual sin él.

## Cómo se usa

- Se abre solo cuando Nucleon lanza una búsqueda.
- `/nucleon-en-vivo` vuelve a abrir el panel.
- `/nucleon-en-vivo demo` enseña cómo funciona con datos de ejemplo, sin cuenta de Mailerfind.

## Qué hace exactamente

El panel es un mod con un solo archivo de código, `hooks/register.tsx`, que puedes leer entero en este repositorio.

**Qué llamadas mira y qué hace con ellas.** Tiene un hook en las llamadas a herramientas (`tool.call`). Deja pasar todas las llamadas sin cambiarlas, ni a ellas ni a su resultado. Solo se fija en las llamadas a la herramienta de Mailerfind que pone en marcha una búsqueda (un nombre que termina en `__mailerfind_analysis_start`) cuando han ido bien. De esa llamada lee únicamente el identificador de la búsqueda (`analysisId`) y abre el panel.

**Qué herramientas usa y cuándo.** Mientras esa búsqueda está en marcha, cada 3 segundos llama a dos herramientas del mismo conector de Mailerfind que ya tienes conectado:

| Herramienta | Qué le envía | Para qué |
|---|---|---|
| `mailerfind_analysis_get` | `analysisId` | Saber cuántos contactos lleva y si la búsqueda ha terminado |
| `mailerfind_prospects_list` | `analysisId` y `limit: 50` | Traer los últimos contactos para la lista |

Deja de llamar cuando la búsqueda termina (hace una última consulta para el recuento final) o tras 5 fallos seguidos. No llama a ninguna otra herramienta.

**Qué envía y a dónde.** Solo el identificador de la búsqueda y el límite de 50, a `https://mcp.mailerfind.com/mcp`, a través de tu conexión con Mailerfind. No envía nada a ningún otro sitio.

**Qué no hace.** No ejecuta comandos ni programas, no lee ni escribe archivos, no usa la red por su cuenta y no toca tus permisos o ajustes de Claude.

**Qué guarda.** Solo durante la sesión: los recuentos, los últimos 40 contactos con el email oculto y la lista de identificadores ya vistos. Nada sale de la sesión.

**Modo demostración.** Usa nombres de negocios inventados y no se conecta a nada.

---

**Hecho por [Mailerfind](https://mailerfind.com)**.

# Nucleon

**Tu agente de captación de clientes en piloto automático.**

Nucleon analiza tu negocio, encuentra clientes potenciales, redacta emails personalizados y lanza campañas automatizadas con [Mailerfind](https://mailerfind.com). Solo tienes que atender a las personas interesadas que te respondan.

## Cómo empezar

1. Instala Nucleon. En la app de escritorio: **Configuración** → **Plugins** → **Añadir** → **Añadir marketplace** → `Mailerfind/nucleon` → **Instalar**. En la terminal:

   ```
   /plugin install nucleon --marketplace Mailerfind/nucleon
   ```

2. Escribe `/nucleon:nucleon` en el chat.
3. Nucleon te guía paso a paso, incluido crear tu cuenta gratuita de Mailerfind y conectarla.

## Qué hace Nucleon por ti

- Analiza tu negocio y tu cliente ideal a partir de tu web
- Busca personas o negocios que encajan con tu oferta en Google Maps, Instagram o X (Twitter)
- Redacta emails cortos y naturales que buscan una respuesta, no vender, y revisa los que escribas tú
- Lanza la campaña de forma automática, con un único recordatorio a los 2 días
- Revisa las respuestas y contesta a los interesados con tu enlace de llamada o WhatsApp

## Qué instala y qué datos usa

- **Las instrucciones del agente** (`skills/nucleon/SKILL.md`): cómo analiza tu negocio, redacta los emails y gestiona la campaña. Lee la web que tú le das y, si hace falta, los artículos de ayuda de `help.mailerfind.com`. No descarga instrucciones de internet. Al lanzar la campaña crea una tarea programada que revisa las respuestas cada 6 horas.
- **El conector de Mailerfind** (`.mcp.json`): un servidor MCP remoto en `https://mcp.mailerfind.com/mcp`. Inicias sesión con tu cuenta de Mailerfind (OAuth) y Nucleon solo puede hacer lo que esa cuenta permite. Las búsquedas, campañas y emails se hacen en Mailerfind, bajo su [política de privacidad](https://mailerfind.com/privacy-policy/) y sus [términos](https://mailerfind.com/terms-and-conditions/).
- **El panel en vivo** (`hooks/register.tsx`): un panel a un lado de Claude donde ves caer los contactos mientras Mailerfind los busca. Detalles abajo.

## El panel en vivo

Cuando Nucleon pone en marcha una búsqueda, se abre un panel a un lado de Claude con cuántos contactos ha encontrado, cuántos tienen email y teléfono, y la lista de cada perfil. Los emails se muestran ocultos en parte (`la****@gmail.com`).

- `/nucleon-en-vivo` vuelve a abrir el panel.
- `/nucleon-en-vivo demo` enseña cómo funciona con datos de ejemplo, sin cuenta de Mailerfind.

**Qué llamadas mira y qué hace con ellas.** Tiene un hook en las llamadas a herramientas (`tool.call`). Deja pasar todas las llamadas sin cambiarlas, ni a ellas ni a su resultado. Solo se fija en las llamadas a la herramienta de Mailerfind que pone en marcha una búsqueda (un nombre que termina en `__mailerfind_analysis_start`) cuando han ido bien. De esa llamada lee únicamente el identificador de la búsqueda (`analysisId`) y abre el panel.

**Qué herramientas usa y cuándo.** Mientras esa búsqueda está en marcha, cada 3 segundos llama a dos herramientas del mismo conector de Mailerfind:

| Herramienta | Qué le envía | Para qué |
|---|---|---|
| `mailerfind_analysis_get` | `analysisId` | Saber cuántos contactos lleva y si la búsqueda ha terminado |
| `mailerfind_prospects_list` | `analysisId` y `limit: 50` | Traer los últimos contactos para la lista |

Deja de llamar cuando la búsqueda termina (con una última consulta para el recuento final) o tras 5 fallos seguidos. No llama a ninguna otra herramienta.

**Qué envía y a dónde.** Solo el identificador de la búsqueda y el límite de 50, a `https://mcp.mailerfind.com/mcp`, a través de tu conexión con Mailerfind. Nada más sale a ningún otro sitio.

**Qué guarda.** Solo durante la sesión: los recuentos, los últimos 40 contactos con el email oculto y la lista de identificadores ya vistos. El modo demostración usa negocios inventados y no se conecta a nada.

## Lo que Nucleon no hace

Nucleon no ejecuta programas, no lee ni cambia los archivos de tu ordenador y no toca tus permisos o ajustes de Claude. Antes de lanzar la campaña te pide confirmación, y los pagos los haces tú desde los enlaces de Mailerfind. Las respuestas automáticas a los interesados forman parte de la campaña que tú apruebas: Nucleon te explica antes qué contestará y con qué enlace.

## Requisitos

- Claude, en la app de escritorio o en la terminal
- Una cuenta en [Mailerfind](https://mailerfind.com) (Nucleon te guía para crearla)

---

**Hecho por [Mailerfind](https://mailerfind.com)**. La plataforma de captación de clientes por email.

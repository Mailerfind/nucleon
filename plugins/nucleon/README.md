# Nucleon

**Tu agente de captación de clientes en piloto automático.**

Nucleon analiza tu negocio, encuentra clientes potenciales, redacta emails personalizados y lanza campañas automatizadas con [Mailerfind](https://mailerfind.com). Solo tienes que atender a las personas interesadas que te respondan.

## Cómo empezar

1. Instala Nucleon. En la app de escritorio, desde **+** → **Plugins**. En la terminal:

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

Nucleon no ejecuta programas, no lee ni cambia los archivos de tu ordenador y no toca tus permisos o ajustes de Claude. Antes de lanzar la campaña te pide confirmación, y los pagos los haces tú desde los enlaces de Mailerfind. Las respuestas automáticas a los interesados forman parte de la campaña que tú apruebas: Nucleon te explica antes qué contestará y con qué enlace.

## Requisitos

- Claude, en la app de escritorio o en la terminal
- Una cuenta en [Mailerfind](https://mailerfind.com) (Nucleon te guía para crearla)

---

**Hecho por [Mailerfind](https://mailerfind.com)**. La plataforma de captación de clientes por email.

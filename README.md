# Nucleon

**Tu agente de captación de clientes en piloto automático.**

Nucleon analiza tu negocio, encuentra clientes potenciales, redacta emails personalizados y lanza campañas automatizadas. Solo tienes que responder a los interesados.

---

## Cómo instalarlo (1 minuto)

### 1. Abre Claude Code

Si no lo tienes, descárgalo gratis en [claude.ai/download](https://claude.ai/download).

### 2. Instala Nucleon

**En la app de escritorio:** pulsa el botón **+** de la barra de abajo, entra en **Plugins**, busca **Nucleon** y pulsa **Instalar**. Si no aparece, añade el marketplace `Mailerfind/nucleon` desde ese mismo menú y vuelve a buscarlo.

**En la terminal:** copia y pega esto en el chat y pulsa Enter.

```
/plugin install nucleon --marketplace Mailerfind/nucleon
```

Listo, Nucleon y la conexión con Mailerfind quedan instalados.

### 3. Empieza

Escribe en el chat:

```
/nucleon:nucleon
```

Nucleon te guiará paso a paso, incluido crear tu cuenta gratuita de Mailerfind.

---

## Recibe las mejoras automáticamente

Mejoramos Nucleon a menudo. Para recibir cada mejora sin hacer nada:

1. Escribe `/plugin` en el chat
2. Ve a **Marketplaces** y elige **mailerfind**
3. Activa **auto-update**

---

## Qué hace Nucleon por ti

- Analiza tu negocio y tu cliente ideal
- Busca personas o negocios que encajan con tu oferta
- Extrae sus datos de contacto, y te enseña en directo cada lead que encuentra en el panel **Nucleon en vivo**
- Redacta emails personalizados que generan respuestas
- Lanza la campaña de forma automática
- Responde a los interesados por ti mientras duermes

## El panel en vivo

Cuando Nucleon lanza la búsqueda, se abre un panel a un lado de Claude donde ves caer los leads en tiempo real: cuántos ha encontrado, cuántos tienen email y teléfono, y la lista de cada perfil. Los emails se muestran ocultos en parte para proteger los datos de cada persona.

- Para volver a abrirlo: `/nucleon-en-vivo`
- Para ver cómo funciona sin cuenta de Mailerfind: `/nucleon-en-vivo demo` (datos de ejemplo)

## Qué instala y qué datos usa

Nucleon tiene tres piezas, todas con el código a la vista en este repositorio:

- **Las instrucciones del agente** (`skills/nucleon/SKILL.md`): cómo analiza tu negocio, redacta los emails y gestiona la campaña. Lee la web que tú le das y, si hace falta, los artículos de ayuda de `help.mailerfind.com`. No descarga instrucciones de internet. Al lanzar la campaña crea una tarea programada que revisa las respuestas cada 6 horas.
- **El conector de Mailerfind** (`.mcp.json`): un servidor MCP remoto en `https://mcp.mailerfind.com/mcp`. Inicias sesión con tu cuenta de Mailerfind (OAuth) y Nucleon solo puede hacer lo que esa cuenta permite. Las búsquedas, campañas y emails se hacen en Mailerfind, bajo su [política de privacidad](https://mailerfind.com/privacy-policy/) y sus [términos](https://mailerfind.com/terms-and-conditions/).
- **El panel en vivo** (`hooks/register.tsx`): mientras una búsqueda está en marcha, consulta cada pocos segundos a ese mismo conector cuántos contactos lleva y cuáles son los últimos, y los dibuja en el panel. No envía datos a ningún otro sitio, no guarda nada fuera de la sesión y deja de consultar cuando la búsqueda termina. El modo demostración no se conecta a nada.

Nucleon no lee ni cambia los archivos de tu ordenador, ni toca tus permisos o ajustes de Claude.

## Requisitos

- [Claude Code](https://claude.ai/download) (gratis)
- Una cuenta en [Mailerfind](https://mailerfind.com) (Nucleon te guía para crearla)

---

**Hecho por [Mailerfind](https://mailerfind.com)**. La plataforma de captación de clientes por email.

# Nucleon

**Tu agente de captación de clientes en piloto automático.**

Nucleon analiza tu negocio, encuentra clientes potenciales, redacta emails personalizados y lanza campañas automatizadas. Solo tienes que responder a los interesados.

---

## Cómo instalarlo (1 minuto)

### 1. Abre Claude Code

En la app de escritorio de Claude, en la pestaña **Code**, o en la terminal. Si no tienes la app, descárgala en [claude.ai/download](https://claude.ai/download).

### 2. Instala Nucleon

Nucleon no está en el buscador de plugins de Claude: se añade desde Mailerfind. Si lo buscas por su nombre, no te saldrá.

**En la app de escritorio de Claude:**

1. Abre **Configuración** (Settings) → **Plugins**.
2. Pulsa el botón negro **Añadir** (Add), arriba a la derecha, y elige **Añadir marketplace** (Add marketplace).
3. Pega esto y confirma:
   ```
   Mailerfind/nucleon
   ```
4. Aparecerá **Nucleon**. Pulsa **Instalar** (Install).

**En la terminal**, basta con pegar esto en Claude Code:

```
/plugin install nucleon --marketplace Mailerfind/nucleon
```

Con eso quedan instalados Nucleon, la conexión con Mailerfind y el panel en vivo. Si Claude te avisa de que el plugin no es de Anthropic, es normal: viene directamente de Mailerfind.

Necesitas Claude Code, que viene incluido en los planes de pago de Claude (Pro o superior). El plan gratuito no lo incluye.

### 3. Empieza

Escribe en el chat:

```
/nucleon:nucleon
```

Nucleon te guiará paso a paso, incluido crear tu cuenta gratuita de Mailerfind.

---

## El panel en vivo

Cuando Nucleon lanza la búsqueda, se abre un panel a un lado de Claude donde ves caer los leads en tiempo real: cuántos ha encontrado, cuántos tienen email y teléfono, y la lista de cada perfil. Los emails se muestran ocultos en parte.

- Para volver a abrirlo: `/nucleon-en-vivo`
- Para ver cómo funciona sin cuenta de Mailerfind: `/nucleon-en-vivo demo` (datos de ejemplo)

---

## Recibe las mejoras automáticamente

Mejoramos Nucleon a menudo. Para recibir cada mejora sin hacer nada:

1. Escribe `/plugin` en el chat
2. Ve a **Marketplaces** y elige **mailerfind**
3. Activa **auto-update**

---

## Qué hay en este repositorio

El plugin está en [`plugins/nucleon`](plugins/nucleon). Su README explica lo que instala y qué datos usa.

---

**Hecho por [Mailerfind](https://mailerfind.com)**. La plataforma de captación de clientes por email.

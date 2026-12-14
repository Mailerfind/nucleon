# Nucleon

**Tu agente de captación de clientes en piloto automático.**

Nucleon analiza tu negocio, encuentra clientes potenciales, redacta emails personalizados y lanza campañas automatizadas. Solo tienes que responder a los interesados.

---

## Cómo instalarlo (1 minuto)

### 1. Abre Claude Code

En la app de escritorio de Claude, en la pestaña **Code**, o en la terminal. Si no tienes la app, descárgala en [claude.ai/download](https://claude.ai/download).

### 2. Instala Nucleon

Copia y pega esto en el chat de Claude Code y pulsa Enter:

```
/plugin install nucleon --marketplace Mailerfind/nucleon
```

Listo, Nucleon y la conexión con Mailerfind quedan instalados. Si Claude te avisa de que el plugin no es de Anthropic, es normal: viene directamente de Mailerfind.

Si el chat no acepta el comando, abre el botón **+** de la barra de abajo → **Plugins**, añade el marketplace `Mailerfind/nucleon` e instala **nucleon**.

Necesitas Claude Code, que viene incluido en los planes de pago de Claude (Pro o superior). El plan gratuito no lo incluye.

### 3. Opcional: el panel en vivo

Con el complemento **Nucleon en vivo** ves caer los leads en directo en un panel a un lado de Claude mientras Mailerfind los busca. Se instala desde el marketplace `Mailerfind/nucleon`: búscalo como **nucleon-en-vivo**, o en la terminal:

```
/plugin install nucleon-en-vivo --marketplace Mailerfind/nucleon
```

Para verlo funcionar sin cuenta de Mailerfind: `/nucleon-en-vivo demo` (datos de ejemplo).

### 4. Empieza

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

## Qué hay en este repositorio

| Carpeta | Qué es |
|---|---|
| [`plugins/nucleon`](plugins/nucleon) | El agente y el conector de Mailerfind |
| [`plugins/nucleon-en-vivo`](plugins/nucleon-en-vivo) | El panel en vivo (opcional) |

Cada carpeta tiene su README con lo que instala y qué datos usa.

---

**Hecho por [Mailerfind](https://mailerfind.com)**. La plataforma de captación de clientes por email.

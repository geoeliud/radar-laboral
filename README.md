# Radar Laboral

[**Abrir el Radar privado**](https://radar-territorial-ec.dustyether32.chatgpt.site)

El enlace abre la aplicación en producción. Eliud y Catalina pueden filtrar oportunidades, revisar su afinidad y actualizar las fuentes con el botón **Actualizar búsqueda**. En el primer ingreso, el propietario define la contraseña compartida. Cada persona entra con su cuenta invitada. El seguimiento de postulaciones se guarda en su navegador.

## Qué consulta el botón

- Empleos con Propósito, que reúne avisos públicos, municipales, de universidades, ONG y fundaciones.
- La publicación RSS de Chiletrabajos. Se consideran para la selección los avisos publicados en los últimos 30 días.
- Las bolsas de empleo en Chile de SGS, AECOM, Turner & Townsend, AFRY, Anglo American, Veolia y Statkraft mediante SmartRecruiters.
- Planet, para puestos en Chile o con ubicación explícitamente global.

La pestaña **Fuentes** muestra el resultado de cada consulta y conserva la última lectura disponible ante un fallo. La Bolsa Nacional de Empleo y los avisos que publican instituciones fuera de esos catálogos se revisan en la búsqueda web complementaria del sitio de producción. Los estados de seguimiento son locales al navegador.

## Comunas y boletín

Los filtros incluyen Ñuñoa, Providencia, Santiago, Macul, La Reina y Peñalolén. **Fichas revisadas** reúne las convocatorias contrastadas con su fuente. **Detectadas hoy** usa la fecha de primera detección en el Radar. El registro de cobertura en **Fuentes** indica los municipios y portales revisados en la búsqueda complementaria.

En **Oportunidades → Enviar boletín**, revisa el mensaje y selecciona **Abrir en Gmail**. Si el contenido es extenso, Gmail abre un resumen con enlace al tablero. **Copiar boletín completo** permite incluir todas las fichas en el mensaje. El envío se confirma en Gmail.

## Código y configuración privada

Este repositorio contiene la interfaz, el buscador y una versión instalable del servidor. Los CV, las fichas personales de LinkedIn y las contraseñas están fuera de GitHub. La aplicación enlazada arriba usa el control de invitados de ChatGPT Sites y una segunda contraseña. Su tarea diaria se ejecuta a las 08:00 de Santiago. Los cambios en este repositorio requieren un despliegue para llegar a producción.

### Ejecutar una instalación independiente

La versión de este repositorio funciona en Cloudflare Workers con R2. Requiere Node.js 22.13 o posterior y una cuenta con Workers y R2 habilitados. En esta instalación el usuario HTTP es `radar`. Elige una contraseña de al menos 16 caracteres y consérvala en tu gestor de contraseñas.

1. Instala las dependencias con `npm install` y compila con `npm run build`.
2. Para desarrollo local, configura `RADAR_PASSWORD` en un archivo local `.dev.vars` y ejecuta `npm run dev`.
3. Para alojar tu propia instalación, inicia sesión mediante `npx wrangler login`, crea el almacenamiento con `npx wrangler r2 bucket create radar-laboral`, configura el secreto con `npx wrangler secret put RADAR_PASSWORD` y publica con `npm run deploy`. Usa la URL HTTPS del Worker.
4. Abre **Actualizar búsqueda** para poblar la instalación. El servidor verifica el acceso antes de servir recursos o responder consultas. Para finalizar una sesión de autenticación HTTP en un equipo compartido, usa una ventana privada y ciérrala.

La instalación independiente inicia con los resultados de sus propias consultas. El material editorial opcional se lee de `private/profiles.json` dentro del bucket privado, con las claves `jobs`, `profiles` y `weeks`. El campo opcional `recipients` admite una lista de correos para preparar el boletín. Si lo omites, puedes completar los destinatarios en Gmail. La automatización de ChatGPT pertenece a la instancia enlazada al comienzo.

# Radar Laboral

[**Abrir la aplicación en GitHub Pages**](https://geoeliud.github.io/radar-laboral/)

Ingresa con la clave compartida y busca por cargo, institución o comuna. **Consultar fuentes en vivo** consulta Empleos con Propósito y ocho bolsas de empleadores desde el navegador. Puedes combinar filtros de región, localidad, sector, temática, modalidad, fuente, seguimiento y posible encaje. El encaje se calcula por coincidencias en el título de cada aviso. En **Fuentes** puedes abrir Empleos Públicos, Bolsa Nacional de Empleo, Empleos con Propósito, Chiletrabajos y los seis portales municipales, además de las bolsas de los empleadores. El tablero indica qué bolsas respondieron a cada consulta.

El seguimiento de postulaciones se guarda en este navegador. En **Preparar correo** puedes ingresar los destinatarios y abrir el boletín en Gmail. La aplicación de Pages utiliza fuentes públicas y funciona a demanda. Las fichas de los CV, las notas privadas y los destinatarios del tablero anterior permanecen fuera de esta edición.

La rama `gh-pages` contiene la página que sirve GitHub. Desde `main` puedes reconstruir esos archivos estáticos con `node pages/build.mjs`. Para configurar la publicación en GitHub, selecciona **Settings → Pages → Deploy from a branch → gh-pages → / (root)**.

## Edición para un servidor independiente

### Ejecutar una instalación independiente

La versión de este repositorio funciona en Cloudflare Workers con R2. Requiere Node.js 22.13 o posterior y una cuenta con Workers y R2 habilitados. En esta instalación el usuario HTTP es `radar`. Elige una contraseña de al menos 16 caracteres y consérvala en tu gestor de contraseñas.

1. Instala las dependencias con `npm install` y compila con `npm run build`.
2. Para desarrollo local, configura `RADAR_PASSWORD` en un archivo local `.dev.vars` y ejecuta `npm run dev`.
3. Para alojar tu propia instalación, inicia sesión mediante `npx wrangler login`, crea el almacenamiento con `npx wrangler r2 bucket create radar-laboral`, configura el secreto con `npx wrangler secret put RADAR_PASSWORD` y publica con `npm run deploy`. Usa la URL HTTPS del Worker.
4. Abre **Actualizar búsqueda** para poblar la instalación. El servidor verifica el acceso antes de servir recursos o responder consultas. Para finalizar una sesión de autenticación HTTP en un equipo compartido, usa una ventana privada y ciérrala.

La instalación independiente inicia con los resultados de sus propias consultas. El material editorial opcional se lee de `private/profiles.json` dentro del bucket privado, con las claves `jobs`, `profiles` y `weeks`. El campo opcional `recipients` admite una lista de correos para preparar el boletín. Si lo omites, puedes completar los destinatarios en Gmail. La instalación independiente administra sus propias fuentes y su calendario.

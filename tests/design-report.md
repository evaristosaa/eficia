# Revisión de diseño y automatización de Catastro — EficIA

Fecha: 2026-12-13

## Cambios aplicados

- Tema claro/oscuro con detección del sistema, selector manual y persistencia local.
- Selector de tema accesible tanto en el acceso como dentro de la aplicación.
- Nueva paleta semántica, contraste, superficies, sombras, estados de foco y microinteracciones.
- Barra superior translúcida y fija, navegación lateral más clara y tarjetas con mejor jerarquía.
- Formularios, tablas, diálogos, chat, avisos y estados adaptados al modo oscuro.
- Ajustes móviles en acciones, filtros y tarjetas sin scroll horizontal global.
- Selector de creación rediseñado como tarjetas accesibles, sin radios nativos descolocados.
- Gestión de varias referencias catastrales relegada a opciones avanzadas.
- Retirado el enlace genérico de Urbanismo de Sevilla por no aportar una consulta contextual.

## Decisión sobre Catastro

- Los datos directos de Catastro se aplican automáticamente cuando el campo está vacío.
- Plantas y número de viviendas también se aplican cuando pueden deducirse de forma inequívoca de las construcciones publicadas.
- La superficie útil no existe como dato directo en Catastro. EficIA propone inicialmente el 80% de la superficie construida residencial y la registra como **estimación pendiente de confirmar**.
- La aplicación nunca sustituye un valor ya introducido o confirmado por el técnico.
- Los datos que afectan al certificado y no pueden deducirse con seguridad siguen apareciendo en la revisión de datos.

## Verificación

Ejecutado `tests/design-e2e.spec.mjs`: **15/15 pruebas correctas**.

- Carga local correcta.
- Detección, cambio y persistencia del tema.
- Estimación de superficie útil al 80%.
- Deducción automática de plantas y vivienda.
- Catastro no copia datos del inmueble al domicilio del cliente.
- Selector de alta y opciones avanzadas verificados.
- Vista móvil sin desbordamiento horizontal.
- Sin errores JavaScript.

Capturas:

- `tests/screenshots/05-dashboard-oscuro.png`
- `tests/screenshots/06-dashboard-oscuro-movil.png`
- `tests/screenshots/07-nuevo-expediente-movil.png`

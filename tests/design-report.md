# Revisión de diseño y automatización de Catastro — EficIA

Fecha: 2026-12-14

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
- Guía visible y dinámica del proceso EficIA → CE³X 3.2 → XML 3.0 → PDF → registro en la Junta.
- Requisitos locales y responsabilidad de la firma explicados sin custodiar el certificado digital.
- Validación previa a la emisión: XML 2.0 rechazado y XML 3.0 aceptado.
- Sección propia **Guía del usuario** en el menú, enlazable con `#guia`.
- Separación explícita de funciones disponibles en móvil/tablet y tareas que requieren Windows.
- Ruta completa del inmueble al registro con etiquetas por dispositivo.
- Checklist persistente de primera puesta en marcha, accesos directos y seis soluciones rápidas.
- El bloque de emisión CE³X queda reducido a una franja de estado; los cuatro pasos y requisitos se abren solo cuando el usuario los necesita.
- La cabecera de la ficha aparece antes de la ayuda de emisión para llegar antes a los campos editables.

## Decisión sobre Catastro

- Los datos directos de Catastro se aplican automáticamente cuando el campo está vacío.
- Plantas y número de viviendas también se aplican cuando pueden deducirse de forma inequívoca de las construcciones publicadas.
- La superficie útil no existe como dato directo en Catastro. EficIA propone inicialmente el 80% de la superficie construida residencial y la registra como **estimación pendiente de confirmar**.
- La aplicación nunca sustituye un valor ya introducido o confirmado por el técnico.
- Los datos que afectan al certificado y no pueden deducirse con seguridad siguen apareciendo en la revisión de datos.

## Verificación

Ejecutado `tests/design-e2e.spec.mjs`: **30/30 pruebas correctas**.

- Carga local correcta.
- Detección, cambio y persistencia del tema.
- Estimación de superficie útil al 80%.
- Deducción automática de plantas y vivienda.
- Catastro no copia datos del inmueble al domicilio del cliente.
- Selector de alta y opciones avanzadas verificados.
- Flujo CEX/XML/PDF, firma del certificador y progreso dinámico verificados.
- Navegación a la guía, distinción móvil/ordenador y persistencia del checklist verificadas.
- Estado CE³X compacto y ficha priorizada en el orden de lectura.
- Vista móvil sin desbordamiento horizontal.
- Sin errores JavaScript.

Capturas:

- `tests/screenshots/05-dashboard-oscuro.png`
- `tests/screenshots/06-dashboard-oscuro-movil.png`
- `tests/screenshots/07-nuevo-expediente-movil.png`
- `tests/screenshots/08-flujo-ce3x-movil.png`
- `tests/screenshots/09-guia-usuario-escritorio.png`
- `tests/screenshots/10-guia-usuario-movil.png`

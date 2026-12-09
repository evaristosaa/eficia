# Informe de pruebas E2E — EficIA

Fecha: 2026-12-09T05:06:34.449Z
URL probada: https://evaristosaa.github.io/eficia/?v=20261208-supabase3
Resultado: 11/11 pruebas OK

## Detalle
- ✅ Carga inicial (HTTP 200) — `status=200`
- ✅ Título de página presente — `EficIA · Certificación energética`
- ✅ Pantalla de acceso visible (email+password)
- ✅ Botón "Continuar con Google" visible
- ✅ Sin restos de configuración heredada (Sheets/Apps Script/secrets)
- ✅ Botón de login localizado
- ✅ Mensaje de error visible tras login fallido — `Invalid login credentials`
- ✅ Sin scroll horizontal en móvil (390px)
- ✅ supabase-store.js accesible — `status=200`
- ✅ Sin errores de consola JS tras la carga
- ✅ Sin errores de runtime JS (pageerror)

## Capturas
Guardadas en tests/screenshots/

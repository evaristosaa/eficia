# Fuentes de datos y deducciones de EficIA

## Aplicado automáticamente

### Dato directo de Catastro

- Referencia catastral.
- Dirección, localidad, provincia y código postal del inmueble.
- Uso catastral y año de construcción.
- Superficie construida y desglose de construcciones por uso/planta cuando existe.
- Coordenadas, plano de situación y cartografía.
- Fotografía exterior mediante Street View.

### Dato deducido y marcado como estimación

- Normativa de referencia a partir del año de construcción.
- Zonas climáticas HE1 y HE4 desde el catálogo oficial de localidades de CE³X.
- Plantas y número de unidades cuando el desglose catastral permite deducirlos sin ambigüedad.
- Superficie útil inicial: 80% de la superficie construida residencial. Nunca se presenta como medida real y debe confirmarse.
- Valores iniciales de altura, ventilación, ACS y masa de particiones para arrancar el expediente; permanecen pendientes de revisión técnica.

## No debe autocompletarse como hecho

- Identidad o domicilio del cliente: Catastro describe el inmueble, no al cliente.
- Superficie útil real.
- Grado de protección urbanística.
- Alturas interiores y geometría exacta.
- Medianeras, sombras, orientación y porcentaje real de fachadas expuestas.
- Composición y aislamiento de cerramientos.
- Vidrios, marcos, puentes térmicos y estanqueidad.
- Marca, modelo, potencia y rendimiento de instalaciones.
- Ocupación y demanda real de ACS.

## Siguientes integraciones útiles

1. **Geometría INSPIRE/WFS de Catastro:** huella, perímetro, orientación y apoyo para estimar fachadas. Requiere validar viviendas dentro de bloques.
2. **PNOA/ortofoto:** imagen aérea y comprobación visual de cubierta, sombras y edificios colindantes.
3. **PVGIS:** orientación solar, recurso fotovoltaico y producción mensual estimada.
4. **Planeamiento municipal:** protección urbanística solo donde exista API o ficha consultable por parcela. Un enlace genérico no aporta valor y se ha retirado.
5. **Registro autonómico de certificados:** reutilización de certificados previos si la Junta ofrece un acceso legal y automatizable; hoy no debe presumirse.

La regla de producto es: **dato oficial se aplica; deducción se etiqueta; dato técnico se confirma**.

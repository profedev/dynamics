# Despliegue en Vercel

La aplicación está preparada como un proyecto Express con exportación por defecto en `index.js`. Vercel la detecta y la publica como una única Vercel Function.

## Método A: GitHub + panel de Vercel

1. Crear un repositorio vacío en GitHub.
2. Copiar todos los archivos de este proyecto al repositorio.
3. Ejecutar:

```bash
git init
git add .
git commit -m "POC Dynamics F&O rentabilidad"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/TU-REPOSITORIO.git
git push -u origin main
```

4. En Vercel, seleccionar **Add New > Project**.
5. Importar el repositorio.
6. Dejar **Framework Preset** en detección automática.
7. No configurar Build Command ni Output Directory.
8. Cargar las variables de entorno opcionales.
9. Presionar **Deploy**.

## Método B: Vercel CLI

```bash
npm install
npm run deploy
```

Para publicar directamente en producción:

```bash
npm run deploy:prod
```

Durante el primer despliegue, la CLI solicitará vincular o crear el proyecto. Usar la carpeta actual como raíz y aceptar la configuración detectada.

## Variables de entorno recomendadas

| Variable | Valor sugerido | Uso |
|---|---:|---|
| `SEED` | `365` | Mantiene datos determinísticos |
| `MONTHS` | `24` | Meses históricos |
| `INVOICE_COUNT` | `720` | Cantidad de facturas/notas de crédito |
| `DEFAULT_PAGE_SIZE` | `100` | Registros por página cuando no se informa `$top` |
| `MAX_PAGE_SIZE` | `1000` | Límite máximo de `$top` |

No cargar `PORT` en Vercel.

## Verificación posterior

Reemplazar `TU-PROYECTO.vercel.app` por el dominio asignado:

```text
https://TU-PROYECTO.vercel.app/
https://TU-PROYECTO.vercel.app/health
https://TU-PROYECTO.vercel.app/data
https://TU-PROYECTO.vercel.app/data/$metadata
https://TU-PROYECTO.vercel.app/data/ProfitabilityView?$top=10&$count=true
```

La respuesta de `@odata.nextLink` debe usar el dominio HTTPS de Vercel.

También puede ejecutarse la validación automática:

```bash
npm run check:deploy -- https://TU-PROYECTO.vercel.app
```

## Conexión desde Microsoft Fabric

En una actividad REST/Copy Data:

```text
Base URL: https://TU-PROYECTO.vercel.app/data/
Relative URL: ProfitabilityView?$top=1000
Método: GET
Autenticación: Anonymous
```

Configurar paginación para continuar con el valor de `@odata.nextLink` hasta que deje de aparecer.

## Consideraciones serverless

- El dataset se genera en memoria durante el arranque de cada instancia.
- Los datos no se modifican ni persisten entre solicitudes.
- Con la misma semilla y fecha de ejecución, el contenido es reproducible.
- Aumentar mucho `INVOICE_COUNT` incrementa el tiempo de arranque y el consumo de memoria.
- Para la POC, se recomienda mantener entre 720 y 5.000 documentos.

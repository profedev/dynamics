# Dynamics 365 F&O – API mock de rentabilidad para Vercel

Proyecto Express que simula una fuente de **Dynamics 365 Finance & Operations** para una POC de análisis de rentabilidad. Está preparado para desplegarse directamente en **Vercel** como una única función serverless.

Los datos son sintéticos y no corresponden a una instancia real de Microsoft Dynamics ni a operaciones reales de Soriana.

## Incluye

- Entrada Vercel en `index.js` con exportación por defecto de Express.
- Configuración `vercel.json` y `.vercelignore`.
- API REST con respuestas similares a OData v4.
- Documento de servicio `/data` y metadatos `/data/$metadata`.
- Paginación mediante `@odata.nextLink`.
- `$top`, `$skip`, `$count`, `$select`, `$orderby` y un subconjunto de `$filter`.
- Dos entidades legales, seis tiendas, clientes, productos, facturas, costos y gastos.
- Vista consolidada de rentabilidad lista para Fabric o Power BI.
- Pruebas automáticas y colección de Postman.

## Despliegue rápido en Vercel

### Desde la CLI

```bash
npm install
npm run deploy
```

Producción:

```bash
npm run deploy:prod
```

### Desde GitHub

Subir el proyecto a GitHub e importarlo desde Vercel. No se necesita Build Command ni Output Directory. La detección automática identifica la aplicación Express.

La guía detallada está en [DEPLOY_VERCEL.md](./DEPLOY_VERCEL.md).

## Ejecución local tradicional

```bash
npm install
npm start
```

Abrir:

```text
http://localhost:3000
http://localhost:3000/health
http://localhost:3000/data
http://localhost:3000/data/$metadata
```

Para simular el entorno de Vercel localmente:

```bash
npm run dev:vercel
```

## Entidades

| Endpoint | Contenido |
|---|---|
| `/data/LegalEntities` | Entidades legales |
| `/data/Warehouses` | Tiendas y almacenes |
| `/data/Customers` | Clientes |
| `/data/Products` | Productos y costos estándar |
| `/data/SalesInvoiceHeaders` | Cabeceras de facturas y notas de crédito |
| `/data/SalesInvoiceLines` | Líneas con venta neta y costo |
| `/data/InventoryTransactions` | Movimientos de inventario |
| `/data/AllocatedExpenses` | Gastos mensuales por tienda |
| `/data/ProfitabilityView` | Vista analítica a nivel de línea |

## Consultas de ejemplo

```text
GET /data/ProfitabilityView?$top=10
```

```text
GET /data/ProfitabilityView?$filter=dataAreaId eq 'SORM' and SalesChannel eq 'ECOMMERCE'
```

```text
GET /data/ProfitabilityView?$select=InvoiceDate,WarehouseName,ProductCategory,NetAmount,GrossMarginAmount&$orderby=InvoiceDate desc&$top=100
```

```text
GET /data/ProfitabilityView?$filter=InvoiceDate ge '2025-01-01'&$count=true
```

```text
GET /data/Products?$filter=contains(ProductName,'café')
```

## Variables de entorno

| Variable | Predeterminado | Descripción |
|---|---:|---|
| `SEED` | 365 | Semilla de generación |
| `MONTHS` | 24 | Meses históricos |
| `INVOICE_COUNT` | 720 | Cantidad de documentos |
| `DEFAULT_PAGE_SIZE` | 100 | Tamaño de página predeterminado |
| `MAX_PAGE_SIZE` | 1000 | Máximo permitido por página |

`PORT` se usa únicamente con `npm start`; Vercel administra el puerto automáticamente.

## Conexión desde Microsoft Fabric

```text
Base URL: https://TU-PROYECTO.vercel.app/data/
Relative URL: ProfitabilityView?$top=1000
Método: GET
Autenticación: Anonymous
Paginación: continuar con @odata.nextLink
Destino: Lakehouse / Tables / bronze_profitability
```

## Métricas de rentabilidad

```text
GrossMarginAmount = NetAmount - CostAmount
GrossMarginPct = GrossMarginAmount / NetAmount
OperatingProfitAmount = GrossMarginAmount - AllocatedExpenseAmount
OperatingMarginPct = OperatingProfitAmount / NetAmount
```

Los gastos se asignan según la participación de cada línea en las ventas netas de la combinación empresa, mes y tienda.

## Pruebas

```bash
npm test
```

Después del despliegue, validar el dominio público con:

```bash
npm run check:deploy -- https://TU-PROYECTO.vercel.app
```

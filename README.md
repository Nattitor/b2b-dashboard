# Nattitor Operations

[English](#english) · [Español](#español) · [Live demo / Demo](https://nattitor-dashboard.vercel.app/)

![Nattitor Operations dashboard](public/preview.png)

## English

A read-only B2B dashboard for reviewing customer payments and collections. A portfolio project by **Freddy Guerra (Nattitor)**, built with Next.js, React, TypeScript, Tailwind CSS and SQLite. It runs on synthetic sample data, not real customer or payment records.

Open **Collections** to see the 14 payments from October 2026 that need follow-up: 10 pending and 4 failed, totaling USD 2,886 as of October 30.

### Pages

- **Overview**: collected revenue, paid transactions, active customers and payment success rate for the month to date, plus a six- or twelve-month revenue chart with its values in a table and a revenue-by-plan breakdown. The active-customers number opens a linked list of accounts.
- **Transactions**: search the ledger by reference, customer or email, and filter by status, billing period or plan. Each row opens an inspector with the full payment notes, and the current page or all matching rows export as CSV.
- **Collections**: filter pending and failed payments by month, then open any reference in Transactions.

Screenshots: [Transactions — desktop](docs/screenshots/transactions-desktop.png) · [Transactions — mobile](docs/screenshots/transactions-mobile.png) · [Collections — mobile](docs/screenshots/collections-mobile.png)

The dashboard adapts to desktop and mobile, switches between light and dark themes, and offers keyboard shortcuts: `/` focuses search and `Esc` closes dialogs. Amounts are in USD and dates use UTC. Revenue includes paid transactions only; it is not MRR.

### Run locally

You need **Node.js 24 LTS** and npm.

```sh
npm ci
npm run dev
```

Open the address printed in the terminal. No database account or environment variables are needed.

The first request creates `.data/nattitor.sqlite` if it is missing. The file stays on disk between restarts; existing databases are never reset or reseeded.

### Hosting

Node.js 24 is required. On a local machine or a server, SQLite uses the persistent `.data/` directory. Initial setup needs same-directory hard-link support; local checks used NTFS.

On Vercel, the read-only demo uses SQLite in the function's temporary directory. A new instance can recreate its own copy from the sample dataset. These copies are not shared or permanent and must not be used to store real payments or user changes. No external database account is needed.

For a server with persistent storage:

```sh
npm run build
npm start
```

Keep `.data/` between deployments and include it in your backups. Neither the database nor local environment files belong in Git.

### Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run format:check
```

`npm run db:status` reports the database location, snapshot date and record counts. It creates the database only if it is missing.

Browser tests use Google Chrome and a running app at `http://127.0.0.1:3100`. Set `PLAYWRIGHT_BASE_URL` for another address, then run `npm run test:e2e`.

## Español

Un dashboard B2B de solo lectura para consultar los pagos de clientes y seguir los cobros. Un proyecto de portfolio de **Freddy Guerra (Nattitor)**, desarrollado con Next.js, React, TypeScript, Tailwind CSS y SQLite. Usa datos sintéticos de ejemplo, no registros reales de clientes ni pagos.

En **Collections** podés revisar los 14 pagos de octubre de 2026 que requieren seguimiento. Al 30 de octubre, había 10 pendientes y 4 rechazados por un total de USD 2.886.

### Secciones

- **Overview**: lo cobrado, los pagos exitosos, los clientes activos y la tasa de éxito del mes en curso, más un gráfico de seis o doce meses con sus valores en una tabla y un desglose de ingresos por plan. El número de clientes activos abre una lista enlazada de cuentas.
- **Transactions**: buscá en el libro de transacciones por referencia, cliente o correo, y filtrá por estado, período o plan. Cada fila abre un panel con las notas completas del pago, y la página actual o todo el filtro se exportan como CSV.
- **Collections**: filtrá los pagos pendientes y rechazados por mes y abrí cada referencia en Transactions.

Capturas: [Transactions — escritorio](docs/screenshots/transactions-desktop.png) · [Transactions — móvil](docs/screenshots/transactions-mobile.png) · [Collections — móvil](docs/screenshots/collections-mobile.png)

El dashboard funciona en escritorio y móvil, alterna entre tema claro y oscuro, y ofrece atajos de teclado: `/` enfoca la búsqueda y `Esc` cierra los paneles. Los importes están en USD y las fechas usan UTC. Los ingresos incluyen solo transacciones pagadas; no son MRR.

### Ejecutar en local

Necesitás **Node.js 24 LTS** y npm.

```sh
npm ci
npm run dev
```

Abrí la dirección que aparece en la terminal. No hace falta una cuenta de base de datos ni configurar variables de entorno.

La primera consulta crea `.data/nattitor.sqlite` si el archivo no existe. La base se conserva entre reinicios; las bases existentes nunca se reinician ni se vuelven a cargar.

### Publicación

Hace falta Node.js 24. En una máquina local o un servidor, SQLite usa el directorio persistente `.data/`. La creación inicial requiere enlaces duros dentro del mismo directorio; las comprobaciones locales se hicieron en NTFS.

En Vercel, la demo de solo lectura usa SQLite en el directorio temporal de la función. Cada instancia nueva puede recrear su propia copia a partir de los datos de ejemplo. Las copias no se comparten ni son permanentes, por lo que no sirven para guardar pagos reales o cambios de usuarios. No hace falta una cuenta de base de datos externa.

En un servidor con almacenamiento persistente:

```sh
npm run build
npm start
```

Conservá `.data/` entre despliegues e incluila en las copias de seguridad. Ni la base ni los archivos de entorno locales deben subirse a Git.

### Comprobaciones

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run format:check
```

`npm run db:status` muestra la ubicación de la base, la fecha de corte y la cantidad de registros. Solo crea la base cuando no existe.

Las pruebas de navegador usan Google Chrome y la aplicación en `http://127.0.0.1:3100`. Para otra dirección, configurá `PLAYWRIGHT_BASE_URL` y ejecutá `npm run test:e2e`.

---

© Freddy Guerra (Nattitor). All rights reserved / Todos los derechos reservados.

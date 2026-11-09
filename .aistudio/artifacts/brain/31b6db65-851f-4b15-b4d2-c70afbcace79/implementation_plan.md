# Plan de Implementación: Integración PostgreSQL y Rastreo de Procedencia Bovina

Implementación de integración nativa con bases de datos relacionales PostgreSQL (servicios cloud como Neon, Supabase, RDS y servidores self-hosted), herramientas avanzadas de gestión de tablas (verificador de conexión, explorador de tablas, inspector de esquemas DDL, sincronización y respaldo rápido) e incorporación del sistema de rastreo de origen y procedencia geográfica para cada animal en el hato ganadero.

---

## 1. Alcance y Respuestas del Productor
Conforme a las aclaraciones recibidas:
1. **Conexión PostgreSQL:** Configuración directa para bases de datos PostgreSQL externas (soporte para connection strings y parámetros individuales: Host, Puerto, Base de datos, Usuario, Contraseña, SSL habilitado), con optimización para servicios cloud (Supabase, Neon, AWS RDS) y servidores autohospedados (PostgreSQL local o en servidor propio).
2. **Procedencia y Ubicación de Animales:** Estructura completa de procedencia con tipo de origen (*Nacido en la finca*, *Comprado*, *Feria Ganadera/Subasta*, *Traslado Externo*), municipio/finca/vendedor de procedencia, fecha de ingreso y vinculación financiera (costo de compra en Lempiras `L` si fue adquirido).
3. **Herramientas de Gestión de Tablas en Configuración:**
   - Probador de conexión en tiempo real con diagnóstico de latencia y versión PostgreSQL.
   - Vista general de tablas con conteo de registros y tamaños.
   - Inspector de esquemas (DDL y columnas de cada tabla).
   - Sincronización de datos bidireccional (migrar o respaldar entre SQLite local y PostgreSQL remoto).
   - Respaldo rápido y restauración directa.

---

## 2. Arquitectura de Datos y Modificaciones en Esquemas

### A. Base de Datos Local y Remota (PostgreSQL & SQLite)
- **Extensión de tabla `Bovinos`:**
  - `OrigenTipo TEXT NOT NULL DEFAULT 'NacidoEnFinca'` ('NacidoEnFinca', 'Comprado', 'FeriaGanadera', 'TrasladoExterno')
  - `OrigenLugar TEXT NOT NULL DEFAULT 'Finca Matriz'` (Nombre de la finca de procedencia, municipio, departamento de Honduras o subasta)
  - `FechaIngresoOProcedencia TEXT NOT NULL`
  - `CostoCompraLempiras REAL DEFAULT 0.0`
  - `UbicacionCorral TEXT NOT NULL` (Potrero, manga o corral actual)
  - `IdSitio TEXT NOT NULL` (Finca o predio actual)
- **Dependencia de Backend:**
  - Instalar `pg` y `@types/pg` en `package.json` para comunicación directa con instancias PostgreSQL mediante connection pooling seguro.
- **Rutas API REST en `server.ts`:**
  - `POST /api/postgres/test`: Valida credenciales, prueba latencia y obtiene la versión del motor PostgreSQL.
  - `POST /api/postgres/tables`: Lista tablas, conteo de filas, claves primarias y campos.
  - `POST /api/postgres/schema`: Genera o inspecciona el DDL estructurado de las tablas ganaderas en PostgreSQL.
  - `POST /api/postgres/sync`: Sincroniza datos entre la base de datos local y el servidor PostgreSQL remoto con resolución de conflictos.
  - `POST /api/postgres/backup-sql`: Genera volcado SQL exportable compatible con PostgreSQL (`pg_dump` format).
  - `POST /api/postgres/restore-sql`: Ejecuta comandos DDL y DML para restaurar tablas en PostgreSQL.

---

## 3. Componentes y Modificaciones Visuales

### A. Módulo de Configuración (`VistaConfiguracion.jsx`)
- Agregar nueva sub-pestaña: **"Base de Datos PostgreSQL"** (junto a Finanzas, Supabase y Respaldos).
- Subsecciones dentro de la pestaña PostgreSQL:
  1. **Conector y Credenciales:** Conexión mediante URL / Connection String (`postgres://user:pass@host:port/dbname?sslmode=require`) o formulario desagregado (Host, Puerto, Base de Datos, Usuario, Clave, SSL).
  2. **Panel de Diagnóstico y Estado:** Estado de conexión en vivo, latencia (ms), versión de PostgreSQL y base de datos activa.
  3. **Explorador y Gestión de Tablas:** Tabla con indicadores de cada entidad (`Sitios`, `Bovinos`, `OperacionesTraslado`, `TransaccionesComerciales`, `RegistrosAlimentacion`, `RegistrosFinancierosFinca`, `RegistrosVentaLeche`), conteo de registros locales vs. remotos y estado de sincronización.
  4. **Inspector de Esquema DDL:** Visualizador del script SQL DDL para crear o actualizar tablas en PostgreSQL en un clic.
  5. **Herramientas de Sincronización y Respaldo:** Botones para "Sincronizar Todo a PostgreSQL", "Descargar Respaldo SQL para PostgreSQL" y "Probar Conexión".

### B. Formulario de Bovino (`FormularioBovino.jsx`)
- En el bloque de Identificación y Ubicación:
  - Añadir selector de **Tipo de Origen**:
    - *Nacido en la Finca* (Hato Propio)
    - *Comprado en Finca Vecina / Particular*
    - *Comprado en Feria Ganadera o Subasta*
    - *Traslado desde Otra Propiedad*
  - Añadir campo **Procedencia / Finca o Municipio de Origen** (con sugerencias ganaderas hondureñas: Olancho, Colón, Atlántida, El Paraíso, Yoro, etc.).
  - Añadir campo de **Fecha de Ingreso / Procedencia**.
  - Si es *Comprado*, permitir ingresar el **Costo de Compra en Lempiras (L)** para registrarlo automáticamente en el libro contable campesino y la ficha del animal.

### C. Expediente del Bovino (`ExpedienteBovino.jsx`) e Inventario (`TablaInventarioBovinos.jsx`)
- Mostrar insignia destacada de **Procedencia**:
  - Distintivo visual (ej. *Nacido en Finca* en verde, *Comprado: Juticalpa, Olancho* en azul, etc.).
  - Sección en el expediente con historial de procedencia geográfica, costo de compra original y corral/potrero actual.
- Filtrado rápido en la tabla de inventario por origen (Nacidos vs. Comprados vs. Traslados).

### D. Integración Financiera (`VistaFinanzasFinca.jsx`)
- Vincular las compras de ganado registradas en el origen de los animales con los egresos de la finca, permitiendo ver la inversión total en ganado comprado versus ganado nacido en la finca.

---

## 4. Plan de Verificación

1. **Compilación y Linteo:**
   - Ejecutar `compile_applet` y `lint_applet` para garantizar cero errores de TypeScript y JSX.
2. **Pruebas de Conexión PostgreSQL:**
   - Probar conector de PostgreSQL con parámetros válidos e inválidos para validar el manejo elegante de errores.
   - Verificar cálculo de conteo de tablas y visualización del esquema DDL.
3. **Pruebas de Registro de Origen y Procedencia:**
   - Crear un animal nuevo con origen "Comprado en Feria Ganadera de Juticalpa" y validar que se guarde con su costo en Lempiras.
   - Crear un animal "Nacido en Finca" y comprobar su visualización en el expediente.
4. **Verificación en Viewports Reducidos:**
   - Comprobar que los nuevos formularios y tablas de PostgreSQL se adapten fluidamente a pantallas pequeñas sin desbordamientos.

# AgroBovino: Autenticacion, Sitios/Organizaciones e Integracion Supabase

Sistema integral de gestion ganadera bovina con arquitectura desacoplada, integracion nativa con base de datos en la nube Supabase (PostgreSQL), pantalla de inicio de sesion con autorregistro, particion estricta por sitios u organizaciones y diseno riguroso sin sobrecarga de codigo.

---

### Decisiones de Usuario y Puntos Criticos

> [!IMPORTANT]
> **Decisiones confirmadas por el usuario y especificaciones tecnicas:**
> 1. **Integracion con Supabase como Base de Datos**:
>    - Base de datos relacional PostgreSQL en la nube mediante Supabase, con esquema DDL estructurado (`Sitios`, `Usuarios`, `Bovinos`, `RegistrosAlimentacion`, `OperacionesTraslado`, `TransaccionesComerciales`).
>    - Conector directo cliente/servidor para persistencia en Supabase, con soporte de credenciales de proyecto (URL y Clave Anon/Service) y sincronizacion con almacenamiento local para garantizar operacion continua sin conexion.
> 2. **Inicio de Sesion y Autorregistro**:
>    - Pantalla de inicio de sesion limpia con formulario de acceso (correo electronico y contrasena).
>    - Pestana de autorregistro para nuevos operadores.
>    - Administrador predeterminado sin contrasena si no existen usuarios, con modal de configuracion de cuenta para asignar contrasena y actualizar datos.
> 3. **Particion Estricta por Sitios u Organizaciones (Granjas / Fincas)**:
>    - Selector de sitio en la barra superior. Si no existe ningun sitio registrado, el sistema bloquea y solicita inmediatamente crear el primer sitio.
>    - Aislamiento absoluto de inventario: cada sitio visualiza unicamente su propio ganado, raciones alimentarias y movimientos, sin consolidacion cruzada no autorizada.
> 4. **Estandar de Codigo NASA y Cero Bloat**:
>    - PascalCase estricto en todas las clases, atributos, metodos y esquemas (`IdSitio`, `IdArete`, `ObtenerBovinos()`, `GuardarBovino()`).
>    - Prohibicion total de guiones bajos (`_`) y eliminacion de tildes en identificadores y esquemas.
>    - Codigo riguroso, directo, sin librerias innecesarias ni bloat arquitectonico.

---

### 1. Vision General y Concepto Central

- **Que hace**: Permite a empresas ganaderas y administradores de fincas gestionar multiples sitios u organizaciones de forma completamente aislada, controlando el ciclo biológico, sanitario, reproductivo, alimentario y comercial de cada bovino, respaldado directamente en la base de datos Supabase con persistencia local de respaldo.
- **Audiencia Objetivo**: Administradores de fincas, veterinarios y operadores de campo que requieren una herramienta de escritorio precisa, agil y sin distracciones.
- **Valor Principal**: Datos completamente aislados por unidad productiva (sitio), seguridad de acceso con roles definidos y garantia de integridad de datos relacionales en Supabase.

---

### 2. Experiencia de Usuario y Diseno Visual

- **Flujos Principales**:
  1. *Acceso y Autenticacion*:
     - Al ingresar, si el usuario no tiene sesion activa, se presenta la `PantallaInicioSesion` con opciones para Iniciar Sesion, Registrarse como Operador o Entrar como Administrador Inicial (sin contrasena si el sistema es nuevo).
  2. *Seleccion y Creacion de Sitio Obligatoria*:
     - Una vez autenticado, el sistema verifica la existencia de sitios. Si no hay ninguno, se abre automaticamente el modal `ModalCrearSitio`.
     - El operador selecciona su sitio de trabajo desde el selector superior; toda la vista de inventario, alimentos y reportes se filtra instantaneamente por dicho sitio.
  3. *Gestion de Expediente y Alimentacion*:
     - Exploracion en tabla de alta densidad del hato perteneciente exclusivamente al sitio activo.
     - Registro y edicion de bovinos con las 6 dimensiones tecnicas (identificacion, biologia, genetica, salud, reproduccion y comercio).
  4. *Configuracion de Cuenta y Credenciales Supabase*:
     - Modal de usuario para establecer contrasena permanente.
     - Pestana de administracion donde se puede ingresar o verificar las credenciales de Supabase (`URL` y `AnonKey`), ejecutar el script SQL DDL e iniciar sincronizaciones en caliente.

- **Identidad Visual y Tema**:
  - *Estetica*: Estilo de aplicacion de escritorio profesional, utilitario y de alta precision ganadera.
  - *Paleta de Colores*: Fondo pizarra suave y paneles en gris alpino (`#f8fafc`, `#f1f5f9`), acentos en verde pastizal y esmeralda sobrio (`#15803d`, `#059669`), bordes precisos (`#e2e8f0`, `#cbd5e1`).
  - *Tipografia y Jerarquia*: Inter / Roboto con soporte de numeros tabulares (`font-mono` en aretes, pesos y costos) para comparacion visual rapida.
  - *Regla Zero-Pill y Sin Bloat*: Botones rectangulares con bordes redondeados sutiles (radio maximo 6px), badges semanticos discretos, sin animaciones pesadas ni componentes superfluos.

---

### 3. Decisiones de Producto y Concesiones Tecnicas

- **Decision 1: Integracion con Supabase**:
  - *Enfoque*: Proporcionar el esquema DDL relacional de PostgreSQL optimizado para Supabase con soporte para llamadas a la API REST de Supabase (`/rest/v1/...`) o mediante el cliente estandar, manteniendo un intermediario en el servidor Node.js/Express y contingencia local en SQLite.
  - *Razon*: Cumple directamente con el requerimiento del usuario, asegurando persistencia en la nube sin requerir infraestructura compleja de servidores adicionales.
- **Decision 2: Particion Estricta por `IdSitio`**:
  - *Enfoque*: Cada registro de tabla (`Bovinos`, `RegistrosAlimentacion`, `OperacionesTraslado`, `TransaccionesComerciales`) incluye la clave foranea obligatoria `IdSitio`.
  - *Razon*: Responde a la orden de aislamiento estricto entre granjas, impidiendo la mezcla accidental de inventarios.
- **Decision 3: Cuenta de Administrador Inicial sin Contrasena**:
  - *Enfoque*: Facilita el primer despliegue sin configuraciones externas previas, requiriendo luego que el usuario asigne una contrasena mediante el modal de configuracion de cuenta.

---

### 4. Arquitectura Tecnica y Estrategia de Datos

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          SUPABASE (POSTGRESQL NUBE)                         │
│                    API REST / POSTGREST & CLIENTE JS                        │
│                                                                             │
│  ┌───────────────────────────────┐     ┌─────────────────────────────────┐  │
│  │            Sitios             │     │            Usuarios             │  │
│  │ - IdSitio (PK)                │     │ - IdUsuario (PK)                │  │
│  │ - NombreSitio                 │     │ - CorreoElectronico (UNIQUE)    │  │
│  │ - UbicacionGeografica         │     │ - ClaveHash                     │  │
│  │ - FechaCreacion               │     │ - NombreCompleto                │  │
│  └──────────────┬────────────────┘     │ - RolUsuario (Admin / Operador) │  │
│                 │                      │ - IdSitioPredeterminado (FK)    │  │
│                 │ 1:N                  └─────────────────────────────────┘  │
│                 │                                                           │
│                 ├──────────────────────┬──────────────────────┐             │
│                 │                      │                      │             │
│        ┌────────▼────────┐    ┌────────▼────────┐    ┌────────▼────────┐    │
│        │     Bovinos     │    │  Alimentacion   │    │    Traslados    │    │
│        │ - IdArete (PK)  │    │ - IdAlimento(PK)│    │ - IdOperacion   │    │
│        │ - IdSitio (FK)  │    │ - IdSitio (FK)  │    │ - IdSitio (FK)  │    │
│        │ - DatosBovino...│    │ - Stock, Insumo │    │ - Origen, Dest. │    │
│        └─────────────────┘    └─────────────────┘    └─────────────────┘    │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                         Sincronizacion / Conector
                                       │
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                    BACKEND LOCAL (server.ts / Express)                      │
│        API REST: /api/v1/sitios, /api/v1/bovinos, /api/v1/autenticacion     │
│             Persistencia SQLite de Contingencia (AgroBovinoDatos.db)        │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                     FRONTEND REACT (JavaScript / Electron)                  │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │              BarraSuperior: Selector Sitios + Perfil Usuario          │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │  Vistas: ListadoBovinos | ExpedienteBovino | RegistroAlimentacion...  │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │  Modales: PantallaInicioSesion | ModalCrearSitio | ModalCuenta        │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### Modelo de Datos y Entidades Principales

1. **`Sitios`**:
   - `IdSitio` (Texto, Clave Primaria)
   - `NombreSitio` (Texto, Obligatorio)
   - `UbicacionGeografica` (Texto)
   - `SuperficieHectareas` (Numero)
   - `FechaCreacion` (FechaHora)

2. **`Usuarios`**:
   - `IdUsuario` (Texto, Clave Primaria)
   - `CorreoElectronico` (Texto, Unico)
   - `ClaveAcceso` (Texto / Hash)
   - `NombreCompleto` (Texto)
   - `RolUsuario` (`'Administrador'` | `'Operador'`)
   - `IdSitioPredeterminado` (Texto, Clave Foranea a `Sitios`)

3. **`Bovinos` (Particionado por `IdSitio`)**:
   - `IdArete` (Texto, Clave Primaria)
   - `IdSitio` (Texto, Clave Foranea Obligatoria)
   - `Apodo` (Texto)
   - `DatosBiologicos` (Objeto: Sexo, FechaNacimiento, PesoActual, etc.)
   - `ComposicionRaza` (Objeto: RazaPredominante, EsMestizo, Porcentajes, etc.)
   - `EstadoSalud` (Objeto: CondicionGeneral, Vacunas, Tratamientos, etc.)
   - `EstadoReproductivo` (Objeto: Categoria, Prenez, HistorialPartos, etc.)
   - `RegistroComercial` (Objeto: FechaIngreso, CostoCompra, PrecioVenta, etc.)

4. **`RegistrosAlimentacion` (Particionado por `IdSitio`)**:
   - `IdAlimento` (Texto, Clave Primaria)
   - `IdSitio` (Texto, Clave Foranea Obligatoria)
   - `NombreInsumo` (Texto)
   - `TipoAlimento` (Texto)
   - `CantidadDisponibleKilos` (Numero)
   - `CostoPorKilo` (Numero)

---

### 5. Plan de Ejecucion Paso a Paso

1. **Backend y Esquemas SQL Supabase**:
   - Actualizar `/backend/SupabaseEsquema.sql` con sintaxis PostgreSQL pura lista para copiar y pegar en el SQL Editor de Supabase.
   - Actualizar `server.ts` con tablas y consultas SQLite particionadas por `IdSitio` y endpoints de autenticacion y sitios.
2. **Cliente API y Conector Supabase**:
   - Refactorizar `src/servicios/ClienteApiRest.js` para incluir manejo de sesion de usuario, seleccion de sitio activo y sincronizador con Supabase.
3. **Componentes de Autenticacion y Organizaciones**:
   - Crear `src/componentes/PantallaInicioSesion.jsx` (inicio de sesion, registro y acceso directo de administrador).
   - Crear `src/componentes/ModalCrearSitio.jsx` (creacion agil de nueva granja u organizacion).
   - Crear `src/componentes/ModalConfiguracionCuenta.jsx` (gestion de perfil y cambio de contrasena).
   - Actualizar `src/componentes/BarraSuperior.jsx` con el selector de sitios y el menu de usuario activo.
4. **Filtro Estricto en Componentes Operativos**:
   - Modificar `src/App.jsx` para gestionar el estado de sesion y sitio activo, condicionando la visualizacion de datos exclusivamente al sitio seleccionado.
   - Adaptar `src/componentes/ListadoBovinos.jsx` y `src/componentes/RegistroAlimentacion.jsx` para pasar y persistir `IdSitio`.
5. **Panel de Integracion Supabase**:
   - Enriquecer `src/componentes/ImportadorReferencias.jsx` con el configurador de conexion de Supabase (URL de Proyecto y Anon Key) y verificacion de estado de sincronizacion.
6. **Verificacion y Compilacion**:
   - Probar flujos completos: inicio de sesion, creacion de sitio, cambio de sitio con aislamiento de inventario, registro de bovinos y sincronizacion.
   - Ejecutar `compile_applet` para validar compilacion sin errores.

// AgroBovino - Cliente de Comunicacion con API REST Local y Supabase Cloud
// Reglas de Codificacion NASA: PascalCase estricto, sin guiones bajos, sin tildes, espanol tecnico

const ClaveAlmacenamientoLocal = 'AgroBovinoDatosCliente';
const ClaveAlmacenamientoSesion = 'AgroBovinoSesionUsuario';
const ClaveAlmacenamientoSitio = 'AgroBovinoSitioActivo';
const ClaveAlmacenamientoSupabase = 'AgroBovinoSupabaseConfig';

function ObtenerDatosRespaldoLocal() {
  try {
    const Serializado = localStorage.getItem(ClaveAlmacenamientoLocal);
    if (Serializado) {
      return JSON.parse(Serializado);
    }
  } catch (ErrorLocal) {
    console.warn('Almacenamiento local no disponible:', ErrorLocal);
  }

  const DatosBase = {
    Sitios: [
      {
        IdSitio: 'SITIO-01',
        NombreSitio: 'Rancho Santa Fe - Matriz',
        UbicacionGeografica: 'Zona Valle Central, Sector 4',
        SuperficieHectareas: 240.5,
        FechaCreacion: '2023-01-01',
      },
      {
        IdSitio: 'SITIO-02',
        NombreSitio: 'Hacienda San Jose - Engorde',
        UbicacionGeografica: 'Zona Altiplano Norte, Km 18',
        SuperficieHectareas: 180.0,
        FechaCreacion: '2023-03-15',
      },
    ],
    Usuarios: [
      {
        IdUsuario: 'USR-ADMIN',
        NombreUsuario: 'admin',
        CorreoElectronico: 'admin@agrobovino.local',
        ClaveAcceso: '',
        NombreCompleto: 'Administrador Principal',
        RolUsuario: 'Ganadero',
        IdSitioPredeterminado: 'SITIO-01',
      },
      {
        IdUsuario: 'USR-QKTHR',
        NombreUsuario: 'qkthr',
        CorreoElectronico: 'qkthr@agrobovino.local',
        ClaveAcceso: '',
        NombreCompleto: 'Usuario qkthr',
        RolUsuario: 'Ganadero',
        IdSitioPredeterminado: 'SITIO-01',
      },
    ],
    Bovinos: [
      {
        IdArete: 'BOV-101',
        IdSitio: 'SITIO-01',
        NombreApodo: 'La Consentida',
        UbicacionCorral: 'Potrero Norte 3',
        PesoActualKilogramos: 520.0,
        FechaRegistro: '2023-04-01',
        DatosBiologicos: {
          Sexo: 'Hembra',
          FechaNacimiento: '2023-03-15',
          EtapaEtaria: 'Vaca',
          Temperamento: ['Tranquila', 'Docil', 'Mansa'],
        },
        ComposicionRaza: {
          EsMestizo: false,
          RazaEspecifica: 'Angus',
          PorcentajesMestizaje: { Angus: 100 },
        },
        EstadoSalud: {
          CondicionActual: 'Vivo',
          CondicionMedica: 'Sano',
          TipoEnfermedad: 'N/A',
          CondicionFisica: 4,
          EstadoReproductivo: {
            EstadoReproductivo: 'Embarazo',
            DuracionEmbarazoMeses: 6,
          },
        },
        ListaTraslados: [],
        ListaTransacciones: [],
      },
      {
        IdArete: 'BOV-202',
        IdSitio: 'SITIO-01',
        NombreApodo: 'General',
        UbicacionCorral: 'Corral Reproduccion 1',
        PesoActualKilogramos: 780.0,
        FechaRegistro: '2022-09-01',
        DatosBiologicos: {
          Sexo: 'Macho',
          FechaNacimiento: '2022-08-10',
          EtapaEtaria: 'Toro',
          Temperamento: ['Lider', 'Vigilante', 'Imponente'],
        },
        ComposicionRaza: {
          EsMestizo: true,
          RazaEspecifica: 'Mestizo',
          PorcentajesMestizaje: { Brahman: 50, Simmental: 50 },
        },
        EstadoSalud: {
          CondicionActual: 'Vivo',
          CondicionMedica: 'Sano',
          TipoEnfermedad: 'N/A',
          CondicionFisica: 5,
          EstadoReproductivo: {
            EstadoReproductivo: 'Fertil',
          },
        },
        ListaTraslados: [],
        ListaTransacciones: [],
      },
      {
        IdArete: 'BOV-303',
        IdSitio: 'SITIO-01',
        NombreApodo: 'Lucero',
        UbicacionCorral: 'Corral Cuarentena',
        PesoActualKilogramos: 310.0,
        FechaRegistro: '2024-02-12',
        DatosBiologicos: {
          Sexo: 'Macho',
          FechaNacimiento: '2024-01-20',
          EtapaEtaria: 'Novillo',
          Temperamento: ['Curioso', 'Energetico'],
        },
        ComposicionRaza: {
          EsMestizo: false,
          RazaEspecifica: 'Hereford',
          PorcentajesMestizaje: { Hereford: 100 },
        },
        EstadoSalud: {
          CondicionActual: 'Vivo',
          CondicionMedica: 'Enfermo',
          TipoEnfermedad: 'Neumonia Bovina Leve',
          CondicionFisica: 3,
          EstadoReproductivo: {
            EstadoReproductivo: 'Fertil',
          },
        },
        ListaTraslados: [],
        ListaTransacciones: [],
      },
      {
        IdArete: 'BOV-404',
        IdSitio: 'SITIO-02',
        NombreApodo: 'Relampago',
        UbicacionCorral: 'Lote Engorde A',
        PesoActualKilogramos: 640.0,
        FechaRegistro: '2023-02-01',
        DatosBiologicos: {
          Sexo: 'Macho',
          FechaNacimiento: '2023-01-10',
          EtapaEtaria: 'Novillo',
          Temperamento: ['Agil', 'Alerta'],
        },
        ComposicionRaza: {
          EsMestizo: false,
          RazaEspecifica: 'Charolais',
          PorcentajesMestizaje: { Charolais: 100 },
        },
        EstadoSalud: {
          CondicionActual: 'Vivo',
          CondicionMedica: 'Sano',
          TipoEnfermedad: 'N/A',
          CondicionFisica: 5,
          EstadoReproductivo: {
            EstadoReproductivo: 'Fertil',
          },
        },
        ListaTraslados: [],
        ListaTransacciones: [],
      },
    ],
    Alimentos: [
      {
        IdAlimento: 'ALM-01',
        IdSitio: 'SITIO-01',
        NombreInsumo: 'Heno de Alfalfa Premium',
        TipoCategoria: 'Forraje',
        StockDisponibleKilogramos: 12500.0,
        CostoPorKilogramo: 4.5,
        RacionDiariaKilogramos: 12.0,
        LoteAsignado: 'Lote General 1',
        CostoDiarioCalculado: 54.0,
      },
      {
        IdAlimento: 'ALM-02',
        IdSitio: 'SITIO-01',
        NombreInsumo: 'Ensilado de Maiz',
        TipoCategoria: 'Forraje',
        StockDisponibleKilogramos: 28000.0,
        CostoPorKilogramo: 2.8,
        RacionDiariaKilogramos: 18.0,
        LoteAsignado: 'Lote Vacas Productoras',
        CostoDiarioCalculado: 50.4,
      },
      {
        IdAlimento: 'ALM-05',
        IdSitio: 'SITIO-02',
        NombreInsumo: 'Pasto Guinea Seco',
        TipoCategoria: 'Forraje',
        StockDisponibleKilogramos: 8500.0,
        CostoPorKilogramo: 3.2,
        RacionDiariaKilogramos: 10.0,
        LoteAsignado: 'Lote Engorde Norte',
        CostoDiarioCalculado: 32.0,
      },
    ],
    OperacionesTraslado: [],
    TransaccionesComerciales: [],
  };

  GuardarDatosRespaldoLocal(DatosBase);
  return DatosBase;
}

function GuardarDatosRespaldoLocal(Datos) {
  try {
    localStorage.setItem(ClaveAlmacenamientoLocal, JSON.stringify(Datos));
  } catch (ErrorLocal) {
    console.warn('Fallo al escribir en almacenamiento local:', ErrorLocal);
  }
}

export const ClienteApiRest = {
  // ============================================================================
  // GESTION DE SESION Y AUTENTICACION
  // ============================================================================

  ObtenerUsuarioSesion() {
    try {
      const Sesion = localStorage.getItem(ClaveAlmacenamientoSesion);
      return Sesion ? JSON.parse(Sesion) : null;
    } catch {
      return null;
    }
  },

  GuardarUsuarioSesion(Usuario) {
    try {
      localStorage.setItem(ClaveAlmacenamientoSesion, JSON.stringify(Usuario));
    } catch (ErrorSesion) {
      console.warn('Error al guardar sesion:', ErrorSesion);
    }
  },

  CerrarSesion() {
    try {
      localStorage.removeItem(ClaveAlmacenamientoSesion);
    } catch (ErrorSesion) {
      console.warn('Error al cerrar sesion:', ErrorSesion);
    }
  },

  async IniciarSesion(IdentificadorAcceso, ClaveAcceso) {
    try {
      const Respuesta = await fetch('/api/v1/autenticacion/iniciarsesion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ IdentificadorAcceso, ClaveAcceso }),
      });

      if (!Respuesta.ok) {
        const ErrorData = await Respuesta.json().catch(() => ({}));
        throw new Error(ErrorData.detail || ErrorData.Mensaje || 'Error al iniciar sesion');
      }

      const Datos = await Respuesta.json();
      this.GuardarUsuarioSesion(Datos.Usuario);

      // Si el usuario tiene un sitio predeterminado, establecerlo
      if (Datos.Usuario.IdSitioPredeterminado) {
        this.EstablecerSitioActivo(Datos.Usuario.IdSitioPredeterminado);
      }

      return Datos.Usuario;
    } catch (ErrorRed) {
      if (ErrorRed.message && ErrorRed.message.includes('pendiente de aprobacion')) {
        throw ErrorRed;
      }
      console.warn('Modo contingencia en inicio de sesion:', ErrorRed);
      // Fallback local: buscar en datos locales por correo O por nombre de usuario
      const Local = ObtenerDatosRespaldoLocal();
      const TerminoLimpio = IdentificadorAcceso.trim().toLowerCase();
      const UsuarioEncontrado = Local.Usuarios?.find(
        U => (U.CorreoElectronico && U.CorreoElectronico.toLowerCase() === TerminoLimpio) ||
             (U.NombreUsuario && U.NombreUsuario.toLowerCase() === TerminoLimpio)
      );

      if (UsuarioEncontrado) {
        if (UsuarioEncontrado.Aprobado === 0 && !['Administrador', 'Ganadero'].includes(UsuarioEncontrado.RolUsuario)) {
          throw new Error('Su cuenta esta pendiente de aprobacion por el administrador.');
        }
        if (UsuarioEncontrado.ClaveAcceso !== '' && UsuarioEncontrado.ClaveAcceso !== ClaveAcceso) {
          throw new Error('Contrasena incorrecta');
        }
        const UsuarioSesion = {
          IdUsuario: UsuarioEncontrado.IdUsuario,
          NombreUsuario: UsuarioEncontrado.NombreUsuario || '',
          CorreoElectronico: UsuarioEncontrado.CorreoElectronico,
          NombreCompleto: UsuarioEncontrado.NombreCompleto,
          RolUsuario: UsuarioEncontrado.RolUsuario,
          IdSitioPredeterminado: UsuarioEncontrado.IdSitioPredeterminado,
          TieneClaveConfigurada: UsuarioEncontrado.ClaveAcceso !== '',
        };
        this.GuardarUsuarioSesion(UsuarioSesion);
        return UsuarioSesion;
      }
      throw new Error(ErrorRed.message || 'Usuario o correo no encontrado');
    }
  },

  async RegistrarOperador(DatosUsuario) {
    try {
      const Respuesta = await fetch('/api/v1/autenticacion/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(DatosUsuario),
      });

      if (!Respuesta.ok) {
        const ErrorData = await Respuesta.json().catch(() => ({}));
        throw new Error(ErrorData.detail || ErrorData.Mensaje || 'Error al registrar operador');
      }

      const Datos = await Respuesta.json();
      return Datos;
    } catch (ErrorRed) {
      console.warn('Contingencia en registro:', ErrorRed);
      const Local = ObtenerDatosRespaldoLocal();
      if (!Local.Usuarios) Local.Usuarios = [];

      const CorreoLimpio = DatosUsuario.CorreoElectronico.trim().toLowerCase();
      const NombreUsuarioLimpio = (DatosUsuario.NombreUsuario || CorreoLimpio.split('@')[0]).trim().toLowerCase();

      const YaExiste = Local.Usuarios.some(
        U => U.CorreoElectronico.toLowerCase() === CorreoLimpio ||
             (U.NombreUsuario && U.NombreUsuario.toLowerCase() === NombreUsuarioLimpio)
      );
      if (YaExiste) {
        throw new Error('El correo o nombre de usuario ya se encuentra registrado');
      }

      const NuevoUsuario = {
        IdUsuario: `USR-${Date.now().toString(36).toUpperCase()}`,
        NombreUsuario: NombreUsuarioLimpio,
        CorreoElectronico: CorreoLimpio,
        ClaveAcceso: DatosUsuario.ClaveAcceso || '',
        NombreCompleto: DatosUsuario.NombreCompleto,
        RolUsuario: 'Operador',
        IdSitioPredeterminado: DatosUsuario.IdSitioPredeterminado || 'SITIO-01',
        Activo: 1,
        Aprobado: 0, // Requiere aprobacion por el administrador
      };

      Local.Usuarios.push(NuevoUsuario);
      GuardarDatosRespaldoLocal(Local);

      return {
        Mensaje: 'Cuenta registrada. Requiere aprobacion del administrador para iniciar sesion.',
        RequiereAprobacion: true,
        Usuario: NuevoUsuario,
      };
    }
  },

  async ListarUsuarios() {
    try {
      const Respuesta = await fetch('/api/v1/autenticacion/usuarios');
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia al listar usuarios:', ErrorRed);
    }
    const Local = ObtenerDatosRespaldoLocal();
    return Local.Usuarios || [];
  },

  async AprobarUsuario(IdUsuario, Aprobado = true) {
    try {
      const Respuesta = await fetch('/api/v1/autenticacion/aprobar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ IdUsuario, Aprobado }),
      });
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia al aprobar usuario:', ErrorRed);
    }
    const Local = ObtenerDatosRespaldoLocal();
    const Usuario = Local.Usuarios?.find(U => U.IdUsuario === IdUsuario);
    if (Usuario) {
      Usuario.Aprobado = Aprobado ? 1 : 0;
      GuardarDatosRespaldoLocal(Local);
      return { Mensaje: `Usuario ${Aprobado ? 'aprobado' : 'rechazado'} localmente` };
    }
    throw new Error('Usuario no encontrado');
  },

  async ActualizarRolUsuario(IdUsuario, RolUsuario) {
    try {
      const Respuesta = await fetch('/api/v1/autenticacion/rol', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ IdUsuario, RolUsuario }),
      });
      if (Respuesta.ok) return await Respuesta.json();
      const ErrorData = await Respuesta.json().catch(() => ({}));
      throw new Error(ErrorData.Mensaje || 'No fue posible actualizar el rol');
    } catch (ErrorRed) {
      const Local = ObtenerDatosRespaldoLocal();
      const Usuario = Local.Usuarios?.find(U => U.IdUsuario === IdUsuario);
      if (Usuario) {
        Usuario.RolUsuario = RolUsuario;
        GuardarDatosRespaldoLocal(Local);
        return { Mensaje: `Rol actualizado a ${RolUsuario} localmente` };
      }
      throw new Error(ErrorRed.message || 'Usuario no encontrado');
    }
  },

  async EliminarUsuario(IdUsuario) {
    try {
      const Respuesta = await fetch(`/api/v1/usuarios/${encodeURIComponent(IdUsuario)}`, {
        method: 'DELETE',
      });
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia al eliminar usuario:', ErrorRed);
    }
    const Local = ObtenerDatosRespaldoLocal();
    Local.Usuarios = (Local.Usuarios || []).filter(U => U.IdUsuario !== IdUsuario);
    GuardarDatosRespaldoLocal(Local);
    return { Mensaje: 'Usuario eliminado' };
  },

  async ActualizarPerfil(DatosActualizados) {
    try {
      const Respuesta = await fetch('/api/v1/autenticacion/perfil', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(DatosActualizados),
      });

      if (!Respuesta.ok) {
        const ErrorData = await Respuesta.json().catch(() => ({}));
        throw new Error(ErrorData.Mensaje || 'Error al actualizar perfil');
      }

      const Datos = await Respuesta.json();
      this.GuardarUsuarioSesion(Datos.Usuario);
      return Datos.Usuario;
    } catch (ErrorRed) {
      console.warn('Contingencia en actualizacion de perfil:', ErrorRed);
      const Local = ObtenerDatosRespaldoLocal();
      const Indice = Local.Usuarios?.findIndex(U => U.IdUsuario === DatosActualizados.IdUsuario);
      if (Indice !== -1 && Local.Usuarios) {
        if (DatosActualizados.NombreCompleto) Local.Usuarios[Indice].NombreCompleto = DatosActualizados.NombreCompleto;
        if (DatosActualizados.NuevaClaveAcceso !== undefined) Local.Usuarios[Indice].ClaveAcceso = DatosActualizados.NuevaClaveAcceso;
        if (DatosActualizados.IdSitioPredeterminado) Local.Usuarios[Indice].IdSitioPredeterminado = DatosActualizados.IdSitioPredeterminado;
        GuardarDatosRespaldoLocal(Local);

        const UsuarioSesion = {
          IdUsuario: Local.Usuarios[Indice].IdUsuario,
          CorreoElectronico: Local.Usuarios[Indice].CorreoElectronico,
          NombreCompleto: Local.Usuarios[Indice].NombreCompleto,
          RolUsuario: Local.Usuarios[Indice].RolUsuario,
          IdSitioPredeterminado: Local.Usuarios[Indice].IdSitioPredeterminado,
          TieneClaveConfigurada: Boolean(Local.Usuarios[Indice].ClaveAcceso),
        };
        this.GuardarUsuarioSesion(UsuarioSesion);
        return UsuarioSesion;
      }
      throw new Error(ErrorRed.message);
    }
  },

  // ============================================================================
  // GESTION DE SITIOS U ORGANIZACIONES (PARTICION DE DATOS)
  // ============================================================================

  ObtenerSitioActivo() {
    try {
      const Sitio = localStorage.getItem(ClaveAlmacenamientoSitio);
      return Sitio || 'SITIO-01';
    } catch {
      return 'SITIO-01';
    }
  },

  EstablecerSitioActivo(IdSitio) {
    try {
      localStorage.setItem(ClaveAlmacenamientoSitio, IdSitio);
    } catch (ErrorSitio) {
      console.warn('Error al guardar sitio activo:', ErrorSitio);
    }
  },

  async ListarSitios() {
    try {
      const Respuesta = await fetch('/api/v1/sitios');
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia en listado de sitios:', ErrorRed);
    }
    const Local = ObtenerDatosRespaldoLocal();
    return Local.Sitios || [];
  },

  async CrearSitio(NuevoSitio) {
    try {
      const Respuesta = await fetch('/api/v1/sitios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(NuevoSitio),
      });
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia en creacion de sitio:', ErrorRed);
    }
    const Local = ObtenerDatosRespaldoLocal();
    if (!Local.Sitios) Local.Sitios = [];
    const IdSitioFinal = NuevoSitio.IdSitio || `SITIO-${Date.now().toString(36).toUpperCase()}`;
    const SitioObj = {
      IdSitio: IdSitioFinal,
      NombreSitio: NuevoSitio.NombreSitio,
      UbicacionGeografica: NuevoSitio.UbicacionGeografica || '',
      SuperficieHectareas: Number(NuevoSitio.SuperficieHectareas) || 0,
      FechaCreacion: new Date().toISOString().split('T')[0],
      TotalBovinos: 0,
    };
    Local.Sitios.push(SitioObj);
    GuardarDatosRespaldoLocal(Local);
    return { Mensaje: 'Sitio creado localmente', Sitio: SitioObj };
  },

  async EliminarSitio(IdSitio) {
    try {
      const Respuesta = await fetch(`/api/v1/sitios/${encodeURIComponent(IdSitio)}`, {
        method: 'DELETE',
      });
      if (Respuesta.ok) return await Respuesta.json();
    } catch (ErrorRed) {
      console.warn('Contingencia en eliminacion de sitio:', ErrorRed);
    }
    const Local = ObtenerDatosRespaldoLocal();
    Local.Sitios = (Local.Sitios || []).filter(S => S.IdSitio !== IdSitio);
    Local.Bovinos = (Local.Bovinos || []).filter(B => B.IdSitio !== IdSitio);
    Local.Alimentos = (Local.Alimentos || []).filter(A => A.IdSitio !== IdSitio);
    GuardarDatosRespaldoLocal(Local);
    return { Mensaje: 'Sitio eliminado' };
  },

  // ============================================================================
  // GESTION DE BOVINOS (POR SITIO O CONSOLIDADO GENERAL)
  // ============================================================================

  async ListarBovinos(Filtros = {}) {
    const IdSitio = Filtros.IdSitio !== undefined ? Filtros.IdSitio : this.ObtenerSitioActivo();

    try {
      const Parametros = new URLSearchParams();
      if (IdSitio && IdSitio !== 'TODOS') Parametros.set('IdSitio', IdSitio);
      if (Filtros.Sexo) Parametros.set('Sexo', Filtros.Sexo);
      if (Filtros.Condicion) Parametros.set('Condicion', Filtros.Condicion);
      if (Filtros.Busqueda) Parametros.set('Busqueda', Filtros.Busqueda);

      const CadenaConsulta = Parametros.toString();
      const Url = CadenaConsulta ? `/api/v1/bovinos?${CadenaConsulta}` : '/api/v1/bovinos';
      const Respuesta = await fetch(Url);
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia en listado de bovinos:', ErrorRed);
    }

    const Local = ObtenerDatosRespaldoLocal();
    let Filtrados = (!IdSitio || IdSitio === 'TODOS')
      ? (Local.Bovinos || [])
      : (Local.Bovinos || []).filter(B => B.IdSitio === IdSitio);

    if (Filtros.Sexo) {
      Filtrados = Filtrados.filter(B => B.DatosBiologicos?.Sexo === Filtros.Sexo);
    }
    if (Filtros.Condicion) {
      Filtrados = Filtrados.filter(B => B.EstadoSalud?.CondicionActual === Filtros.Condicion);
    }
    if (Filtros.Busqueda) {
      const Termino = Filtros.Busqueda.toLowerCase();
      Filtrados = Filtrados.filter(
        B =>
          B.IdArete.toLowerCase().includes(Termino) ||
          (B.NombreApodo && B.NombreApodo.toLowerCase().includes(Termino))
      );
    }

    return Filtrados;
  },

  async ObtenerBovinoPorId(IdArete) {
    try {
      const Respuesta = await fetch(`/api/v1/bovinos/${encodeURIComponent(IdArete)}`);
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia en detalle de bovino:', ErrorRed);
    }

    const Local = ObtenerDatosRespaldoLocal();
    return (Local.Bovinos || []).find(B => B.IdArete === IdArete) || null;
  },

  async CrearBovino(Bovino) {
    const IdSitioActivo = this.ObtenerSitioActivo();
    const BovinoConSitio = {
      ...Bovino,
      IdSitio: Bovino.IdSitio || IdSitioActivo,
    };

    try {
      const Respuesta = await fetch('/api/v1/bovinos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(BovinoConSitio),
      });
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia en creacion de bovino:', ErrorRed);
    }

    const Local = ObtenerDatosRespaldoLocal();
    const IndiceExistente = (Local.Bovinos || []).findIndex(B => B.IdArete === BovinoConSitio.IdArete);
    if (IndiceExistente !== -1) {
      Local.Bovinos[IndiceExistente] = { ...Local.Bovinos[IndiceExistente], ...BovinoConSitio };
    } else {
      Local.Bovinos.push(BovinoConSitio);
    }
    GuardarDatosRespaldoLocal(Local);
    return { Mensaje: 'Bovino guardado en almacenamiento local' };
  },

  async EliminarBovino(IdArete) {
    try {
      const Respuesta = await fetch(`/api/v1/bovinos/${encodeURIComponent(IdArete)}`, {
        method: 'DELETE',
      });
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia en eliminacion de bovino:', ErrorRed);
    }

    const Local = ObtenerDatosRespaldoLocal();
    Local.Bovinos = (Local.Bovinos || []).filter(B => B.IdArete !== IdArete);
    GuardarDatosRespaldoLocal(Local);
    return { Mensaje: 'Bovino eliminado de almacenamiento local' };
  },

  // ============================================================================
  // GESTION DE ALIMENTACION (POR SITIO O CONSOLIDADO)
  // ============================================================================

  async ListarInsumosAlimentacion(IdSitioFiltro) {
    const IdSitio = IdSitioFiltro !== undefined ? IdSitioFiltro : this.ObtenerSitioActivo();

    try {
      const Url = (IdSitio && IdSitio !== 'TODOS')
        ? `/api/v1/alimentacion?IdSitio=${encodeURIComponent(IdSitio)}`
        : '/api/v1/alimentacion';
      const Respuesta = await fetch(Url);
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia en insumos de alimentacion:', ErrorRed);
    }

    const Local = ObtenerDatosRespaldoLocal();
    if (!IdSitio || IdSitio === 'TODOS') {
      return Local.Alimentos || [];
    }
    return (Local.Alimentos || []).filter(A => A.IdSitio === IdSitio);
  },

  async RegistrarInsumoAlimentacion(Insumo) {
    const IdSitio = this.ObtenerSitioActivo();
    const InsumoConSitio = { ...Insumo, IdSitio: Insumo.IdSitio || IdSitio };

    try {
      const Respuesta = await fetch('/api/v1/alimentacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(InsumoConSitio),
      });
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia en registro de insumo:', ErrorRed);
    }

    const Local = ObtenerDatosRespaldoLocal();
    const Indice = (Local.Alimentos || []).findIndex(A => A.IdAlimento === InsumoConSitio.IdAlimento);
    if (Indice !== -1) {
      Local.Alimentos[Indice] = { ...Local.Alimentos[Indice], ...InsumoConSitio };
    } else {
      Local.Alimentos.push(InsumoConSitio);
    }
    GuardarDatosRespaldoLocal(Local);
    return { Mensaje: 'Insumo guardado localmente' };
  },

  async RegistrarConsumoDiario(IdAlimento, CantidadKilogramosConsumida, Observaciones = '') {
    const IdSitio = this.ObtenerSitioActivo();

    try {
      const Respuesta = await fetch('/api/v1/alimentacion/consumo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ IdAlimento, CantidadKilogramosConsumida, Observaciones, IdSitio }),
      });
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia en consumo diario:', ErrorRed);
    }

    const Local = ObtenerDatosRespaldoLocal();
    const Insumo = (Local.Alimentos || []).find(A => A.IdAlimento === IdAlimento);
    if (Insumo) {
      Insumo.StockDisponibleKilogramos = Math.max(0, Insumo.StockDisponibleKilogramos - Number(CantidadKilogramosConsumida));
      GuardarDatosRespaldoLocal(Local);
    }
    return { Mensaje: 'Consumo registrado localmente' };
  },

  // ============================================================================
  // OPERACIONES DE TRASLADO Y TRANSACCIONES
  // ============================================================================

  async RegistrarTraslado(Traslado) {
    const IdSitio = this.ObtenerSitioActivo();
    const TrasladoConSitio = { ...Traslado, IdSitio: Traslado.IdSitio || IdSitio };

    try {
      const Respuesta = await fetch('/api/v1/traslados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(TrasladoConSitio),
      });
      if (Respuesta.ok) return await Respuesta.json();
    } catch (ErrorRed) {
      console.warn('Contingencia en traslado:', ErrorRed);
    }

    const Local = ObtenerDatosRespaldoLocal();
    if (!Local.OperacionesTraslado) Local.OperacionesTraslado = [];
    Local.OperacionesTraslado.push(TrasladoConSitio);
    GuardarDatosRespaldoLocal(Local);
    return { Mensaje: 'Traslado registrado localmente' };
  },

  async RegistrarTransaccionComercial(Transaccion) {
    const IdSitio = this.ObtenerSitioActivo();
    const TxConSitio = { ...Transaccion, IdSitio: Transaccion.IdSitio || IdSitio };

    try {
      const Respuesta = await fetch('/api/v1/transacciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(TxConSitio),
      });
      if (Respuesta.ok) return await Respuesta.json();
    } catch (ErrorRed) {
      console.warn('Contingencia en transaccion:', ErrorRed);
    }

    const Local = ObtenerDatosRespaldoLocal();
    if (!Local.TransaccionesComerciales) Local.TransaccionesComerciales = [];
    Local.TransaccionesComerciales.push(TxConSitio);
    GuardarDatosRespaldoLocal(Local);
    return { Mensaje: 'Transaccion registrada localmente' };
  },

  // ============================================================================
  // ESTADISTICAS Y METRICAS POR SITIO O CONSOLIDADAS
  // ============================================================================

  async ObtenerEstadisticas(IdSitioFiltro) {
    const IdSitio = IdSitioFiltro !== undefined ? IdSitioFiltro : this.ObtenerSitioActivo();

    try {
      const Url = (IdSitio && IdSitio !== 'TODOS')
        ? `/api/v1/estadisticas?IdSitio=${encodeURIComponent(IdSitio)}`
        : '/api/v1/estadisticas';
      const Respuesta = await fetch(Url);
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia en estadisticas:', ErrorRed);
    }

    const Local = ObtenerDatosRespaldoLocal();
    const BovinosSitio = (Local.Bovinos || []).filter(B => B.IdSitio === IdSitio);
    const AlimentosSitio = (Local.Alimentos || []).filter(A => A.IdSitio === IdSitio);

    const CostoTotalAlimentacionDiario = AlimentosSitio.reduce(
      (Acumulado, A) => Acumulado + (A.RacionDiariaKilogramos * A.CostoPorKilogramo),
      0
    );

    return {
      IdSitio,
      TotalBovinos: BovinosSitio.length,
      TotalVivos: BovinosSitio.filter(B => B.EstadoSalud?.CondicionActual === 'Vivo').length,
      TotalEnfermos: BovinosSitio.filter(B => B.EstadoSalud?.CondicionMedica === 'Enfermo').length,
      TotalGestantes: BovinosSitio.filter(B => B.EstadoSalud?.EstadoReproductivo?.EstadoReproductivo === 'Embarazo').length,
      DistribucionSexo: {
        Macho: BovinosSitio.filter(B => B.DatosBiologicos?.Sexo === 'Macho').length,
        Hembra: BovinosSitio.filter(B => B.DatosBiologicos?.Sexo === 'Hembra').length,
      },
      CostoTotalAlimentacionDiario: Number(CostoTotalAlimentacionDiario.toFixed(2)),
    };
  },

  // ============================================================================
  // RESPALDO Y EXPORTACION JSON
  // ============================================================================

  async ExportarRespaldoJson() {
    try {
      const Respuesta = await fetch('/api/v1/respaldo/exportar');
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorRed) {
      console.warn('Contingencia al exportar respaldo:', ErrorRed);
    }
    return ObtenerDatosRespaldoLocal();
  },

  // ============================================================================
  // CONECTOR Y CONFIGURACION DE SUPABASE DATABASE
  // ============================================================================

  ObtenerConfiguracionSupabase() {
    try {
      const Guardado = localStorage.getItem(ClaveAlmacenamientoSupabase);
      return Guardado ? JSON.parse(Guardado) : { UrlSupabase: '', ClaveSupabase: '' };
    } catch {
      return { UrlSupabase: '', ClaveSupabase: '' };
    }
  },

  GuardarConfiguracionSupabase(Config) {
    try {
      localStorage.setItem(ClaveAlmacenamientoSupabase, JSON.stringify(Config));
    } catch (ErrorConfig) {
      console.warn('Error al guardar config de Supabase:', ErrorConfig);
    }
  },

  async ProbarConexionSupabase(UrlSupabase, ClaveSupabase) {
    try {
      const Respuesta = await fetch('/api/v1/supabase/probar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ UrlSupabase, ClaveSupabase }),
      });
      return await Respuesta.json();
    } catch (ErrorPrueba) {
      return { Conectado: false, Mensaje: ErrorPrueba.message || 'Error de conexion' };
    }
  },

  async SincronizarConSupabase(UrlSupabase, ClaveSupabase) {
    try {
      const Respuesta = await fetch('/api/v1/supabase/sincronizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ UrlSupabase, ClaveSupabase }),
      });
      return await Respuesta.json();
    } catch (ErrorSync) {
      return { Mensaje: `Fallo al sincronizar: ${ErrorSync.message}` };
    }
  },

  // ----------------- CATALOGO DE RAZAS -----------------
  async ListarRazas() {
    try {
      const Respuesta = await fetch('/api/v1/razas');
      if (Respuesta.ok) {
        const Datos = await Respuesta.json();
        if (Array.isArray(Datos) && Datos.length > 0) {
          localStorage.setItem('AgroBovinoRazasCatalogo', JSON.stringify(Datos));
          return Datos;
        }
      }
    } catch (ErrorApi) {
      console.warn('Usando respaldo local para catalogo de razas:', ErrorApi);
    }

    try {
      const Local = localStorage.getItem('AgroBovinoRazasCatalogo');
      if (Local) {
        return JSON.parse(Local);
      }
    } catch (ErrorLocal) {
      console.warn('Error al leer razas locales:', ErrorLocal);
    }

    return [];
  },

  async GuardarRaza(NuevaRaza) {
    try {
      const Respuesta = await fetch('/api/v1/razas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(NuevaRaza),
      });
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorApi) {
      console.warn('Guardando raza en cache local:', ErrorApi);
    }

    // Respaldo en localStorage
    try {
      const Local = JSON.parse(localStorage.getItem('AgroBovinoRazasCatalogo') || '[]');
      const Indice = Local.findIndex(R => R.NombreRaza.toLowerCase() === NuevaRaza.NombreRaza.toLowerCase());
      const Registro = {
        NombreRaza: NuevaRaza.NombreRaza.trim(),
        Descripcion: NuevaRaza.Descripcion || 'Raza personalizada',
        Categoria: NuevaRaza.Categoria || 'General',
        EsPersonalizada: 1,
        FechaCreacion: new Date().toISOString().split('T')[0],
      };
      if (Indice >= 0) {
        Local[Indice] = Registro;
      } else {
        Local.push(Registro);
      }
      localStorage.setItem('AgroBovinoRazasCatalogo', JSON.stringify(Local));
      return { Mensaje: 'Raza guardada localmente', NombreRaza: Registro.NombreRaza };
    } catch (ErrorLocal) {
      return { Mensaje: 'Error al persistir raza localmente' };
    }
  },

  async EliminarRaza(NombreRaza) {
    try {
      const Respuesta = await fetch(`/api/v1/razas/${encodeURIComponent(NombreRaza)}`, {
        method: 'DELETE',
      });
      if (Respuesta.ok) {
        return await Respuesta.json();
      }
    } catch (ErrorApi) {
      console.warn('Error al eliminar raza en API:', ErrorApi);
    }

    try {
      const Local = JSON.parse(localStorage.getItem('AgroBovinoRazasCatalogo') || '[]');
      const Filtradas = Local.filter(R => R.NombreRaza !== NombreRaza);
      localStorage.setItem('AgroBovinoRazasCatalogo', JSON.stringify(Filtradas));
      return { Mensaje: 'Raza eliminada' };
    } catch (ErrorLocal) {
      return { Mensaje: 'Error al eliminar raza localmente' };
    }
  },
};

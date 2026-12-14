/**
 * ============================================================================
 *  AMALAYA BOARD — Backend (Google Apps Script)
 * ============================================================================
 *  Este archivo es el "cerebro" del board de Amalaya. Es una pequeña API que:
 *    - Lee y escribe en el Google Sheet maestro "AMALAYA - Control" (PRIVADO).
 *    - Hace de portero: TODA acción (menos ping) exige un código de acceso
 *      personal que vive en la pestaña Usuarios, y entrega SOLO lo que el rol
 *      de esa persona autoriza. El filtrado pasa aquí, en el servidor.
 *
 *  La premisa del proyecto (no negociable):
 *    - El repo público lleva la careta; los números viven aquí, protegidos por
 *      Google. Por eso NI el ID del Sheet NI el de la carpeta de Drive están en
 *      este archivo: viven en Propiedades del Script (los guarda setup()).
 *    - Fail-closed: sin código válido, la respuesta es {ok:false} y cero datos.
 *
 *  Cómo instalarlo (una vez, guiado):
 *    1. En el Sheet "AMALAYA - Control": Extensiones → Apps Script.
 *    2. Pegar este archivo completo en Code.gs y guardar.
 *    3. Ejecutar la función setup() desde el editor (pide autorización una vez).
 *    4. Implementar → Nueva implementación → Aplicación web →
 *       Ejecutar como: yo · Acceso: Cualquier usuario → Implementar.
 *    5. Copiar la URL /exec y pegarla en src/config.js del repo.
 *    6. (Respaldo diario) Ejecutar una vez instalarRespaldoDiario().
 * ============================================================================
 */

// Zona horaria del negocio: fechas como texto yyyy-MM-dd, sin sorpresas de hora.
const TZ = 'America/Hermosillo';

// URL pública del board (para armar las ligas de acceso y los correos).
// No es un secreto: es la careta.
const PORTAL_URL = 'https://yodesarrollo.github.io/amalaya-board/';

// ID del Sheet SOLO para el primer arranque de setup() en un proyecto
// independiente (no vinculado). Se llena AL PEGAR este archivo en el editor
// de Apps Script — en el repo público SIEMPRE queda vacío: el ID real vive
// en las Propiedades del Script después de correr setup().
const SHEET_ID_ARRANQUE = '';

// ---------------------------------------------------------------------------
//  PESTAÑAS DEL SHEET — la única declaración de estructura.
//  Si un día se agrega una columna, se agrega AQUÍ (al final de su lista) y
//  obtenerHoja() extiende los encabezados en caliente.
// ---------------------------------------------------------------------------
const TABS = {
  Config: {
    keyField: 'clave',
    headers: ['clave', 'valor', 'notas'],
    prefix: '',
  },
  Usuarios: {
    keyField: 'id',
    // liga_token (al FINAL, extensión en caliente): el token de la liga de
    // acceso — la autenticación estilo YOD OS. Entrar con la liga o con el
    // código es equivalente; ambos se validan igual y se revocan por separado.
    // ultimo_acceso (al FINAL): lo escribe el servidor en login/google.
    headers: ['id', 'nombre', 'correo', 'rol', 'codigo_acceso', 'activo', 'liga_token', 'ultimo_acceso'],
    prefix: 'U-',
  },
  Espacios: {
    keyField: 'id',
    headers: ['id', 'nombre', 'tipo', 'estado_desarrollo', 'descripcion', 'm2', 'pos_x', 'pos_y', 'ancho', 'alto', 'notas', 'cuadra_id', 'edificio_id'],
    prefix: 'E-',
  },
  Factores: {
    keyField: 'id',
    headers: ['id', 'espacio_id', 'etiqueta', 'tipo_control', 'valor', 'min', 'max', 'paso', 'unidad', 'ligado_a', 'orden'],
    prefix: 'F-',
  },
  Finanzas_Lineas: {
    keyField: 'id',
    headers: ['id', 'espacio_id', 'escenario_id', 'concepto', 'tipo', 'monto_anual', 'supuesto'],
    prefix: 'L-',
  },
  Escenarios: {
    keyField: 'id',
    headers: ['id', 'espacio_id', 'nombre', 'activo', 'notas'],
    prefix: 'ESC-',
  },
  Rutas: {
    keyField: 'id',
    headers: ['id', 'nombre', 'color', 'homenaje_a', 'artista_mural', 'puntos', 'orden'],
    prefix: 'R-',
  },
  Paradas: {
    keyField: 'id',
    // pos_x/pos_y (al FINAL, extensión en caliente): dónde vive la parada
    // sobre el mapa, en porcentajes — el recorrido viaja hacia ese punto.
    headers: ['id', 'ruta_id', 'nombre', 'foto_actual_id', 'foto_vision_id', 'elementos', 'notas', 'orden', 'pos_x', 'pos_y'],
    prefix: 'P-',
  },
  // Las Tareas son las ACCIONES del mini MOAC. objetivo_id y peticion_id
  // (al FINAL, extensión en caliente): el objetivo que cierran y, si aplica,
  // la petición a la ciudad (id de parada + '#' + índice del elemento).
  Tareas: {
    keyField: 'id',
    headers: ['id', 'espacio_id', 'texto', 'responsable', 'fecha', 'hecho', 'objetivo_id', 'peticion_id'],
    prefix: 'T-',
  },
  // Mini MOAC de Amalaya: metas → objetivos → acciones (Tareas).
  Metas: {
    keyField: 'id',
    headers: ['id', 'texto', 'responsable', 'fecha', 'estado'],
    prefix: 'M-',
  },
  Objetivos: {
    keyField: 'id',
    headers: ['id', 'meta', 'texto', 'responsable', 'fecha', 'estado'],
    prefix: 'O-',
  },
  Conocimientos: {
    keyField: 'id',
    headers: ['id', 'espacio_id', 'texto', 'estado', 'fuente'],
    prefix: 'C-',
  },
  Archivos: {
    keyField: 'id',
    // Se guarda el fileId de Drive (no la URL): las URLs de Drive cambian de
    // forma; el fileId es estable y el front arma la vista con él.
    headers: ['id', 'espacio_id', 'tipo', 'nombre', 'file_id', 'privado', 'fecha'],
    prefix: 'A-',
  },
  // Historial: lo escribe SOLO el servidor en cada guardar/crear/borrar.
  // Nadie lo edita (queda fuera de ESCRITURA_POR_ROL).
  // Versiones congeladas del Reporte (solo admin/máster congelan). La fila
  // apunta al JSON guardado en Drive → AMALAYA/Reportes.
  Versiones: {
    keyField: 'id',
    headers: ['id', 'fecha', 'usuario', 'nombre', 'file_id', 'notas'],
    prefix: 'V-',
  },
  // La Chinche: cada chinche clavada en el board llega aquí sola; el puente
  // (.github/workflows/chinches.yml) la vuelve issue 📌 en GitHub y la marca.
  Chinches: {
    keyField: 'id',
    headers: ['id', 'fecha', 'quien', 'pantalla', 'vista', 'url', 'texto', 'detalle', 'estado', 'issue'],
    prefix: '',
  },
  Historial: {
    keyField: 'fecha',
    headers: ['fecha', 'usuario', 'tab', 'llave', 'campo', 'antes', 'despues'],
    prefix: '',
  },
  // Portal_Revisiones: borradores, revisiones, aprobaciones, publicaciones y
  // restauraciones de la careta pública (portal-contenido-v1). Fuera de
  // PESTANAS_POR_ROL y ESCRITURA_POR_ROL; solo se opera vía acciones portal*.
  Portal_Revisiones: {
    keyField: 'id',
    headers: [
      'id',
      'version_seq',
      'estado',
      'contenido_json',
      'contenido_sha256',
      'autor_id',
      'autor_nombre',
      'creado_en',
      'revisor_id',
      'revisor_nombre',
      'revisado_en',
      'motivo_revision',
      'publicado_en',
      'restaurada_de_id',
    ],
    prefix: 'PR-',
  },
  // Predios: padrón privado de negociación de tierra y suelo.
  // Fuera de PESTANAS_POR_ROL y ESCRITURA_POR_ROL (patrón Portal_Revisiones);
  // solo se opera vía acciones dedicadas listarPredios/guardarPredio/eliminarPredio
  // para roles admin y master.
  Predios: {
    keyField: 'id',
    headers: [
      'id',
      'cuadra_id',
      'edificio_id',
      'alias',
      'frente_calle',
      'm2_terreno',
      'contacto_ref',
      'estatus_negociacion',
      'precio_pedido',
      'valor_banqueta_m2',
      'valor_residual_max',
      'esquema_propuesto',
      'notas',
      'actualizado_por',
      'actualizado_en',
    ],
    prefix: 'PD-',
  },
  // Observatorio: publicaciones territoriales compartidas en el tablero.
  // Fuera de PESTANAS_POR_ROL y ESCRITURA_POR_ROL; solo se opera vía acciones
  // dedicadas listarObservatorio y guardarObservatorio.
  Observatorio: {
    keyField: 'id',
    headers: ['id', 'url_canonica', 'payload_json', 'actualizado_por', 'actualizado_en'],
    prefix: 'OB-',
  },
};

// Qué pestañas recibe cada rol. El filtrado es AQUÍ, no en la pantalla.
//  - admin: todo (Usuarios con códigos ENMASCARADOS; nunca en claro).
//  - editor: trabaja espacios/rutas/finanzas/tareas; no ve Usuarios ni Config.
//  - master: lo mismo que editor, y además congela versiones del Reporte.
//  - visor: solo lectura de lo mismo que editor.
//  - inversionista: solo los insumos del Reporte (sin factores ni tareas).
const PESTANAS_POR_ROL = {
  admin: ['Config', 'Usuarios', 'Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos', 'Historial', 'Versiones'],
  editor: ['Config', 'Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos', 'Historial'],
  master: ['Config', 'Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos', 'Historial', 'Versiones'],
  visor: ['Config', 'Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos', 'Historial'],
  // Factores va incluido porque las líneas financieras del Reporte se
  // calculan con ellos (son insumos del modelo, que el Reporte mismo enseña).
  inversionista: ['Config', 'Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas'],
};

// Qué pestañas puede ESCRIBIR cada rol.
const ESCRITURA_POR_ROL = {
  // Historial, Versiones, Chinches, Portal_Revisiones, Predios y Observatorio solo los escribe el servidor.
  admin: Object.keys(TABS).filter(function (t) {
    return t !== 'Historial' && t !== 'Versiones' && t !== 'Chinches' && t !== 'Portal_Revisiones' && t !== 'Predios' && t !== 'Observatorio';
  }),
  editor: ['Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos'],
  master: ['Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos'],
  visor: [],
  inversionista: [],
};

// ---------------------------------------------------------------------------
//  setup() — se corre UNA vez a mano desde el editor.
//  Crea las pestañas con sus encabezados, congela la fila 1, blinda columnas,
//  guarda el ID del Sheet en Propiedades, siembra Config con los supuestos
//  (marcados como supuesto — editable) y crea la carpeta AMALAYA en Drive.
// ---------------------------------------------------------------------------
function setup() {
  const props = PropertiesService.getScriptProperties();
  let ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    const id = props.getProperty('SHEET_ID') || SHEET_ID_ARRANQUE;
    if (id) {
      try {
        ss = SpreadsheetApp.openById(id);
        ss.getName(); // openById es perezoso: forzar el acceso real AQUÍ
      } catch (e) {
        ss = null; // el ID no existe o no es accesible: se crea una hoja nueva
      }
    }
    if (!ss) {
      ss = SpreadsheetApp.create('AMALAYA - Control');
    }
  }
  props.setProperty('SHEET_ID', ss.getId());
  if (ss.getName().indexOf('AMALAYA') === -1) ss.rename('AMALAYA - Control');
  const mensajes = ['Sheet: ' + ss.getName(), 'URL del Sheet: ' + ss.getUrl()];

  Object.keys(TABS).forEach(function (nombre) {
    const conf = TABS[nombre];
    let hoja = ss.getSheetByName(nombre);
    if (!hoja) {
      hoja = ss.insertSheet(nombre);
      mensajes.push('Creada la pestaña "' + nombre + '".');
    } else {
      mensajes.push('Ya existía la pestaña "' + nombre + '".');
    }
    hoja.getRange(1, 1, 1, conf.headers.length).setValues([conf.headers]);
    hoja.setFrozenRows(1);
    blindarColumnas(hoja, conf.headers);
  });

  // Borrar la hoja por defecto si quedó vacía.
  ['Hoja 1', 'Sheet1', 'Hoja1'].forEach(function (nombre) {
    const h = ss.getSheetByName(nombre);
    if (h && !TABS[nombre] && h.getLastRow() === 0 && ss.getSheets().length > 1) {
      ss.deleteSheet(h);
    }
  });

  // Sembrar Config SOLO si está vacía (no pisa lo capturado).
  const hojaConfig = ss.getSheetByName('Config');
  if (hojaConfig.getLastRow() < 2) {
    const supuestos = [
      ['nombre_proyecto', 'Amalaya', ''],
      ['resumen_proyecto', '', 'texto de presentación que abre el Reporte — se captura aquí, nunca en el código'],
      ['mapa_file_id', '', 'fileId en Drive de la imagen del polígono'],
      ['valor_m2_venue', '0', 'supuesto — editable'],
      ['valor_m2_museo', '0', 'supuesto — editable'],
      ['valor_m2_escuela', '0', 'supuesto — editable'],
      ['valor_m2_estacionamiento', '0', 'supuesto — editable'],
      ['valor_m2_departamento', '0', 'supuesto — editable'],
      ['valor_m2_restaurante', '0', 'supuesto — editable'],
      ['valor_m2_estudio', '0', 'supuesto — editable'],
      ['valor_m2_otro', '0', 'supuesto — editable'],
      ['costo_m2_venue', '0', 'supuesto — editable'],
      ['costo_m2_museo', '0', 'supuesto — editable'],
      ['costo_m2_escuela', '0', 'supuesto — editable'],
      ['costo_m2_estacionamiento', '0', 'supuesto — editable'],
      ['costo_m2_departamento', '0', 'supuesto — editable'],
      ['costo_m2_restaurante', '0', 'supuesto — editable'],
      ['costo_m2_estudio', '0', 'supuesto — editable'],
      ['costo_m2_otro', '0', 'supuesto — editable'],
      ['split_distrito', '30', 'supuesto — editable: % de regalías que retiene el distrito'],
      ['split_artista', '50', 'supuesto — editable: % de regalías del artista'],
      ['split_compositor', '20', 'supuesto — editable: % de regalías del compositor'],
      ['gastos_generales', '0', 'supuesto — editable'],
      ['acciones_emitidas', '0', 'supuesto — editable'],
      ['multiplo_operativo', '6', 'supuesto — editable: años de utilidad que vale la operación'],
      ['multiplo_regalias', '4', 'supuesto — editable: años de regalías que valen en el modelo'],
    ];
    hojaConfig.getRange(2, 1, supuestos.length, 3).setValues(supuestos);
    mensajes.push('Config sembrada con supuestos (todos editables).');
  }

  // Carpeta raíz de archivos en Drive (privada; las subcarpetas por espacio
  // las crea crearCarpetaEspacio cuando hagan falta).
  if (!props.getProperty('CARPETA_ID')) {
    const carpeta = DriveApp.createFolder('AMALAYA');
    props.setProperty('CARPETA_ID', carpeta.getId());
    const respaldos = carpeta.createFolder('Respaldos');
    props.setProperty('RESPALDOS_ID', respaldos.getId());
    mensajes.push('Carpeta de Drive creada: AMALAYA (con subcarpeta Respaldos).');
  }

  // Primer admin: si Usuarios está vacía, se crea aquí con un código generado.
  // El código se muestra UNA sola vez, en el resultado de esta corrida; después
  // siempre viaja enmascarado. Sin nombres hardcodeados: el correo es el de la
  // cuenta dueña, y el nombre se corrige a gusto en la pestaña Usuarios.
  const hojaUsuarios = ss.getSheetByName('Usuarios');
  if (hojaUsuarios.getLastRow() < 2) {
    const codigo = generarCodigo();
    hojaUsuarios.appendRow(['U-001', 'Administración Amalaya', Session.getEffectiveUser().getEmail(), 'admin', codigo, 'si']);
    mensajes.push('');
    mensajes.push('>>> TU CÓDIGO DE ACCESO DE ADMIN (guárdalo; solo se muestra esta vez): ' + codigo + ' <<<');
  }

  mensajes.push('Listo. Ahora: Implementar → Aplicación web (Ejecutar como: yo · Acceso: Cualquier usuario).');
  // Al registro de ejecución (el editor no muestra valores devueltos).
  const salida = mensajes.join('\n');
  console.log(salida);
  return salida;
}

// Código de acceso: 10 caracteres sin ambiguos (sin 0/O, 1/l/I), derivados de
// bytes de UUID (Math.random no es apropiado para credenciales).
function generarCodigo() {
  const alfabeto = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    Utilities.getUuid() + Utilities.getUuid()
  );
  let codigo = '';
  for (let i = 0; i < 10; i++) {
    codigo += alfabeto.charAt(((bytes[i] % 256) + 256) % alfabeto.length);
  }
  return codigo;
}

// Instala el respaldo nocturno (correr una vez a mano).
function instalarRespaldoDiario() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'respaldoDiario') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('respaldoDiario').timeBased().everyDays(1).atHour(3).create();
  return 'Respaldo diario instalado (cada noche ~3 am, hora del servidor).';
}

// Columnas que se guardan como TEXTO plano para que Sheets no las convierta
// (fechas que pierden formato, números que pierden ceros, fórmulas '=').
function blindarColumnas(hoja, headers) {
  const texto = [
    'fecha', 'codigo_acceso', 'monto_anual', 'puntos', 'elementos', 'valor',
    'pos_x', 'pos_y', 'ancho', 'alto', 'm2',
    'version_seq', 'contenido_json', 'contenido_sha256', 'autor_nombre',
    'creado_en', 'revisor_nombre', 'revisado_en', 'motivo_revision', 'publicado_en',
    'cuadra_id', 'edificio_id', 'alias', 'frente_calle', 'm2_terreno', 'contacto_ref',
    'estatus_negociacion', 'precio_pedido', 'valor_banqueta_m2', 'valor_residual_max',
    'esquema_propuesto', 'notas', 'actualizado_por', 'actualizado_en',
    'url_canonica', 'payload_json',
  ];
  const maxFilas = Math.max(hoja.getMaxRows() - 1, 1);
  headers.forEach(function (col, i) {
    if (texto.indexOf(col) !== -1) {
      hoja.getRange(2, i + 1, maxFilas, 1).setNumberFormat('@');
    }
  });
}

// ---------------------------------------------------------------------------
//  Puerta de entrada
// ---------------------------------------------------------------------------
function doGet(e) {
  // Sin parámetros: solo confirma que el servicio vive. Ni un dato más.
  // ?accion=chinches&k=<CHINCHES_TOKEN>: el puente de GitHub pide las chinches nuevas.
  const p = (e && e.parameter) || {};
  if (p.accion === 'chinches') return accChinchesPendientes(p.k, p.incluirTomadas);
  return jsonOut({ ok: true, servicio: 'amalaya-board', ts: Date.now() });
}

function doPost(e) {
  try {
    let body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
    const action = String(body.action || '');

    // Acciones sin credencial (las únicas dos):
    // - ping: solo confirma vida.
    // - peticiones: el tracker PÚBLICO de peticiones al municipio (decisión de
    //   Alejandro, 2026-08-13). Entrega EXCLUSIVAMENTE rutas (nombre y color) y
    //   paradas (nombre y elementos deseados con su estado). Ni finanzas, ni
    //   espacios, ni fotos, ni usuarios. Con freno anti-abuso.
    // ping también entrega el client_id de Google (público por diseño; vive
    // en Config, clave google_client_id) para pintar el botón de la portada.
    if (action === 'ping') {
      return jsonOut({ ok: true, servicio: 'amalaya-board', ts: Date.now(), google_client_id: googleClientId() });
    }
    // - google: entrar con Google. Valida el id_token con Google y busca el
    //   correo en Usuarios (activo = si). Nunca crea usuarios.
    if (action === 'google') {
      return accGoogle(body);
    }
    // - ligaPorCorreo: manda la liga de acceso al correo REGISTRADO (estilo
    //   YOD OS). La respuesta es siempre genérica — no confirma ni niega si
    //   un correo existe — y va con doble freno anti-abuso.
    if (action === 'ligaPorCorreo') {
      return accLigaPorCorreo(body);
    }
    // - chincheTomada: el puente avisa qué issue abrió (con el token del puente).
    if(action==='chincheSecuenciaPuente'){if(!tokenPuenteValido(body.k))return jsonOut({ok:false,error:'No autorizado.'});return accSecuenciaLeer(null,body);}
    if (action === 'chincheTomada') {
      return accChincheTomada(body);
    }
    if (action === 'chincheEstado') {
      return accChincheEstado(body);
    }
    if (action === 'peticiones') {
      if (!dentroDeLimite('pet_publicas', 60, 300)) {
        return jsonOut({ ok: false, error: 'Muchas consultas; espera un momento.' });
      }
      const rutas = leerHoja('Rutas').map(function (r) {
        return { id: r.id, nombre: r.nombre, color: r.color };
      });
      // Fase 6: para la ventana de detalle viajan también el id de la parada y
      // sus dos fotos (hoy / visión). Son fotos que el board ya comparte con
      // enlace (privado = no); nada más de la parada sale por aquí.
      const paradas = leerHoja('Paradas').map(function (p) {
        return { id: p.id, ruta_id: p.ruta_id, nombre: p.nombre, elementos: p.elementos, foto_actual_id: p.foto_actual_id, foto_vision_id: p.foto_vision_id };
      });
      return jsonOut({ ok: true, rutas: rutas, paradas: paradas });
    }
    if (action === 'portalContenidoPublico') {
      return accPortalContenidoPublico();
    }

    // Todo lo demás exige código válido y activo. Fail-closed.
    const usuario = autenticar(body.codigo);
    if (!usuario) {
      return jsonOut({ ok: false, error: 'El código no es válido. Revísalo o pide uno nuevo.' });
    }

    switch (action) {
      case 'login':
        marcarAcceso(usuario.id);
        return jsonOut({ ok: true, id: usuario.id, rol: usuario.rol, nombre: usuario.nombre });
      case 'getAll':
        return accGetAll(usuario, body);
      case 'guardar':
        return accGuardar(usuario, body);
      case 'crear':
        return accCrear(usuario, body);
      case 'borrar':
        return accBorrar(usuario, body);
      case 'subirArchivo':
        return accSubirArchivo(usuario, body);
      case 'verArchivo':
        return accVerArchivo(usuario, body);
      case 'nuevoCodigo':
        return accNuevoCodigo(usuario, body);
      case 'generarLiga':
        return accGenerarLiga(usuario, body);
      case 'revocarLiga':
        return accRevocarLiga(usuario, body);
      case 'respaldoAhora':
        return accRespaldoAhora(usuario);
      case 'instalarRespaldo':
        return accInstalarRespaldo(usuario);
      case 'chincheSecuencia': return accSecuenciaLeer(usuario,body);
      case 'chinche':
        return accChinche(usuario, body);
      case 'congelarReporte':
        return accCongelarReporte(usuario, body);
      case 'verVersion':
        return accVerVersion(usuario, body);
      case 'portalListarRevisiones':
        return accPortalListarRevisiones(usuario, body);
      case 'portalGuardarBorrador':
        return accPortalGuardarBorrador(usuario, body);
      case 'portalEnviarRevision':
        return accPortalEnviarRevision(usuario, body);
      case 'portalAprobar':
        return accPortalAprobar(usuario, body);
      case 'portalRechazar':
        return accPortalRechazar(usuario, body);
      case 'portalPublicar':
        return accPortalPublicar(usuario, body);
      case 'portalRestaurar':
        return accPortalRestaurar(usuario, body);
      case 'listarPredios':
        return accListarPredios(usuario, body);
      case 'guardarPredio':
        return accGuardarPredio(usuario, body);
      case 'eliminarPredio':
        return accEliminarPredio(usuario, body);
      case 'listarObservatorio':
        return accListarObservatorio(usuario);
      case 'guardarObservatorio':
        return accGuardarObservatorio(usuario, body);
      default:
        return jsonOut({ ok: false, error: 'Acción no reconocida.' });
    }
  } catch (err) {
    // El detalle queda en el registro del servidor; al cliente, mensaje genérico.
    console.error('doPost: ' + String(err && err.stack ? err.stack : err));
    return jsonOut({ ok: false, error: 'Ocurrió un error procesando la solicitud.' });
  }
}

// ---------------------------------------------------------------------------
//  Autenticación — contra la pestaña Usuarios, en cada llamada.
//  - Comparación de tiempo constante (no filtra por velocidad).
//  - Freno de intentos: global (20/5min) Y por prefijo de código (8/5min),
//    para que un atacante no pueda bloquear el acceso de todo el equipo.
// ---------------------------------------------------------------------------
function autenticar(codigo) {
  const limpio = String(codigo || '').trim();
  if (limpio.length < 4) return null;

  if (demasiadosIntentos('global') || demasiadosIntentos('pfx_' + limpio.slice(0, 2))) {
    return null;
  }

  const usuarios = leerHoja('Usuarios');
  for (let i = 0; i < usuarios.length; i++) {
    const u = usuarios[i];
    // El código personal y la liga de acceso son equivalentes: ambos se
    // comparan en tiempo constante y exigen activo = si.
    const daCodigo = comparacionConstante(String(u.codigo_acceso || ''), limpio);
    const daLiga = String(u.liga_token || '').length >= 4 &&
      comparacionConstante(String(u.liga_token || ''), limpio);
    if ((daCodigo || daLiga) && String(u.activo || '').toLowerCase() === 'si') {
      return { id: u.id, nombre: u.nombre, correo: String(u.correo || '').trim().toLowerCase(), rol: String(u.rol || '').toLowerCase() };
    }
  }
  registrarIntento('global');
  registrarIntento('pfx_' + limpio.slice(0, 2));
  return null;
}

function comparacionConstante(a, b) {
  const x = String(a);
  const y = String(b);
  const n = Math.max(x.length, y.length);
  let diff = x.length ^ y.length;
  for (let i = 0; i < n; i++) {
    diff |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  }
  return diff === 0;
}

const MAX_INTENTOS = { global: 20, pfx: 8 };
function demasiadosIntentos(espacio) {
  const c = CacheService.getScriptCache().get('int_' + espacio);
  const tope = espacio === 'global' ? MAX_INTENTOS.global : MAX_INTENTOS.pfx;
  return c !== null && parseInt(c, 10) >= tope;
}
function registrarIntento(espacio) {
  const cache = CacheService.getScriptCache();
  const k = 'int_' + espacio;
  const c = parseInt(cache.get(k) || '0', 10) + 1;
  cache.put(k, String(c), 300); // ventana de 5 minutos
}

function normalizarTextoArchivo(v) {
  return String(v === undefined || v === null ? '' : v)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

// Regla fail-closed para visor: los renders 360 son parte del recorrido;
// privado en ('si'|'true'|'1') => privado; ('no'|'false'|'0') => visible;
// cualquier otro valor (incluidos ambiguos como 'yes'/'interno' en fotos)
// queda privado salvo foto explícitamente con privado vacío.
function esArchivoPrivadoParaVisor(fila) {
  const tipo = normalizarTextoArchivo(fila && fila.tipo);
  if (tipo === 'render360') return false;
  const priv = normalizarTextoArchivo(fila && fila.privado);
  if (['si', 'true', '1'].indexOf(priv) !== -1) return true;
  if (['no', 'false', '0'].indexOf(priv) !== -1) return false;
  return !(tipo === 'foto' && priv === '');
}

// Lista positiva estricta de pestañas cuyo historial es visible para visor.
// Excluye Archivos, Usuarios, Predios, Versiones, Chinches y Portal_Revisiones
// porque Historial no almacena la privacidad de cada evento ni protege reuso/reclasificación.
const TABS_HISTORIAL_VISIBLES_VISOR = {
  espacios: true,
  factores: true,
  finanzas_lineas: true,
  escenarios: true,
  rutas: true,
  paradas: true,
  tareas: true,
  metas: true,
  objetivos: true,
  conocimientos: true,
};

function esHistorialVisibleParaVisor(h) {
  if (!h || typeof h !== 'object') return false;
  const tablaPrim = String(h && h.tab !== undefined && h.tab !== null ? h.tab : '').trim();
  const tabla = (tablaPrim || String(h && h.tabla !== undefined && h.tabla !== null ? h.tabla : '').trim()).toLowerCase();
  return Object.prototype.hasOwnProperty.call(TABS_HISTORIAL_VISIBLES_VISOR, tabla) && Boolean(TABS_HISTORIAL_VISIBLES_VISOR[tabla]);
}

const POLITICA_GETALL_VERSION = 'm15.1';

// ---------------------------------------------------------------------------
//  getAll — con contrato de versión: si el cliente ya tiene la versión
//  vigente (datos + política + rol), responde {sinCambios:true} y no relee nada.
// ---------------------------------------------------------------------------
function accGetAll(usuario, body) {
  const vBase = versionActual();
  const v = vBase + '|' + POLITICA_GETALL_VERSION + '|' + usuario.rol;
  if (body && body.v !== undefined && body.v !== null && String(body.v) === v) {
    return jsonOut({ ok: true, sinCambios: true, v: v, id: usuario.id });
  }

  const pestanas = PESTANAS_POR_ROL[usuario.rol] || [];
  if (pestanas.length === 0) {
    return jsonOut({ ok: false, error: 'Tu rol no tiene vistas asignadas. Avísale a Alejandro.' });
  }

  // El inversionista ve la ÚLTIMA versión congelada, si existe (plan UX v2).
  if (usuario.rol === 'inversionista') {
    const ultima = ultimaVersion();
    if (ultima) {
      const foto = leerVersion(ultima);
      if (foto) {
        return jsonOut({
          ok: true,
          v: v,
          id: usuario.id,
          datos: foto.datos,
          rol: usuario.rol,
          congelada: {
            id: ultima.id,
            fecha: ultima.fecha,
            nombre: ultima.nombre,
            cifras: foto.cifras,
            activos_visuales: foto.activos_visuales || null,
          },
        });
      }
    }
  }

  const puedeVerPrivados = ['admin', 'master', 'editor'].indexOf(usuario.rol) !== -1;

  const datos = {};
  pestanas.forEach(function (tab) {
    let filas = leerHoja(tab);
    if (tab === 'Archivos' && !puedeVerPrivados) {
      filas = filas.filter(function (f) { return !esArchivoPrivadoParaVisor(f); });
    }
    if (tab === 'Historial') {
      if (!puedeVerPrivados) {
        filas = filas.filter(function (h) { return esHistorialVisibleParaVisor(h); });
      }
      // Del historial solo viajan los últimos 300 cambios (la ficha pinta 20).
      if (filas.length > 300) filas = filas.slice(filas.length - 300);
    }
    if (tab === 'Usuarios') {
      // Al admin le sirven los usuarios, nunca las credenciales en claro.
      filas = filas.map(function (u) {
        return {
          id: u.id, nombre: u.nombre, correo: u.correo, rol: u.rol,
          codigo_enmascarado: enmascarar(u.codigo_acceso), activo: u.activo,
          tiene_liga: String(u.liga_token || '').length >= 4 ? 'si' : 'no',
          ultimo_acceso: u.ultimo_acceso,
          maestra: esMaestra(u.correo) ? 'si' : 'no',
          yo: String(u.id) === String(usuario.id) ? 'si' : 'no',
        };
      });
    }
    datos[tab] = filas;
  });
  return jsonOut({ ok: true, v: v, id: usuario.id, datos: datos, rol: usuario.rol });
}

function enmascarar(codigo) {
  const s = String(codigo || '');
  return s.length <= 4 ? '••••' : '••••' + s.slice(-4);
}

// Contador de versión DURABLE (PropertiesService, no CacheService: el caché
// se desaloja sin aviso y un contador reiniciado daría {sinCambios} falsos).
function versionActual() {
  const props = PropertiesService.getScriptProperties();
  const v = props.getProperty('V') || '0';
  // Una edición hecha directo en el Sheet no pasa por subirVersion(): se suma
  // la hora de la última modificación del archivo para que el tablero la vea
  // sola, sin «Salir y volver a entrar».
  try {
    const id = props.getProperty('SHEET_ID');
    if (id) return v + '.' + DriveApp.getFileById(id).getLastUpdated().getTime();
  } catch (e) { /* sin Drive: se queda el contador */ }
  return v;
}
function subirVersion() {
  const props = PropertiesService.getScriptProperties();
  const v = String(parseInt(props.getProperty('V') || '0', 10) + 1);
  props.setProperty('V', v);
  return v;
}

// ---------------------------------------------------------------------------
//  Escrituras — SIEMPRE dentro de LockService y por PARCHE.
//  guardar: fusiona los campos recibidos sobre la fila existente (dos
//  personas editando campos distintos de la misma fila no se pisan).
//  crear: genera el id en el servidor e inserta la fila completa.
// ---------------------------------------------------------------------------
function accGuardar(usuario, body) {
  const tab = String(body.tab || '');
  const permiso = validarEscritura(usuario, tab);
  if (permiso) return permiso;
  if (tab === 'Usuarios') {
    const veto = vetoUsuarios(usuario, String(body.key || '').trim(), body.patch || {}, false);
    if (veto) return jsonOut({ ok: false, error: veto });
  }

  const key = String(body.key || '').trim();
  const patch = body.patch || {};
  if (!key) return jsonOut({ ok: false, error: 'Falta la llave de la fila.' });
  if (typeof patch !== 'object' || Array.isArray(patch)) {
    return jsonOut({ ok: false, error: 'El parche no tiene el formato esperado.' });
  }

  return conCandado(function () {
    const conf = TABS[tab];
    const hoja = obtenerHoja(tab);
    const fila = buscarFila(hoja, conf, key);
    if (fila < 0) return { ok: false, error: 'No se encontró la fila «' + key + '» en ' + tab + '.' };

    const actuales = hoja.getRange(fila, 1, 1, conf.headers.length).getValues()[0];
    const obj = {};
    conf.headers.forEach(function (col, i) { obj[col] = actuales[i]; });

    // UX-03: «esperado» = lo que el cliente cree que hay. Si otra persona ya lo
    // cambió, no se sobrescribe (deshacer nunca pisa un cambio ajeno).
    const esperado = body.esperado;
    if (esperado && typeof esperado === 'object' && !Array.isArray(esperado)) {
      const distintos = Object.keys(esperado).filter(function (col) {
        return conf.headers.indexOf(col) !== -1 && String(obj[col]) !== String(esperado[col]);
      });
      if (distintos.length) {
        return { ok: false, conflicto: true, error: 'Alguien más cambió ' + distintos.join(', ') + ' después de ti; no se deshizo para no pisar su cambio.' };
      }
    }

    const cambios = [];
    Object.keys(patch).forEach(function (col) {
      if (conf.headers.indexOf(col) === -1) return;      // columnas desconocidas se ignoran
      if (col === conf.keyField) return;                  // la llave no se parcha
      if (String(obj[col]) !== String(patch[col])) cambios.push([col, obj[col], patch[col]]);
      obj[col] = patch[col];
    });

    // Sanitizar TODO al escribir, no solo lo parchado: una mini-fórmula
    // '=...' guardada antes vuelve limpia de getValues, y reescribirla sin
    // apóstrofe la convertiría en fórmula viva dentro del Sheet.
    const valores = conf.headers.map(function (col) {
      const v = obj[col] === undefined || obj[col] === null ? '' : obj[col];
      return sanitizarValor(v);
    });
    hoja.getRange(fila, 1, 1, conf.headers.length).setValues([valores]);
    anotarHistorial(usuario, tab, key, cambios);
    return { ok: true, key: key, v: subirVersion() };
  });
}

function accCrear(usuario, body) {
  const tab = String(body.tab || '');
  const permiso = validarEscritura(usuario, tab);
  if (permiso) return permiso;

  const filaIn = body.fila || {};
  return conCandado(function () {
    const conf = TABS[tab];
    const hoja = obtenerHoja(tab);

    let key = String(filaIn[conf.keyField] || '').trim();
    if (!key) key = conf.prefix + siguienteNumero(hoja, conf);
    if (buscarFila(hoja, conf, key) > 0) {
      return { ok: false, error: 'Ya existe una fila con la llave «' + key + '».' };
    }

    const obj = {};
    conf.headers.forEach(function (col) {
      obj[col] = col === conf.keyField ? key : sanitizarValor(filaIn[col] !== undefined ? filaIn[col] : '');
    });
    hoja.appendRow(conf.headers.map(function (col) { return obj[col]; }));
    anotarHistorial(usuario, tab, key, [['(fila nueva)', '', resumenFila(tab, obj)]]);
    return { ok: true, fila: obj, v: subirVersion() };
  });
}

function accBorrar(usuario, body) {
  const tab = String(body.tab || '');
  const permiso = validarEscritura(usuario, tab);
  if (permiso) return permiso;
  if (tab === 'Usuarios') {
    const veto = vetoUsuarios(usuario, String(body.key || '').trim(), {}, true);
    if (veto) return jsonOut({ ok: false, error: veto });
  }
  // Freno contra un borrado masivo (cuenta robada): 25 borrados por hora.
  if (!dentroDeLimite('borrar_' + usuario.id, 25, 3600)) {
    return jsonOut({ ok: false, error: 'Demasiados borrados seguidos; espera una hora o pide ayuda a una cuenta maestra.' });
  }

  const key = String(body.key || '').trim();
  if (!key) return jsonOut({ ok: false, error: 'Falta la llave de la fila.' });

  return conCandado(function () {
    const conf = TABS[tab];
    const hoja = obtenerHoja(tab);
    const fila = buscarFila(hoja, conf, key);
    if (fila < 0) return { ok: false, error: 'No se encontró la fila «' + key + '».' };
    const previa = {};
    const vals = hoja.getRange(fila, 1, 1, conf.headers.length).getValues()[0];
    conf.headers.forEach(function (col, i) { previa[col] = vals[i]; });
    hoja.deleteRow(fila);
    anotarHistorial(usuario, tab, key, [['(fila borrada)', resumenFila(tab, previa), '']]);
    return { ok: true, v: subirVersion() };
  });
}

// ---------------------------------------------------------------------------
//  Historial — un renglón por campo cambiado. Se llama DENTRO del candado de
//  la escritura. Las credenciales nunca se anotan en claro.
// ---------------------------------------------------------------------------
const CAMPOS_SECRETOS = ['codigo_acceso', 'liga_token'];
function textoHistorial(campo, v) {
  if (CAMPOS_SECRETOS.indexOf(campo) !== -1) return v === '' || v === null || v === undefined ? '' : '••••';
  const t = v instanceof Date ? Utilities.formatDate(v, TZ, "yyyy-MM-dd'T'HH:mm") : String(v === null || v === undefined ? '' : v);
  return sanitizarValor(t.length > 300 ? t.slice(0, 297) + '…' : t);
}
function resumenFila(tab, obj) {
  const copia = {};
  Object.keys(obj).forEach(function (k) { copia[k] = CAMPOS_SECRETOS.indexOf(k) !== -1 ? (obj[k] ? '••••' : '') : obj[k]; });
  return JSON.stringify(copia);
}
function anotarHistorial(usuario, tab, llave, cambios) {
  if (!cambios || !cambios.length || tab === 'Historial') return;
  try {
    const hoja = obtenerHoja('Historial');
    const fecha = new Date().toISOString();
    const filas = cambios.map(function (c) {
      return [fecha, usuario.nombre || usuario.id, tab, llave, c[0], textoHistorial(c[0], c[1]), textoHistorial(c[0], c[2])];
    });
    hoja.getRange(hoja.getLastRow() + 1, 1, filas.length, filas[0].length).setValues(filas);
  } catch (e) {
    // El historial nunca tumba una escritura.
    console.error('anotarHistorial: ' + String(e));
  }
}

function validarEscritura(usuario, tab) {
  if (!TABS[tab]) return jsonOut({ ok: false, error: 'Pestaña inválida.' });
  const permitidas = ESCRITURA_POR_ROL[usuario.rol] || [];
  if (permitidas.indexOf(tab) === -1) {
    return jsonOut({ ok: false, error: 'Tu rol no puede escribir en ' + tab + '.' });
  }
  return null;
}

// IDs legibles E-001, R-002… buscando el número más alto existente.
function siguienteNumero(hoja, conf) {
  const ultima = hoja.getLastRow();
  let max = 0;
  if (ultima >= 2) {
    const col = conf.headers.indexOf(conf.keyField) + 1;
    const llaves = hoja.getRange(2, col, ultima - 1, 1).getValues();
    llaves.forEach(function (r) {
      const m = String(r[0]).match(/(\d+)\s*$/);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
  }
  return ('000' + (max + 1)).slice(-3);
}

function conCandado(fn) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (e) {
    return jsonOut({ ok: false, error: 'El sistema está ocupado; vuelve a intentar en unos segundos.' });
  }
  try {
    return jsonOut(fn());
  } finally {
    lock.releaseLock();
  }
}

// ---------------------------------------------------------------------------
//  Archivos en Drive
//  - Fotos (privado=no): "cualquiera con el enlace puede VER", porque el board
//    las pinta directo en <img>. Se guarda el fileId.
//  - Documentos (privado=si): SIN compartir; se entregan por verArchivo previa
//    validación de rol, como base64.
// ---------------------------------------------------------------------------
function accSubirArchivo(usuario, body) {
  if (['admin', 'master', 'editor'].indexOf(usuario.rol) === -1) {
    return jsonOut({ ok: false, error: 'Tu rol no puede subir archivos.' });
  }
  const b64 = String(body.base64 || '');
  if (!b64) return jsonOut({ ok: false, error: 'No llegó ningún archivo.' });
  if (b64.length > 14000000) {
    return jsonOut({ ok: false, error: 'El archivo es muy grande (máximo ~10 MB).' });
  }
  if (!dentroDeLimite('subidas_' + usuario.id, 30, 3600)) {
    return jsonOut({ ok: false, error: 'Has subido varios archivos seguidos; espera un poco.' });
  }

  const nombre = String(body.nombre || 'archivo').replace(/[\\/:*?"<>|]/g, '_').slice(0, 120);
  const mime = String(body.mime || 'application/octet-stream');
  // render360: el render «después» de un punto del recorrido. espacio_id
  // lleva el id del PUNTO. Siempre privado: se entrega por verArchivo.
  const esRender = String(body.tipo || '') === 'render360';
  const privado = esRender || body.privado === true || String(body.privado).toLowerCase() === 'si';
  const espacioId = String(body.espacio_id || '').trim();

  const bytes = Utilities.base64Decode(b64);
  const blob = Utilities.newBlob(bytes, mime, nombre);
  const carpeta = carpetaDeEspacio(espacioId);
  const archivo = carpeta.createFile(blob);
  if (!privado) {
    archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  }

  // Registrar en la pestaña Archivos.
  const registro = accCrear(usuario, {
    tab: 'Archivos',
    fila: {
      espacio_id: espacioId,
      tipo: esRender ? 'render360' : (privado ? 'documento' : 'foto'),
      nombre: nombre,
      file_id: archivo.getId(),
      privado: privado ? 'si' : 'no',
      fecha: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'),
    },
  });
  return registro;
}

function accVerArchivo(usuario, body) {
  const fileId = String(body.file_id || '').trim();
  if (!fileId) return jsonOut({ ok: false, error: 'Falta el identificador del archivo.' });

  // Solo entregamos archivos registrados en la pestaña Archivos.
  const registros = leerHoja('Archivos');
  let registro = null;
  for (let i = 0; i < registros.length; i++) {
    if (String(registros[i].file_id) === fileId) { registro = registros[i]; break; }
  }
  if (!registro) return jsonOut({ ok: false, error: 'Ese archivo no está registrado.' });

  // Documentos privados: solo los roles de trabajo. Los renders 360 los ve
  // también el visor (son parte del recorrido que ya ve).
  const roles = String(registro.tipo) === 'render360' ? ['admin', 'master', 'editor', 'visor'] : ['admin', 'master', 'editor'];
  if (roles.indexOf(usuario.rol) === -1) {
    return jsonOut({ ok: false, error: 'Tu rol no puede abrir documentos.' });
  }

  const archivo = DriveApp.getFileById(fileId);
  if (archivo.getSize() > 10 * 1024 * 1024) {
    return jsonOut({ ok: false, error: 'El archivo es muy grande para verlo aquí; pídelo a Alejandro.' });
  }
  const blob = archivo.getBlob();
  return jsonOut({
    ok: true,
    nombre: archivo.getName(),
    mime: blob.getContentType(),
    base64: Utilities.base64Encode(blob.getBytes()),
  });
}

function carpetaDeEspacio(espacioId) {
  const props = PropertiesService.getScriptProperties();
  const raiz = DriveApp.getFolderById(props.getProperty('CARPETA_ID'));
  if (!espacioId) return raiz;

  const nombre = 'Espacio ' + espacioId;
  const existentes = raiz.getFoldersByName(nombre);
  if (existentes.hasNext()) return existentes.next();
  return raiz.createFolder(nombre);
}

function dentroDeLimite(llave, maximo, ventanaSeg) {
  const cache = CacheService.getScriptCache();
  const k = 'lim_' + llave;
  const c = parseInt(cache.get(k) || '0', 10) + 1;
  cache.put(k, String(c), ventanaSeg);
  return c <= maximo;
}

// ---------------------------------------------------------------------------
//  Usuarios — el código nuevo se genera AQUÍ y se muestra UNA sola vez.
// ---------------------------------------------------------------------------
function accNuevoCodigo(usuario, body) {
  if (usuario.rol !== 'admin') {
    return jsonOut({ ok: false, error: 'Solo un admin puede generar códigos.' });
  }
  const idUsuario = String(body.usuario_id || '').trim();
  if (!idUsuario) return jsonOut({ ok: false, error: 'Falta el usuario.' });

  const codigo = generarCodigo();

  return conCandado(function () {
    const conf = TABS.Usuarios;
    const hoja = obtenerHoja('Usuarios');
    const fila = buscarFila(hoja, conf, idUsuario);
    if (fila < 0) return { ok: false, error: 'No se encontró ese usuario.' };
    const col = conf.headers.indexOf('codigo_acceso') + 1;
    hoja.getRange(fila, col).setValue(codigo);
    // Se devuelve una sola vez; en getAll siempre viaja enmascarado.
    return { ok: true, codigo: codigo, v: subirVersion() };
  });
}

// ---------------------------------------------------------------------------
//  Ligas de acceso (autenticación estilo YOD OS)
//  La liga es una URL con token: PORTAL_URL?t=TOKEN. El token vive en la
//  columna liga_token, se genera en el servidor, se muestra/manda UNA vez,
//  y autentica igual que el código (activo = si, tiempo constante).
// ---------------------------------------------------------------------------
function accGenerarLiga(usuario, body) {
  if (usuario.rol !== 'admin') {
    return jsonOut({ ok: false, error: 'Solo un admin puede generar ligas.' });
  }
  const idUsuario = String(body.usuario_id || '').trim();
  if (!idUsuario) return jsonOut({ ok: false, error: 'Falta el usuario.' });

  const token = generarCodigo() + generarCodigo(); // 20 caracteres: es una URL, que sea larga
  return conCandado(function () {
    const conf = TABS.Usuarios;
    const hoja = obtenerHoja('Usuarios');
    const fila = buscarFila(hoja, conf, idUsuario);
    if (fila < 0) return { ok: false, error: 'No se encontró ese usuario.' };
    hoja.getRange(fila, conf.headers.indexOf('liga_token') + 1).setValue(token);
    // La URL completa se devuelve UNA vez; después solo se ve tiene_liga.
    return { ok: true, liga: PORTAL_URL + '?t=' + token, v: subirVersion() };
  });
}

function accRevocarLiga(usuario, body) {
  if (usuario.rol !== 'admin') {
    return jsonOut({ ok: false, error: 'Solo un admin puede revocar ligas.' });
  }
  const idUsuario = String(body.usuario_id || '').trim();
  if (!idUsuario) return jsonOut({ ok: false, error: 'Falta el usuario.' });
  return conCandado(function () {
    const conf = TABS.Usuarios;
    const hoja = obtenerHoja('Usuarios');
    const fila = buscarFila(hoja, conf, idUsuario);
    if (fila < 0) return { ok: false, error: 'No se encontró ese usuario.' };
    hoja.getRange(fila, conf.headers.indexOf('liga_token') + 1).setValue('');
    return { ok: true, v: subirVersion() };
  });
}

// ---------------------------------------------------------------------------
//  Entrar con Google (propio de Amalaya, sin el Portero).
//  1. El front manda el id_token que le dio Google Identity Services.
//  2. Aquí se valida con oauth2.googleapis.com/tokeninfo: aud = client_id de
//     Config y email_verified = true.
//  3. El correo tiene que existir en Usuarios con activo = si. Si no, no entra
//     (nunca se crea a nadie solo).
//  4. La sesión tiene la MISMA forma que la liga: se entrega su liga_token
//     (se genera si no tenía) y el front lo guarda como su credencial.
// ---------------------------------------------------------------------------
function googleClientId() {
  const filas = leerHoja('Config');
  for (let i = 0; i < filas.length; i++) {
    if (String(filas[i].clave) === 'google_client_id') return String(filas[i].valor || '').trim();
  }
  return '';
}

function accGoogle(body) {
  const negado = { ok: false, error: 'Tu cuenta de Google no tiene acceso a Amalaya. Pídeselo a Alejandro.' };
  if (!dentroDeLimite('google_global', 60, 300)) {
    return jsonOut({ ok: false, error: 'Muchos intentos; espera un momento.' });
  }
  const clientId = googleClientId();
  if (!clientId) return jsonOut({ ok: false, error: 'La entrada con Google aún no está configurada.' });
  const idToken = String(body.id_token || '').trim();
  if (idToken.length < 20) return jsonOut(negado);

  let info;
  try {
    const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return jsonOut(negado);
    info = JSON.parse(r.getContentText());
  } catch (e) {
    console.error('google tokeninfo: ' + String(e));
    return jsonOut({ ok: false, error: 'No se pudo confirmar tu cuenta con Google. Vuelve a intentar.' });
  }
  if (String(info.aud) !== clientId) return jsonOut(negado);
  if (String(info.email_verified) !== 'true') return jsonOut(negado);
  const correo = String(info.email || '').trim().toLowerCase();
  if (!correo) return jsonOut(negado);

  const usuarios = leerHoja('Usuarios');
  let u = null;
  for (let i = 0; i < usuarios.length; i++) {
    if (
      String(usuarios[i].correo || '').trim().toLowerCase() === correo &&
      String(usuarios[i].activo || '').toLowerCase() === 'si'
    ) { u = usuarios[i]; break; }
  }
  // Cuenta maestra: aunque la hayan apagado, degradado o borrado desde el
  // board (un hackeo), al entrar con Google se RESTAURA como admin activa.
  if (esMaestra(correo)) u = restaurarMaestra(correo, usuarios) || u;
  if (!u) return jsonOut(negado);

  let token = String(u.liga_token || '');
  if (token.length < 4) {
    token = generarCodigo() + generarCodigo();
    const r2 = conCandadoCrudo(function () {
      const conf = TABS.Usuarios;
      const hoja = obtenerHoja('Usuarios');
      const fila = buscarFila(hoja, conf, u.id);
      if (fila > 0) hoja.getRange(fila, conf.headers.indexOf('liga_token') + 1).setValue(token);
      return true;
    });
    if (!r2) return jsonOut({ ok: false, error: 'El servidor está ocupado; vuelve a intentar.' });
  }
  marcarAcceso(u.id);
  return jsonOut({ ok: true, id: u.id, codigo: token, rol: String(u.rol || '').toLowerCase(), nombre: u.nombre });
}

// ---------------------------------------------------------------------------
//  ANTIFALLOS DE ACCESO (plan UX v2)
//  - Cuentas MAESTRAS: correos en la Propiedad del Script CUENTAS_MAESTRAS
//    (separados por coma). Viven FUERA del Sheet y del board: solo se cambian
//    en el editor de Apps Script (Configuración del proyecto → Propiedades).
//    Un admin robado no puede apagarlas, degradarlas ni borrarlas, y al entrar
//    con Google se restauran solas como admin activas.
//  - Nadie se apaga ni se quita el admin a sí mismo, y nunca puede quedar
//    cero admins activos.
//  - Códigos y ligas no se editan por «guardar»: solo con nuevoCodigo,
//    generarLiga y revocarLiga.
// ---------------------------------------------------------------------------
function cuentasMaestras() {
  const v = PropertiesService.getScriptProperties().getProperty('CUENTAS_MAESTRAS') || '';
  return v.split(',').map(function (c) { return c.trim().toLowerCase(); }).filter(function (c) { return c.indexOf('@') > 0; });
}
function esMaestra(correo) {
  const c = String(correo || '').trim().toLowerCase();
  return !!c && cuentasMaestras().indexOf(c) !== -1;
}

function vetoUsuarios(usuario, key, patch, borrando) {
  if ('codigo_acceso' in patch || 'liga_token' in patch) {
    return 'Los códigos y ligas solo se cambian con sus botones.';
  }
  const filas = leerHoja('Usuarios');
  const fila = filas.filter(function (u) { return String(u.id) === key; })[0];
  if (!fila) return null; // guardar/borrar ya contestan «no se encontró»
  const apaga = borrando || ('activo' in patch && String(patch.activo).toLowerCase() !== 'si');
  const degrada = borrando || ('rol' in patch && String(patch.rol).toLowerCase() !== 'admin');
  const cambiaCorreo = 'correo' in patch && String(patch.correo).trim().toLowerCase() !== String(fila.correo || '').trim().toLowerCase();
  if (esMaestra(fila.correo) && (apaga || degrada || cambiaCorreo)) {
    return 'Es una cuenta maestra de recuperación: no se puede apagar, degradar, borrar ni cambiar su correo desde el board.';
  }
  if (String(fila.id) === String(usuario.id) && (apaga || degrada)) {
    return 'No puedes quitarte tu propio acceso de admin; pídeselo a otro admin.';
  }
  const esAdminActivo = String(fila.rol).toLowerCase() === 'admin' && String(fila.activo).toLowerCase() === 'si';
  if (esAdminActivo && (apaga || degrada)) {
    const otros = filas.filter(function (u) {
      return String(u.id) !== key && String(u.rol).toLowerCase() === 'admin' && String(u.activo).toLowerCase() === 'si';
    });
    if (otros.length === 0) return 'Es el último admin activo: primero da de alta otro admin.';
  }
  return null;
}

// Deja a la cuenta maestra como admin activa (la crea si la borraron).
function restaurarMaestra(correo, usuarios) {
  const conf = TABS.Usuarios;
  return conCandadoCrudo(function () {
    const hoja = obtenerHoja('Usuarios');
    const previa = usuarios.filter(function (u) { return String(u.correo || '').trim().toLowerCase() === correo; })[0];
    if (previa) {
      const fila = buscarFila(hoja, conf, previa.id);
      if (fila > 0) {
        hoja.getRange(fila, conf.headers.indexOf('rol') + 1).setValue('admin');
        hoja.getRange(fila, conf.headers.indexOf('activo') + 1).setValue('si');
      }
      if (String(previa.rol).toLowerCase() !== 'admin' || String(previa.activo).toLowerCase() !== 'si') {
        anotarHistorial({ id: 'sistema', nombre: 'recuperación maestra' }, 'Usuarios', previa.id, [['rol/activo', previa.rol + '/' + previa.activo, 'admin/si']]);
        subirVersion();
      }
      return Object.assign({}, previa, { rol: 'admin', activo: 'si' });
    }
    const nueva = { id: conf.prefix + siguienteNumero(hoja, conf), nombre: correo.split('@')[0], correo: correo, rol: 'admin', codigo_acceso: '', activo: 'si', liga_token: '', ultimo_acceso: '' };
    hoja.appendRow(conf.headers.map(function (c) { return nueva[c] === undefined ? '' : nueva[c]; }));
    anotarHistorial({ id: 'sistema', nombre: 'recuperación maestra' }, 'Usuarios', nueva.id, [['(fila nueva)', '', 'cuenta maestra restaurada']]);
    subirVersion();
    return nueva;
  });
}

// Candado sin envoltura JSON (devuelve lo de fn, o null si no hubo candado).
function conCandadoCrudo(fn) {
  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return null; }
  try { return fn(); } finally { lock.releaseLock(); }
}

// Anota ultimo_acceso. Como login se llama en cada arranque, se escribe a lo
// más una vez por hora por persona (cuota de Google).
function marcarAcceso(idUsuario) {
  try {
    const cache = CacheService.getScriptCache();
    const k = 'acc_' + idUsuario;
    if (cache.get(k)) return;
    cache.put(k, '1', 3600);
    conCandadoCrudo(function () {
      const conf = TABS.Usuarios;
      const hoja = obtenerHoja('Usuarios');
      const fila = buscarFila(hoja, conf, idUsuario);
      if (fila > 0) hoja.getRange(fila, conf.headers.indexOf('ultimo_acceso') + 1).setValue(new Date().toISOString());
      return true;
    });
  } catch (e) {
    console.error('marcarAcceso: ' + String(e));
  }
}

// Manda la liga al correo REGISTRADO. Acción pública con respuesta genérica
// (nunca confirma si un correo existe) y doble freno: global y por correo.
function accLigaPorCorreo(body) {
  const generica = { ok: true, mensaje: 'Si tu correo está registrado, tu liga va en camino. Revisa tu bandeja (y el spam).' };
  const correo = String(body.correo || '').trim().toLowerCase();
  if (!correo || correo.indexOf('@') === -1) return jsonOut(generica);
  if (!dentroDeLimite('liga_global', 20, 3600)) return jsonOut(generica);
  if (!dentroDeLimite('liga_' + correo, 3, 3600)) return jsonOut(generica);

  const usuarios = leerHoja('Usuarios');
  let u = null;
  for (let i = 0; i < usuarios.length; i++) {
    if (
      String(usuarios[i].correo || '').trim().toLowerCase() === correo &&
      String(usuarios[i].activo || '').toLowerCase() === 'si'
    ) { u = usuarios[i]; break; }
  }
  if (!u) return jsonOut(generica);

  // Si no tiene liga, se le genera en este momento.
  let token = String(u.liga_token || '');
  if (token.length < 4) {
    token = generarCodigo() + generarCodigo();
    const conf = TABS.Usuarios;
    const lock = LockService.getScriptLock();
    try { lock.waitLock(10000); } catch (e) { return jsonOut(generica); }
    try {
      const hoja = obtenerHoja('Usuarios');
      const fila = buscarFila(hoja, conf, u.id);
      if (fila > 0) hoja.getRange(fila, conf.headers.indexOf('liga_token') + 1).setValue(token);
    } finally { lock.releaseLock(); }
  }

  const liga = PORTAL_URL + '?t=' + token;
  try {
    MailApp.sendEmail({
      to: correo,
      subject: 'Tu liga de acceso a Amalaya',
      htmlBody:
        '<div style="font-family:Georgia,serif; background:#141010; color:#F2EAD9; padding:32px; border-radius:16px;">' +
        '<h1 style="font-weight:normal; margin:0 0 4px;">Amalaya</h1>' +
        '<p style="color:#C9A45C; letter-spacing:3px; font-size:12px; margin:0 0 20px;">DE HERMOSILLO PARA EL MUNDO</p>' +
        '<p style="color:#B7A890;">Hola ' + (u.nombre || '') + ', esta es tu liga personal para entrar al board:</p>' +
        '<p style="margin:24px 0;"><a href="' + liga + '" style="background:#C9A45C; color:#141010; padding:12px 28px; border-radius:10px; text-decoration:none; font-weight:bold;">Entrar a Amalaya</a></p>' +
        '<p style="color:#9E8D78; font-size:12px;">La liga es personal: no la compartas. Si no pediste este correo, ignóralo.</p>' +
        '</div>',
    });
  } catch (e) {
    console.error('ligaPorCorreo: ' + String(e));
  }
  return jsonOut(generica);
}

// ---------------------------------------------------------------------------
//  Respaldo — JSON completo a la carpeta PRIVADA "AMALAYA - Respaldos".
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
//  Versiones congeladas del Reporte
//  Congelar = foto de las pestañas que alimentan el Reporte (las mismas que
//  recibe el inversionista) como JSON con fecha en Drive → AMALAYA/Reportes,
//  más una fila en Versiones. Solo admin y máster.
// ---------------------------------------------------------------------------
function carpetaReportes() {
  const raiz = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('CARPETA_ID'));
  const existentes = raiz.getFoldersByName('Reportes');
  return existentes.hasNext() ? existentes.next() : raiz.createFolder('Reportes');
}

const ACTIVOS_VISUALES_MAX_ITEMS = 25;
const ACTIVOS_VISUALES_MAX_RUTA = 240;
const ACTIVOS_VISUALES_PREFIJOS_SEGUROS = [
  '/amalaya-board/',
  './',
  'presentacion/',
  'capas/',
  'activos3d/',
  'levantamiento/',
  'recorrido/',
  'observatorio',
  'explorar',
  'lamina-',
  'mapa-',
  'modelo-',
  '?',
];
const RE_RUTA_PROHIBIDA = /(?:https?:|javascript:|data:|blob:|vbscript:|file:|\/\/|docs\.google|drive\.google|script\.google|googleusercontent)/i;
const RE_RUTA_PARAM_SECRETO = /(?:[?&#/;]|^)(?:[a-z0-9_-]*?(?:token|secret|auth|password|credencial|apikey|accesstoken|refreshtoken)[a-z0-9_-]*|(?:[a-z0-9_-]*[_-])?(?:codigo|liga|key|clave|pass)(?:[_-][a-z0-9_-]*)?|t)\s*(?:=|:|&|#|$)/i;

function textoActivoSeguro(v, maxLen) {
  if (typeof v !== 'string' && typeof v !== 'number') return '';
  if (typeof v === 'number' && !isFinite(v)) return '';
  const s = String(v).replace(/[\u0000-\u001F\u007F]+/g, ' ').trim();
  if (!s) return '';
  if (/(?:https?:\/\/|(?:docs|drive|sheets|script)\.google\.com|googleusercontent\.com|javascript:|AKfycb[A-Za-z0-9_-]{8,})/i.test(s)) {
    return '';
  }
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

// Normaliza textos cortos (versiones/identificadores) sin espacios de más y <= maxLen.
function strAcotada(v, maxLen) {
  if (typeof v !== 'string' && typeof v !== 'number') return '';
  if (typeof v === 'number' && !isFinite(v)) return '';
  const limpio = String(v).replace(/[\u0000-\u001F\u007F\s]+/g, ' ').trim();
  const lim = typeof maxLen === 'number' && maxLen > 0 ? maxLen : 64;
  return textoActivoSeguro(limpio, lim);
}

function rutaPublicaSegura(r) {
  if (typeof r !== 'string') return null;
  const s = r.trim();
  if (!s || s.length > ACTIVOS_VISUALES_MAX_RUTA) return null;
  if (/[\u0000-\u001F\u007F\s"'<>\\]/.test(s)) return null;
  if (/(?:^|[\\/?#])\.\.(?:[\\/?#]|$)/.test(s) || s.indexOf('..') !== -1) return null;
  var dec = s;
  for (var pass = 0; pass < 2; pass++) {
    var next;
    try {
      next = decodeURIComponent(dec);
    } catch (e) {
      return null;
    }
    if (next === dec) break;
    dec = next;
  }
  if (dec.indexOf('..') !== -1 || /[\u0000-\u001F\u007F"'<>\\]/.test(dec)) return null;
  if (RE_RUTA_PROHIBIDA.test(s) || RE_RUTA_PROHIBIDA.test(dec)) return null;
  const tienePrefijo = ACTIVOS_VISUALES_PREFIJOS_SEGUROS.some(function (p) {
    return s.indexOf(p) === 0;
  });
  if (!tienePrefijo) return null;
  if (RE_RUTA_PARAM_SECRETO.test(s) || RE_RUTA_PARAM_SECRETO.test(dec)) return null;
  return s;
}

function sanitizarPortadaActivo(rawPortada) {
  if (typeof rawPortada === 'string') {
    const s = textoActivoSeguro(rawPortada, 200);
    return s || null;
  }
  if (!rawPortada || typeof rawPortada !== 'object' || Array.isArray(rawPortada)) return null;
  if (Object.prototype.toString.call(rawPortada) !== '[object Object]') return null;
  const titulo = textoActivoSeguro(rawPortada.titulo, 160);
  const subtitulo = textoActivoSeguro(rawPortada.subtitulo, 200);
  const modo = textoActivoSeguro(rawPortada.modo, 40);
  if (!titulo && !subtitulo && !modo) return null;
  return { titulo: titulo, subtitulo: subtitulo, modo: modo };
}

function sanitizarActivosVisuales(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (Object.prototype.toString.call(raw) !== '[object Object]') return null;

  const verUi = textoActivoSeguro(raw.version_ui, 60) || textoActivoSeguro(raw.version_app, 60);
  const portada = sanitizarPortadaActivo(raw.portada);
  const fechaCorte = textoActivoSeguro(raw.fecha_corte, 60);
  const versionLevantamiento = textoActivoSeguro(raw.version_levantamiento, 80);
  const versionCaminata = textoActivoSeguro(raw.version_caminata, 80);

  const activos = [];
  if (Array.isArray(raw.activos)) {
    const limiteEntrada = Math.min(raw.activos.length, 100);
    for (let i = 0; i < limiteEntrada && activos.length < ACTIVOS_VISUALES_MAX_ITEMS; i++) {
      const a = raw.activos[i];
      if (!a || typeof a !== 'object' || Array.isArray(a)) continue;
      if (Object.prototype.toString.call(a) !== '[object Object]') continue;
      const titulo = textoActivoSeguro(a.titulo, 160);
      const ruta = rutaPublicaSegura(a.ruta);
      if (!titulo || !ruta) continue;
      const item = {
        id: textoActivoSeguro(a.id, 80),
        titulo: titulo,
        ruta: ruta,
        origen: textoActivoSeguro(a.origen, 80),
        inmutable: Boolean(a.inmutable),
        tipo_referencia: textoActivoSeguro(a.tipo_referencia !== undefined ? a.tipo_referencia : a.tipo, 60),
      };
      const versionItem = strAcotada(a.version, 64);
      if (versionItem) item.version = versionItem;
      activos.push(item);
    }
  }

  if (!verUi && !portada && !fechaCorte && !versionLevantamiento && !versionCaminata && activos.length === 0) {
    return null;
  }

  return {
    version_ui: verUi,
    version_app: verUi,
    portada: portada,
    fecha_corte: fechaCorte,
    version_levantamiento: versionLevantamiento,
    version_caminata: versionCaminata,
    activos: activos,
  };
}

function accCongelarReporte(usuario, body) {
  if (['admin', 'master'].indexOf(usuario.rol) === -1) {
    return jsonOut({ ok: false, error: 'Solo admin o máster pueden congelar el reporte.' });
  }
  if (body && body.desde_historico === true) {
    return jsonOut({ ok: false, error: 'Vuelve a la versión en vivo antes de congelar una nueva versión.' });
  }
  if (!dentroDeLimite('congelar_' + usuario.id, 10, 3600)) {
    return jsonOut({ ok: false, error: 'Ya congelaste varias versiones seguidas; espera un poco.' });
  }
  const foto = {};
  PESTANAS_POR_ROL.inversionista.forEach(function (tab) { foto[tab] = leerHoja(tab); });
  const fecha = new Date();
  const nombre = 'amalaya-reporte-' + Utilities.formatDate(fecha, TZ, 'yyyy-MM-dd-HHmm') + '.json';
  // Antifallos: además de los DATOS se guardan las CIFRAS que se vieron al
  // congelar (las calcula el board). Si un día cambia el motor, la versión
  // vieja sigue enseñando sus números y el board avisa la diferencia.
  const cifras = body.cifras && typeof body.cifras === 'object' ? body.cifras : null;
  const activosVisuales = sanitizarActivosVisuales(body.activos_visuales);
  const payloadVersion = { formato: 2, datos: foto, cifras: cifras };
  if (activosVisuales !== null) {
    payloadVersion.activos_visuales = activosVisuales;
  }
  const archivo = carpetaReportes().createFile(nombre, JSON.stringify(payloadVersion), 'application/json');
  return conCandado(function () {
    const conf = TABS.Versiones;
    const hoja = obtenerHoja('Versiones');
    const id = conf.prefix + siguienteNumero(hoja, conf);
    const fila = {
      id: id, fecha: fecha.toISOString(), usuario: usuario.nombre || usuario.id,
      nombre: sanitizarValor(String(body.nombre || nombre).slice(0, 120)), file_id: archivo.getId(),
      notas: sanitizarValor(String(body.notas || '').slice(0, 300)),
    };
    hoja.appendRow(conf.headers.map(function (c) { return fila[c]; }));
    anotarHistorial(usuario, 'Versiones', id, [['(fila nueva)', '', 'congeló el reporte']]);
    return { ok: true, fila: fila, v: subirVersion() };
  });
}

function ultimaVersion() {
  const filas = leerHoja('Versiones').filter(function (f) { return f.file_id; });
  return filas.length ? filas[filas.length - 1] : null;
}

// Devuelve {datos, cifras, activos_visuales}. Acepta el formato 1 (solo datos)
// y el formato 2 antiguo sin activos_visuales.
function leerVersion(fila) {
  try {
    const j = JSON.parse(DriveApp.getFileById(String(fila.file_id)).getBlob().getDataAsString());
    if (j && j.formato === 2) {
      return {
        datos: j.datos,
        cifras: j.cifras || null,
        activos_visuales: j.activos_visuales ? sanitizarActivosVisuales(j.activos_visuales) : null,
      };
    }
    return { datos: j, cifras: null, activos_visuales: null };
  } catch (e) {
    console.error('leerVersion: ' + String(e));
    return null;
  }
}

// Admin y máster pueden abrir cualquier versión para revisarla.
function accVerVersion(usuario, body) {
  if (['admin', 'master'].indexOf(usuario.rol) === -1) {
    return jsonOut({ ok: false, error: 'Tu rol no puede abrir versiones.' });
  }
  const id = String(body.id || '').trim();
  const fila = leerHoja('Versiones').filter(function (f) { return String(f.id) === id; })[0];
  if (!fila) return jsonOut({ ok: false, error: 'No se encontró esa versión.' });
  const foto = leerVersion(fila);
  if (!foto) return jsonOut({ ok: false, error: 'No se pudo leer esa versión en Drive.' });
  return jsonOut({
    ok: true,
    datos: foto.datos,
    version: {
      id: fila.id,
      fecha: fila.fecha,
      nombre: fila.nombre,
      cifras: foto.cifras,
      activos_visuales: foto.activos_visuales || null,
    },
  });
}

// ---------------------------------------------------------------------------
//  La Chinche — automática (sin «Mandar a Claude»)
//  1. El board manda cada chinche al clavarla (acción chinche, con sesión).
//  2. El puente de GitHub (cada hora) pide las nuevas con el token del puente
//     (Propiedad del script CHINCHES_TOKEN = secreto AMALAYA_CHINCHES_TOKEN del
//     repo), abre un issue 📌 por cada una y avisa con chincheTomada.
// ---------------------------------------------------------------------------
function accChinche(usuario, body) {
  if (['admin', 'master', 'editor', 'visor'].indexOf(usuario.rol) === -1) {
    return jsonOut({ ok: false, error: 'Tu rol no clava chinches.' });
  }
  if (!dentroDeLimite('chinche_' + usuario.id, 60, 3600)) {
    return jsonOut({ ok: false, error: 'Muchas chinches seguidas; espera un poco.' });
  }
  const c = body.chinche || {};
  const id = String(c.id || '').slice(0, 60);
  if (!id || !String(c.texto || '').trim()) return jsonOut({ ok: false, error: 'La chinche llegó vacía.' });
  return conCandado(function () {
    const conf = TABS.Chinches;
    const hoja = obtenerHoja('Chinches');
    if (buscarFila(hoja, conf, id) > 0) {if(c.secuencia){var prior=leerHoja('Chinches').find(function(r){return r.id===id;}),meta=JSON.parse(prior.detalle||'{}').secuencia;if(!meta||meta.owner!==usuario.id||meta.hash!==c.secuenciaHash)throw Error('Conflicto de secuencia.');nativeSequenceRead_(PropertiesService.getScriptProperties().getProperty('CARPETA_ID'),id,meta.hash);return {ok:true,id:id,hash:meta.hash,repetida:true};}return { ok: true, id: id, repetida: true };} // ya estaba: no duplicar
    if(String(c.texto).length>3000)throw Error('La nota supera 3000 caracteres.');
    const media=c.secuencia?nativeSequenceSave_(PropertiesService.getScriptProperties().getProperty('CARPETA_ID'),id,usuario.id,c.secuencia,c.secuenciaHash):null;
    const detalleObj = { tipo: c.tipo, aparato: c.aparato, elemento: c.elemento, ancla: c.ancla, codigo: c.codigo, secuencia: media };
    const versionModelo = strAcotada(c.version_modelo, 64);
    const versionCaminata = strAcotada(c.version_caminata, 64);
    const espacioId = strAcotada(c.espacio_id, 64);
    if (versionModelo) detalleObj.version_modelo = versionModelo;
    if (versionCaminata) detalleObj.version_caminata = versionCaminata;
    if (espacioId) detalleObj.espacio_id = espacioId;
    const detalle = JSON.stringify(detalleObj);
    if(detalle.length>45000)throw Error('Contexto demasiado grande.');
    const fila = {
      id: id, fecha: String(c.creado || new Date().toISOString()), quien: usuario.nombre || c.quien || '',
      pantalla: String(c.pantalla || ''), vista: String(c.vista || ''), url: String(c.url || '').slice(0, 300),
      texto: String(c.texto).slice(0, 3000), detalle: detalle, estado: 'nueva', issue: '',
    };
    hoja.appendRow(conf.headers.map(function (h) { return sanitizarValor(fila[h]); }));
    return { ok: true, id: id, hash:media?media.hash:null };
  });
}

function accSecuenciaLeer(usuario,body){var row=leerHoja('Chinches').find(function(r){return r.id===body.id;});if(!row)throw Error('Chinche no encontrada.');var m=JSON.parse(row.detalle||'{}').secuencia;if(!m||usuario&&m.owner!==usuario.id&&['admin','master'].indexOf(usuario.rol)<0)throw Error('No autorizado.');return jsonOut({ok:true,data:nativeSequenceRead_(PropertiesService.getScriptProperties().getProperty('CARPETA_ID'),row.id,m.hash)});}

function tokenPuenteValido(k) {
  const t = PropertiesService.getScriptProperties().getProperty('CHINCHES_TOKEN') || '';
  return t.length >= 16 && comparacionConstante(t, String(k || ''));
}

function accChinchesPendientes(k, incluirTomadas) {
  if (!tokenPuenteValido(k)) return jsonOut({ ok: false, error: 'No autorizado.' });
  const nuevas = leerHoja('Chinches').filter(function (c) {
    return String(c.estado) === 'nueva' || (incluirTomadas === 'si' && String(c.estado) === 'tomada');
  });
  return jsonOut({ ok: true, chinches: nuevas });
}

function accChincheTomada(body) {
  if (!tokenPuenteValido(body.k)) return jsonOut({ ok: false, error: 'No autorizado.' });
  const id = String(body.id || '');
  const issue = String(body.issue || '');
  if (!/^https:\/\/github\.com\/yodesarrollo\/amalaya-board\/issues\/[1-9]\d*$/.test(issue)) {
    return jsonOut({ ok: false, error: 'Issue no válido para Amalaya.' });
  }
  return conCandado(function () {
    const conf = TABS.Chinches;
    const hoja = obtenerHoja('Chinches');
    const fila = buscarFila(hoja, conf, id);
    if (fila < 0) return { ok: false, error: 'No existe esa chinche.' };
    const actual = hoja.getRange(fila, conf.headers.indexOf('estado') + 1, 1, 2).getValues()[0];
    if (String(actual[0]) === 'tomada' && String(actual[1]) === issue) return { ok: true, repetida: true };
    if (String(actual[0]) !== 'nueva' || String(actual[1] || '') !== '') {
      return { ok: false, conflicto: true, error: 'La chinche ya fue vinculada; no se sobrescribió.' };
    }
    hoja.getRange(fila, conf.headers.indexOf('estado') + 1, 1, 2).setValues([['tomada', issue]]);
    return { ok: true };
  });
}

// Cierre del puente: GitHub es la evidencia; el cliente no puede inventar
// un motivo ni cerrar un issue de otro repositorio. El ID se comprueba
// además contra el encabezado del issue, antes de modificar la fila.
function verificarCierreGitHub(id, issue, estado, motivo, githubToken) {
  const match = /^https:\/\/github\.com\/yodesarrollo\/amalaya-board\/issues\/([1-9]\d*)$/.exec(issue);
  const permitidos = { terminada: 'completed', descartada: 'not_planned' };
  if (!match || permitidos[estado] !== motivo) throw new Error('Cierre no válido.');
  // Token efímero con lectura de issues; únicamente viaja a este host/ruta
  // canónicos. Nunca se persiste, registra ni incluye en la evidencia.
  const headers = { Accept: 'application/vnd.github+json' };
  if (githubToken) {
    if (githubToken.length < 20 || githubToken.length > 2048 || /\s/.test(githubToken)) throw new Error('Token efímero no válido.');
    headers.Authorization = 'Bearer ' + githubToken;
  }
  const respuesta = UrlFetchApp.fetch('https://api.github.com/repos/yodesarrollo/amalaya-board/issues/' + match[1], {
    headers: headers, muteHttpExceptions: true,
  });
  if (respuesta.getResponseCode() !== 200) throw new Error('GITHUB_HTTP_' + respuesta.getResponseCode());
  const data = JSON.parse(respuesta.getContentText());
  const cabecera = String(data.body || '').split('\n')[0].trim();
  if (data.pull_request || data.number !== Number(match[1]) || data.html_url !== issue ||
      cabecera !== '# Chinche ' + id || data.state !== 'closed' || data.state_reason !== motivo ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(String(data.closed_at || ''))) {
    throw new Error('GitHub no acredita ese cierre para esa chinche.');
  }
  return { motivo: data.state_reason, fecha: data.closed_at, issue: data.html_url };
}

// IDs que el board emite al clavar: «CHN-…» (public/chinche.js) o UUID en
// minúsculas (seguimiento 3D, que usa crypto.randomUUID()). Lista cerrada: el
// cierre no acepta ningún otro formato. El ID se sigue cotejando contra la
// fila única del Sheet y contra el encabezado del issue.
const ID_CHINCHE_CIERRE = /^(?:CHN-[A-Za-z0-9-]{1,56}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

function accChincheEstado(body) {
  if (!tokenPuenteValido(body.k)) return jsonOut({ ok: false, error: 'No autorizado.' });
  const id = String(body.id || '');
  const issue = String(body.issue || '');
  const estado = String(body.estado || '');
  const previo = String(body.estado_previo || '');
  const motivo = String(body.motivo || '');
  if (!ID_CHINCHE_CIERRE.test(id) || previo !== 'tomada' ||
      !Object.prototype.hasOwnProperty.call({ terminada: 1, descartada: 1 }, estado)) {
    return jsonOut({ ok: false, error: 'Transición no válida.' });
  }
  return conCandado(function () {
    const conf = TABS.Chinches;
    const hoja = obtenerHoja('Chinches');
    const coincidencias = leerHoja('Chinches').filter(function (c) { return String(c.id) === id; });
    if (coincidencias.length !== 1) return { ok: false, conflicto: true, error: 'ID ausente o ambiguo.' };
    const fila = buscarFila(hoja, conf, id);
    const campo = hoja.getRange(fila, conf.headers.indexOf('estado') + 1, 1, 2);
    const actual = campo.getValues()[0];
    if (String(actual[1]) !== issue || (String(actual[0]) !== previo && String(actual[0]) !== estado)) {
      return { ok: false, conflicto: true, error: 'La chinche cambió; no se sobrescribió.' };
    }
    let evidencia;
    try { evidencia = verificarCierreGitHub(id, issue, estado, motivo, String(body.github_token || '')); }
    catch (e) {
      const codigo = /^GITHUB_HTTP_\d{3}$/.test(String(e.message)) ? e.message : 'GITHUB_CIERRE_NO_ACREDITADO';
      return { ok: false, codigo: codigo, error: 'No se pudo acreditar el cierre con GitHub.' };
    }
    if (String(actual[0]) === estado) return { ok: true, repetida: true, id: id, estado: estado, evidencia: evidencia };
    // La pestaña de historial ya existe; no crear ni extender contratos de
    // negocio. Si la auditoría falla, se revierte el estado y no se da ok.
    const historial = obtenerHoja('Historial');
    const fecha = new Date().toISOString();
    const registros = [
      [fecha, 'Puente GitHub', 'Chinches', id, 'estado', previo, estado],
      [fecha, 'Puente GitHub', 'Chinches', id, 'cierre_GitHub', '', issue + ' · ' + evidencia.fecha + ' · ' + evidencia.motivo],
    ];
    campo.setValues([[estado, issue]]);
    try {
      const log = historial.getRange(historial.getLastRow() + 1, 1, registros.length, 7);
      log.setValues(registros);
      if (JSON.stringify(log.getValues()) !== JSON.stringify(registros)) throw new Error('Historial no confirmado.');
    } catch (e) {
      campo.setValues([actual]);
      return { ok: false, codigo: 'HISTORIAL_NO_CONFIRMADO', error: 'No se confirmó el historial; vuelve a consultar antes de reintentar.' };
    }
    const final = campo.getValues()[0];
    if (String(final[0]) !== estado || String(final[1]) !== issue) return { ok: false, conflicto: true, error: 'Cierre no confirmado.' };
    return { ok: true, id: id, estado: estado, evidencia: evidencia };
  });
}

function accRespaldoAhora(usuario) {
  if (usuario.rol !== 'admin') {
    return jsonOut({ ok: false, error: 'Solo un admin puede generar respaldos.' });
  }
  const nombre = hacerRespaldo();
  return jsonOut({ ok: true, respaldo: nombre });
}

function respaldoDiario() {
  hacerRespaldo();
}

// Instala el respaldo nocturno DESDE el board (solo admin): así no hay que
// volver al editor de Apps Script nunca más.
function accInstalarRespaldo(usuario) {
  if (usuario.rol !== 'admin') {
    return jsonOut({ ok: false, error: 'Solo un admin puede activar el respaldo.' });
  }
  const existentes = ScriptApp.getProjectTriggers().filter(function (t) {
    return t.getHandlerFunction() === 'respaldoDiario';
  });
  if (existentes.length > 0) {
    return jsonOut({ ok: true, ya_existia: true });
  }
  ScriptApp.newTrigger('respaldoDiario').timeBased().everyDays(1).atHour(3).create();
  return jsonOut({ ok: true, ya_existia: false });
}

function hacerRespaldo() {
  const todo = {};
  Object.keys(TABS).forEach(function (tab) { todo[tab] = leerHoja(tab); });
  const nombre = 'amalaya-respaldo-' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd-HHmm') + '.json';
  const carpeta = DriveApp.getFolderById(
    PropertiesService.getScriptProperties().getProperty('RESPALDOS_ID')
  );
  carpeta.createFile(nombre, JSON.stringify(todo, null, 1), 'application/json');
  return nombre;
}

// ---------------------------------------------------------------------------
//  Editor editorial del portal público (Frente M10 · portal-contenido-v1)
//  - Esquema cerrado de 36 campos (texto plano + URLs/imágenes en lista blanca).
//  - Flujo editorial con regla de dos personas (revisor_id !== autor_id).
//  - Inmutabilidad histórica: filas publicada/restaurada nunca se editan/borran.
// ---------------------------------------------------------------------------
const PORTAL_CONTENIDO_ESQUEMA_V1 = {
  schemaVersion: 1,
  contrato: 'portal-contenido-v1',
  maxPayloadBytes: 16384,
  patronUrlPermitida: /^(\/amalaya-board\/|\.\/|https:\/\/yodesarrollo\.github\.io\/amalaya-board\/)[^\s<>"'\\]*$/,
  patronImagenPermitida: /^(\/amalaya-board\/|\.\/|https:\/\/yodesarrollo\.github\.io\/amalaya-board\/)[a-zA-Z0-9_./-]+\.(webp|jpg|jpeg|png)$/,
  caracteresControlRe: /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/,
  campos: {
    cabecera_subtitulo_titulo: { tipo: 'texto_plano', maxLength: 60, obligatorio: true },
    cabecera_subtitulo_ubicacion: { tipo: 'texto_plano', maxLength: 60, obligatorio: true },
    cabecera_boton_recorrido: { tipo: 'texto_plano', maxLength: 32, obligatorio: true },
    cabecera_boton_acceso: { tipo: 'texto_plano', maxLength: 32, obligatorio: true },
    acceso_eyebrow: { tipo: 'texto_plano', maxLength: 40, obligatorio: true },
    acceso_titulo: { tipo: 'texto_plano', maxLength: 60, obligatorio: true },
    acceso_intro: { tipo: 'texto_plano', maxLength: 180, obligatorio: true },
    acceso_aviso_privacidad: { tipo: 'texto_plano', maxLength: 200, obligatorio: true },
    aviso_demo: { tipo: 'texto_plano', maxLength: 240, obligatorio: true },
    sistema_cabecera_eyebrow: { tipo: 'texto_plano', maxLength: 60, obligatorio: true },
    sistema_cabecera_titulo: { tipo: 'texto_plano', maxLength: 80, obligatorio: true },
    sistema_cabecera_descripcion: { tipo: 'texto_plano', maxLength: 220, obligatorio: true },
    sistema_fecha_revision: { tipo: 'texto_plano', maxLength: 40, obligatorio: true },
    sistema_nota_alcance: { tipo: 'texto_plano', maxLength: 420, obligatorio: true },
    recorrido_kicker: { tipo: 'texto_plano', maxLength: 80, obligatorio: true },
    recorrido_titulo: { tipo: 'texto_plano', maxLength: 80, obligatorio: true },
    recorrido_subtitulo: { tipo: 'texto_plano', maxLength: 200, obligatorio: true },
    recorrido_nota_alcance: { tipo: 'texto_plano', maxLength: 280, obligatorio: true },
    inicio_bienvenida_eyebrow: { tipo: 'texto_plano', maxLength: 60, obligatorio: false },
    inicio_ubicacion_publica: { tipo: 'texto_plano', maxLength: 60, obligatorio: false },
    inicio_hero_kicker: { tipo: 'texto_plano', maxLength: 60, obligatorio: false },
    inicio_hero_titulo: { tipo: 'texto_plano', maxLength: 80, obligatorio: false },
    inicio_hero_descripcion: { tipo: 'texto_plano', maxLength: 240, obligatorio: false },
    inicio_hero_cta_primario: { tipo: 'texto_plano', maxLength: 40, obligatorio: false },
    inicio_hero_cta_secundario: { tipo: 'texto_plano', maxLength: 40, obligatorio: false },
    inicio_hero_tarjeta_etiqueta: { tipo: 'texto_plano', maxLength: 40, obligatorio: false },
    inicio_hero_tarjeta_imagen_url: { tipo: 'imagen_url_permitida', maxLength: 160, obligatorio: false },
    inicio_hero_tarjeta_imagen_alt: { tipo: 'texto_plano', maxLength: 120, obligatorio: false },
    inicio_hero_tarjeta_titulo: { tipo: 'texto_plano', maxLength: 80, obligatorio: false },
    inicio_hero_tarjeta_descargo: { tipo: 'texto_plano', maxLength: 120, obligatorio: false },
    inicio_acceso_nota: { tipo: 'texto_plano', maxLength: 240, obligatorio: false },
    inicio_pie_texto: { tipo: 'texto_plano', maxLength: 100, obligatorio: false },
    tarjetas_destacadas: {
      tipo: 'lista_tarjetas_destacadas',
      maxItems: 4,
      maxLength: 1600,
      obligatorio: true,
      subcampos: {
        id: { tipo: 'texto_plano', maxLength: 24, obligatorio: true },
        eyebrow: { tipo: 'texto_plano', maxLength: 60, obligatorio: true },
        titulo: { tipo: 'texto_plano', maxLength: 60, obligatorio: true },
        descripcion: { tipo: 'texto_plano', maxLength: 180, obligatorio: true },
        url: { tipo: 'url_permitida', maxLength: 160, obligatorio: true },
      },
    },
    enlaces_destacados: {
      tipo: 'lista_enlaces_destacados',
      maxItems: 6,
      maxLength: 1200,
      obligatorio: true,
      subcampos: {
        id: { tipo: 'texto_plano', maxLength: 32, obligatorio: true },
        etiqueta: { tipo: 'texto_plano', maxLength: 60, obligatorio: true },
        url: { tipo: 'url_permitida', maxLength: 160, obligatorio: true },
      },
    },
    ayuda_editorial_mapa: {
      tipo: 'lista_textos_planos',
      maxItems: 8,
      maxLength: 1400,
      itemMaxLength: 180,
      obligatorio: false,
    },
    ayuda_editorial_portal: { tipo: 'texto_plano', maxLength: 200, obligatorio: false },
  },
};

function sha256HexPortal(texto) {
  const s = String(texto === undefined || texto === null ? '' : texto);
  const bytes = (Utilities.Charset && Utilities.Charset.UTF_8)
    ? Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    : Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += ('0' + (bytes[i] & 0xff).toString(16)).slice(-2);
  }
  return hex;
}

function utf8BytesLengthPortal(texto) {
  return Utilities.newBlob(String(texto)).getBytes().length;
}

function limpiarApostrofePortal(v) {
  const s = String(v === undefined || v === null ? '' : v);
  return s.charAt(0) === "'" ? s.slice(1) : s;
}

function esObjetoPlanoPortal(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  if (proto !== null) {
    if (Object.getPrototypeOf(proto) !== null) return false;
    if (!Object.prototype.hasOwnProperty.call(proto, 'hasOwnProperty')) return false;
  }
  if (Object.getOwnPropertySymbols && Object.getOwnPropertySymbols(v).length > 0) return false;
  const propias = Object.getOwnPropertyNames(v);
  for (let i = 0; i < propias.length; i++) {
    const k = propias[i];
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') return false;
  }
  return true;
}

function validarTextoPortal(raw, maxLength, obligatorio, nombreCampo) {
  if (raw === undefined) {
    if (obligatorio) return { ok: false, error: 'Falta el campo obligatorio: ' + nombreCampo + '.' };
    return { ok: true, omitido: true };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'El campo ' + nombreCampo + ' debe ser texto.' };
  }
  if (raw.length > PORTAL_CONTENIDO_ESQUEMA_V1.maxPayloadBytes) {
    return { ok: false, error: 'El campo ' + nombreCampo + ' excede el tamaño máximo.' };
  }
  if (PORTAL_CONTENIDO_ESQUEMA_V1.caracteresControlRe.test(raw)) {
    return { ok: false, error: 'El campo ' + nombreCampo + ' contiene caracteres de control no permitidos.' };
  }
  const s = raw.trim();
  if (obligatorio && s.length < 1) {
    return { ok: false, error: 'El campo obligatorio ' + nombreCampo + ' no puede estar vacío.' };
  }
  if (s.length > maxLength) {
    return { ok: false, error: 'El campo ' + nombreCampo + ' excede ' + maxLength + ' caracteres.' };
  }
  return { ok: true, valor: s };
}

function validarUrlPortal(raw, esImagen, maxLength, obligatorio, nombreCampo) {
  if (raw === undefined) {
    if (obligatorio) return { ok: false, error: 'Falta la URL obligatoria: ' + nombreCampo + '.' };
    return { ok: true, omitido: true };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'La URL ' + nombreCampo + ' debe ser texto.' };
  }
  if (raw.length > PORTAL_CONTENIDO_ESQUEMA_V1.maxPayloadBytes) {
    return { ok: false, error: 'La URL ' + nombreCampo + ' excede el tamaño máximo.' };
  }
  if (PORTAL_CONTENIDO_ESQUEMA_V1.caracteresControlRe.test(raw)) {
    return { ok: false, error: 'La URL ' + nombreCampo + ' contiene caracteres de control no permitidos.' };
  }
  const s = raw.trim();
  if (s.length === 0) {
    if (obligatorio) return { ok: false, error: 'La URL obligatoria ' + nombreCampo + ' no puede estar vacía.' };
    return { ok: true, valor: '' };
  }
  if (s.length > maxLength) {
    return { ok: false, error: 'La URL ' + nombreCampo + ' excede ' + maxLength + ' caracteres.' };
  }
  if (s.indexOf('..') !== -1 || /%2e%2e|%2e\.|\.%2e/i.test(s)) {
    return { ok: false, error: 'La URL ' + nombreCampo + ' contiene secuencias de salto de ruta prohibidas.' };
  }
  const re = esImagen
    ? PORTAL_CONTENIDO_ESQUEMA_V1.patronImagenPermitida
    : PORTAL_CONTENIDO_ESQUEMA_V1.patronUrlPermitida;
  if (!re.test(s)) {
    return { ok: false, error: 'La URL ' + nombreCampo + ' no pertenece a la lista blanca permitida.' };
  }
  return { ok: true, valor: s };
}

function validarYCanonizarContenidoPortal(entrada) {
  if (!esObjetoPlanoPortal(entrada)) {
    return { ok: false, error: 'El contenido del portal debe ser un objeto plano válido.' };
  }
  const campos = PORTAL_CONTENIDO_ESQUEMA_V1.campos;
  const llavesEntrada = Object.getOwnPropertyNames(entrada);
  for (let i = 0; i < llavesEntrada.length; i++) {
    const k = llavesEntrada[i];
    if (!Object.prototype.hasOwnProperty.call(campos, k)) {
      return { ok: false, error: 'Campo no permitido en portal-contenido-v1: ' + k + '.' };
    }
  }

  const canonico = {};
  const llavesEsquema = Object.keys(campos);
  for (let i = 0; i < llavesEsquema.length; i++) {
    const key = llavesEsquema[i];
    const def = campos[key];
    const val = Object.prototype.hasOwnProperty.call(entrada, key) ? entrada[key] : undefined;

    if (def.tipo === 'texto_plano') {
      const res = validarTextoPortal(val, def.maxLength, def.obligatorio, key);
      if (!res.ok) return res;
      if (!res.omitido) canonico[key] = res.valor;
    } else if (def.tipo === 'imagen_url_permitida') {
      const res = validarUrlPortal(val, true, def.maxLength, def.obligatorio, key);
      if (!res.ok) return res;
      if (!res.omitido) canonico[key] = res.valor;
    } else if (def.tipo === 'lista_tarjetas_destacadas' || def.tipo === 'lista_enlaces_destacados') {
      if (val === undefined) {
        if (def.obligatorio) return { ok: false, error: 'Falta el campo obligatorio: ' + key + '.' };
        continue;
      }
      if (!Array.isArray(val)) {
        return { ok: false, error: 'El campo ' + key + ' debe ser una lista.' };
      }
      if (def.obligatorio && val.length < 1) {
        return { ok: false, error: 'El campo obligatorio ' + key + ' debe tener al menos un elemento.' };
      }
      if (val.length > def.maxItems) {
        return { ok: false, error: 'El campo ' + key + ' supera el máximo de ' + def.maxItems + ' elementos.' };
      }
      const subcampos = def.subcampos;
      const subKeys = Object.keys(subcampos);
      const lista = [];
      for (let j = 0; j < val.length; j++) {
        const item = val[j];
        if (!esObjetoPlanoPortal(item)) {
          return { ok: false, error: 'Elemento inválido en ' + key + '[' + j + '].' };
        }
        const itemKeys = Object.getOwnPropertyNames(item);
        for (let m = 0; m < itemKeys.length; m++) {
          const sk = itemKeys[m];
          if (!Object.prototype.hasOwnProperty.call(subcampos, sk)) {
            return { ok: false, error: 'Subcampo no permitido en ' + key + '[' + j + ']: ' + sk + '.' };
          }
        }
        const itemCanon = {};
        for (let sIdx = 0; sIdx < subKeys.length; sIdx++) {
          const subKey = subKeys[sIdx];
          const subDef = subcampos[subKey];
          const subVal = Object.prototype.hasOwnProperty.call(item, subKey) ? item[subKey] : undefined;
          const label = key + '[' + j + '].' + subKey;
          const res = subDef.tipo === 'url_permitida'
            ? validarUrlPortal(subVal, false, subDef.maxLength, subDef.obligatorio, label)
            : validarTextoPortal(subVal, subDef.maxLength, subDef.obligatorio, label);
          if (!res.ok) return res;
          if (!res.omitido) itemCanon[subKey] = res.valor;
        }
        lista.push(itemCanon);
      }
      if (JSON.stringify(lista).length > def.maxLength) {
        return { ok: false, error: 'El campo ' + key + ' excede ' + def.maxLength + ' caracteres serializados.' };
      }
      canonico[key] = lista;
    } else if (def.tipo === 'lista_textos_planos') {
      if (val === undefined) {
        if (def.obligatorio) return { ok: false, error: 'Falta el campo obligatorio: ' + key + '.' };
        continue;
      }
      if (!Array.isArray(val)) {
        return { ok: false, error: 'El campo ' + key + ' debe ser una lista de textos.' };
      }
      if (val.length > def.maxItems) {
        return { ok: false, error: 'El campo ' + key + ' supera el máximo de ' + def.maxItems + ' elementos.' };
      }
      const lista = [];
      for (let j = 0; j < val.length; j++) {
        const res = validarTextoPortal(val[j], def.itemMaxLength, true, key + '[' + j + ']');
        if (!res.ok) return res;
        lista.push(res.valor);
      }
      if (JSON.stringify(lista).length > def.maxLength) {
        return { ok: false, error: 'El campo ' + key + ' excede ' + def.maxLength + ' caracteres serializados.' };
      }
      canonico[key] = lista;
    }
  }

  const json = JSON.stringify(canonico);
  const bytes = utf8BytesLengthPortal(json);
  if (bytes > PORTAL_CONTENIDO_ESQUEMA_V1.maxPayloadBytes) {
    return { ok: false, error: 'El contenido supera el límite de ' + PORTAL_CONTENIDO_ESQUEMA_V1.maxPayloadBytes + ' bytes UTF-8.' };
  }
  return {
    ok: true,
    contenido: canonico,
    json: json,
    sha256: sha256HexPortal(json),
    bytes: bytes,
  };
}

function obtenerHojaSeguro(nombre, yaConCandado) {
  const ss = abrirSheet();
  const hoja = ss.getSheetByName(nombre);
  if (hoja || yaConCandado) return obtenerHoja(nombre);
  const creada = conCandadoCrudo(function () {
    return obtenerHoja(nombre);
  });
  return creada || obtenerHoja(nombre);
}

function leerRevisionesPortal(yaConCandado) {
  obtenerHojaSeguro('Portal_Revisiones', yaConCandado);
  return leerHoja('Portal_Revisiones').map(function (r) {
    return Object.assign({}, r, {
      contenido_json: limpiarApostrofePortal(r.contenido_json),
      contenido_sha256: limpiarApostrofePortal(r.contenido_sha256),
    });
  });
}

function leerFilaPortalPorNumero(hoja, conf, numFila) {
  const vals = hoja.getRange(numFila, 1, 1, conf.headers.length).getValues()[0];
  const obj = {};
  conf.headers.forEach(function (col, i) { obj[col] = normalizarValor(vals[i]); });
  obj.contenido_json = limpiarApostrofePortal(obj.contenido_json);
  obj.contenido_sha256 = limpiarApostrofePortal(obj.contenido_sha256);
  return obj;
}

function serializarFilaPortal(obj) {
  return TABS.Portal_Revisiones.headers.map(function (col) {
    const val = obj[col] === undefined || obj[col] === null ? '' : obj[col];
    if (col === 'version_seq') return String(val);
    return sanitizarValor(String(val));
  });
}

function siguienteVersionSeqPortal(hoja, conf) {
  const ultima = hoja.getLastRow();
  let max = 0;
  if (ultima >= 2) {
    const col = conf.headers.indexOf('version_seq') + 1;
    const vals = hoja.getRange(2, col, ultima - 1, 1).getValues();
    for (let i = 0; i < vals.length; i++) {
      const n = parseInt(String(vals[i][0] || '').trim(), 10);
      if (!isNaN(n) && n > max) max = n;
    }
  }
  return max + 1;
}

function validarIntegridadFilaPortal(fila) {
  const jsonStr = limpiarApostrofePortal(fila.contenido_json);
  const hashGuardado = limpiarApostrofePortal(fila.contenido_sha256);
  if (!jsonStr || !hashGuardado) return { ok: false, error: 'Falta contenido o hash.' };
  let parsed;
  try {
    parsed = JSON.parse(jsonStr);
  } catch (e) {
    return { ok: false, error: 'El JSON almacenado no es válido.' };
  }
  const validacion = validarYCanonizarContenidoPortal(parsed);
  if (!validacion.ok) return validacion;
  if (!comparacionConstante(validacion.sha256, hashGuardado) ||
      !comparacionConstante(sha256HexPortal(jsonStr), hashGuardado)) {
    return { ok: false, error: 'La huella SHA-256 no coincide con el contenido almacenado.' };
  }
  return validacion;
}

function formatearRevisionPortal(r) {
  let contenido = null;
  let contenidoValido = false;
  const v = validarIntegridadFilaPortal(r);
  if (v.ok) {
    contenido = v.contenido;
    contenidoValido = true;
  }
  return {
    id: String(r.id || ''),
    version_seq: Number(r.version_seq) || 0,
    estado: String(r.estado || ''),
    contenido_sha256: String(r.contenido_sha256 || ''),
    autor_id: String(r.autor_id || ''),
    autor_nombre: String(r.autor_nombre || ''),
    creado_en: String(r.creado_en || ''),
    revisor_id: String(r.revisor_id || ''),
    revisor_nombre: String(r.revisor_nombre || ''),
    revisado_en: String(r.revisado_en || ''),
    motivo_revision: String(r.motivo_revision || ''),
    publicado_en: String(r.publicado_en || ''),
    restaurada_de_id: String(r.restaurada_de_id || ''),
    contenido_valido: contenidoValido,
    contenido: contenido,
  };
}

function accPortalContenidoPublico() {
  if (!dentroDeLimite('portal_publico', 120, 300)) {
    return jsonOut({ ok: false, error: 'Muchas consultas; espera un momento.' });
  }
  const filas = leerRevisionesPortal(false);
  let mejor = null;
  let mejorSeq = 0;
  for (let i = 0; i < filas.length; i++) {
    const f = filas[i];
    const estado = String(f.estado || '');
    if (estado !== 'publicada' && estado !== 'restaurada') continue;
    const seq = Number(f.version_seq);
    if (!isFinite(seq) || seq <= 0 || Math.floor(seq) !== seq) continue;
    if (seq >= mejorSeq) {
      mejorSeq = seq;
      mejor = f;
    }
  }
  if (!mejor) {
    return jsonOut({ ok: true, schemaVersion: 1, publicado: false, contenido: null });
  }
  const integridad = validarIntegridadFilaPortal(mejor);
  if (!integridad.ok) {
    return jsonOut({ ok: true, schemaVersion: 1, publicado: false, contenido: null });
  }
  return jsonOut({
    ok: true,
    schemaVersion: 1,
    publicado: true,
    revision_id: String(mejor.id),
    version_seq: mejorSeq,
    publicado_en: String(mejor.publicado_en || ''),
    contenido_sha256: integridad.sha256,
    contenido: integridad.contenido,
  });
}

function accPortalListarRevisiones(usuario, body) {
  if (['admin', 'master', 'editor'].indexOf(usuario.rol) === -1) {
    return jsonOut({ ok: false, error: 'Tu rol no puede consultar revisiones del portal.' });
  }
  const filas = leerRevisionesPortal(false);
  const idObjetivo = body && body.id !== undefined && body.id !== null ? String(body.id).trim() : '';
  if (idObjetivo) {
    for (let i = 0; i < filas.length; i++) {
      if (String(filas[i].id) === idObjetivo) {
        return jsonOut({ ok: true, schemaVersion: 1, revision: formatearRevisionPortal(filas[i]) });
      }
    }
    return jsonOut({ ok: false, error: 'No se encontró la revisión «' + idObjetivo + '».' });
  }
  const lista = filas.map(formatearRevisionPortal).sort(function (a, b) {
    return b.version_seq - a.version_seq;
  });
  return jsonOut({ ok: true, schemaVersion: 1, revisiones: lista });
}

function accPortalGuardarBorrador(usuario, body) {
  if (['admin', 'master', 'editor'].indexOf(usuario.rol) === -1) {
    return jsonOut({ ok: false, error: 'Tu rol no puede guardar borradores del portal.' });
  }
  const validacion = validarYCanonizarContenidoPortal(body && body.contenido);
  if (!validacion.ok) return jsonOut({ ok: false, error: validacion.error });

  const idObjetivo = body && body.id !== undefined && body.id !== null ? String(body.id).trim() : '';

  return conCandado(function () {
    const conf = TABS.Portal_Revisiones;
    const hoja = obtenerHojaSeguro('Portal_Revisiones', true);
    const ahora = new Date().toISOString();

    if (idObjetivo) {
      const numFila = buscarFila(hoja, conf, idObjetivo);
      if (numFila < 0) return { ok: false, error: 'No se encontró la revisión «' + idObjetivo + '».' };
      const prev = leerFilaPortalPorNumero(hoja, conf, numFila);
      const estadoPrevio = String(prev.estado || '');
      if (estadoPrevio === 'publicada' || estadoPrevio === 'restaurada') {
        return { ok: false, error: 'Una revisión ' + estadoPrevio + ' es inmutable y no se puede editar.' };
      }
      if (['borrador', 'en_revision', 'aprobada', 'rechazada'].indexOf(estadoPrevio) === -1) {
        return { ok: false, error: 'Estado no editable: ' + estadoPrevio + '.' };
      }

      const seq = Number(prev.version_seq) || 1;
      const actualizada = {
        id: idObjetivo,
        version_seq: String(seq),
        estado: 'borrador',
        contenido_json: validacion.json,
        contenido_sha256: validacion.sha256,
        autor_id: String(usuario.id),
        autor_nombre: String(usuario.nombre || usuario.id),
        creado_en: ahora,
        revisor_id: '',
        revisor_nombre: '',
        revisado_en: '',
        motivo_revision: '',
        publicado_en: '',
        restaurada_de_id: '',
      };
      hoja.getRange(numFila, 1, 1, conf.headers.length).setValues([serializarFilaPortal(actualizada)]);
      const cambios = [['contenido_sha256', prev.contenido_sha256, validacion.sha256]];
      if (estadoPrevio !== 'borrador') cambios.push(['estado', estadoPrevio, 'borrador']);
      anotarHistorial(usuario, 'Portal_Revisiones', idObjetivo, cambios);
      subirVersion();
      return {
        ok: true,
        schemaVersion: 1,
        revision: Object.assign({}, actualizada, { version_seq: seq, contenido_valido: true, contenido: validacion.contenido }),
      };
    }

    const nuevoId = conf.prefix + siguienteNumero(hoja, conf);
    const seq = siguienteVersionSeqPortal(hoja, conf);
    const nueva = {
      id: nuevoId,
      version_seq: String(seq),
      estado: 'borrador',
      contenido_json: validacion.json,
      contenido_sha256: validacion.sha256,
      autor_id: String(usuario.id),
      autor_nombre: String(usuario.nombre || usuario.id),
      creado_en: ahora,
      revisor_id: '',
      revisor_nombre: '',
      revisado_en: '',
      motivo_revision: '',
      publicado_en: '',
      restaurada_de_id: '',
    };
    hoja.appendRow(serializarFilaPortal(nueva));
    anotarHistorial(usuario, 'Portal_Revisiones', nuevoId, [['(borrador nuevo)', '', 'v' + seq + ' · ' + validacion.sha256.slice(0, 12)]]);
    subirVersion();
    return {
      ok: true,
      schemaVersion: 1,
      revision: Object.assign({}, nueva, { version_seq: seq, contenido_valido: true, contenido: validacion.contenido }),
    };
  });
}

function accPortalEnviarRevision(usuario, body) {
  if (['admin', 'master', 'editor'].indexOf(usuario.rol) === -1) {
    return jsonOut({ ok: false, error: 'Tu rol no puede enviar borradores a revisión.' });
  }
  const id = String((body && body.id) || '').trim();
  const sha = String((body && body.contenido_sha256) || '').trim();
  if (!id || !sha) {
    return jsonOut({ ok: false, error: 'Falta el id o contenido_sha256 de la revisión.' });
  }
  return conCandado(function () {
    const conf = TABS.Portal_Revisiones;
    const hoja = obtenerHojaSeguro('Portal_Revisiones', true);
    const numFila = buscarFila(hoja, conf, id);
    if (numFila < 0) return { ok: false, error: 'No se encontró la revisión «' + id + '».' };
    const fila = leerFilaPortalPorNumero(hoja, conf, numFila);
    if (String(fila.estado) !== 'borrador') {
      return { ok: false, error: 'Solo un borrador puede enviarse a revisión (estado actual: ' + fila.estado + ').' };
    }
    if (!comparacionConstante(sha, fila.contenido_sha256)) {
      return { ok: false, conflicto: true, error: 'El borrador cambió; recarga antes de enviar a revisión.' };
    }
    const integridad = validarIntegridadFilaPortal(fila);
    if (!integridad.ok) {
      return { ok: false, error: integridad.error || 'El borrador no es íntegro.' };
    }
    hoja.getRange(numFila, conf.headers.indexOf('estado') + 1).setValue('en_revision');
    anotarHistorial(usuario, 'Portal_Revisiones', id, [['estado', 'borrador', 'en_revision']]);
    subirVersion();
    return {
      ok: true,
      schemaVersion: 1,
      revision: {
        id: id,
        version_seq: Number(fila.version_seq) || 0,
        estado: 'en_revision',
        contenido_sha256: fila.contenido_sha256,
      },
    };
  });
}

function validarMotivoPortal(body, obligatorio) {
  const raw = body && body.motivo_revision !== undefined ? body.motivo_revision : (body && body.motivo);
  const str = raw === undefined || raw === null ? '' : String(raw);
  if (PORTAL_CONTENIDO_ESQUEMA_V1.caracteresControlRe.test(str)) {
    return { ok: false, error: 'El motivo contiene caracteres de control no permitidos.' };
  }
  const motivo = str.trim();
  if (obligatorio && motivo.length < 5) {
    return { ok: false, error: 'El motivo de rechazo debe tener entre 5 y 300 caracteres.' };
  }
  if (motivo.length > 300) {
    return { ok: false, error: 'El motivo no puede exceder 300 caracteres.' };
  }
  return { ok: true, motivo: motivo };
}

function accPortalAprobar(usuario, body) {
  if (['admin', 'master'].indexOf(usuario.rol) === -1) {
    return jsonOut({ ok: false, error: 'Solo admin o máster pueden aprobar revisiones.' });
  }
  const id = String((body && body.id) || '').trim();
  const sha = String((body && body.contenido_sha256) || '').trim();
  if (!id || !sha) {
    return jsonOut({ ok: false, error: 'Falta el id o contenido_sha256 para aprobar.' });
  }
  const resMotivo = validarMotivoPortal(body, false);
  if (!resMotivo.ok) return jsonOut({ ok: false, error: resMotivo.error });
  const motivo = resMotivo.motivo;

  return conCandado(function () {
    const conf = TABS.Portal_Revisiones;
    const hoja = obtenerHojaSeguro('Portal_Revisiones', true);
    const numFila = buscarFila(hoja, conf, id);
    if (numFila < 0) return { ok: false, error: 'No se encontró la revisión «' + id + '».' };
    const fila = leerFilaPortalPorNumero(hoja, conf, numFila);
    if (String(fila.estado) !== 'en_revision') {
      return { ok: false, error: 'Solo se puede aprobar una revisión en estado en_revision.' };
    }
    if (String(usuario.id) === String(fila.autor_id)) {
      return { ok: false, error: 'Regla de dos personas: no puedes aprobar tu propio borrador.' };
    }
    if (!comparacionConstante(sha, fila.contenido_sha256)) {
      return { ok: false, conflicto: true, error: 'El contenido cambió (contenido_sha256 no coincide); recarga antes de aprobar.' };
    }
    const integridad = validarIntegridadFilaPortal(fila);
    if (!integridad.ok) {
      return { ok: false, error: integridad.error || 'La revisión no cumple el esquema.' };
    }

    const ahora = new Date().toISOString();
    const revisorNombre = String(usuario.nombre || usuario.id);
    const actualizada = Object.assign({}, fila, {
      estado: 'aprobada',
      revisor_id: String(usuario.id),
      revisor_nombre: revisorNombre,
      revisado_en: ahora,
      motivo_revision: motivo,
    });
    hoja.getRange(numFila, 1, 1, conf.headers.length).setValues([serializarFilaPortal(actualizada)]);
    const cambios = [
      ['estado', 'en_revision', 'aprobada'],
      ['revisor_id', '', String(usuario.id)],
    ];
    if (motivo) cambios.push(['motivo_revision', '', motivo]);
    anotarHistorial(usuario, 'Portal_Revisiones', id, cambios);
    subirVersion();
    return {
      ok: true,
      schemaVersion: 1,
      revision: {
        id: id,
        version_seq: Number(fila.version_seq) || 0,
        estado: 'aprobada',
        contenido_sha256: fila.contenido_sha256,
        autor_id: String(fila.autor_id),
        autor_nombre: String(fila.autor_nombre),
        revisor_id: String(usuario.id),
        revisor_nombre: revisorNombre,
        revisado_en: ahora,
        motivo_revision: motivo,
      },
    };
  });
}

function accPortalRechazar(usuario, body) {
  if (['admin', 'master'].indexOf(usuario.rol) === -1) {
    return jsonOut({ ok: false, error: 'Solo admin o máster pueden rechazar revisiones.' });
  }
  const id = String((body && body.id) || '').trim();
  if (!id) {
    return jsonOut({ ok: false, error: 'Falta el id de la revisión a rechazar.' });
  }
  const resMotivo = validarMotivoPortal(body, true);
  if (!resMotivo.ok) return jsonOut({ ok: false, error: resMotivo.error });
  const motivo = resMotivo.motivo;
  const shaOpcional = body && body.contenido_sha256 !== undefined && body.contenido_sha256 !== null
    ? String(body.contenido_sha256).trim()
    : '';

  return conCandado(function () {
    const conf = TABS.Portal_Revisiones;
    const hoja = obtenerHojaSeguro('Portal_Revisiones', true);
    const numFila = buscarFila(hoja, conf, id);
    if (numFila < 0) return { ok: false, error: 'No se encontró la revisión «' + id + '».' };
    const fila = leerFilaPortalPorNumero(hoja, conf, numFila);
    if (String(fila.estado) !== 'en_revision') {
      return { ok: false, error: 'Solo se puede rechazar una revisión en estado en_revision.' };
    }
    if (String(usuario.id) === String(fila.autor_id)) {
      return { ok: false, error: 'Regla de dos personas: no puedes rechazar tu propio borrador.' };
    }
    if (shaOpcional && !comparacionConstante(shaOpcional, fila.contenido_sha256)) {
      return { ok: false, conflicto: true, error: 'El contenido cambió (contenido_sha256 no coincide); recarga antes de rechazar.' };
    }

    const ahora = new Date().toISOString();
    const revisorNombre = String(usuario.nombre || usuario.id);
    const actualizada = Object.assign({}, fila, {
      estado: 'rechazada',
      revisor_id: String(usuario.id),
      revisor_nombre: revisorNombre,
      revisado_en: ahora,
      motivo_revision: motivo,
    });
    hoja.getRange(numFila, 1, 1, conf.headers.length).setValues([serializarFilaPortal(actualizada)]);
    anotarHistorial(usuario, 'Portal_Revisiones', id, [
      ['estado', 'en_revision', 'rechazada'],
      ['motivo_revision', '', motivo],
    ]);
    subirVersion();
    return {
      ok: true,
      schemaVersion: 1,
      revision: {
        id: id,
        version_seq: Number(fila.version_seq) || 0,
        estado: 'rechazada',
        contenido_sha256: fila.contenido_sha256,
        autor_id: String(fila.autor_id),
        autor_nombre: String(fila.autor_nombre),
        revisor_id: String(usuario.id),
        revisor_nombre: revisorNombre,
        revisado_en: ahora,
        motivo_revision: motivo,
      },
    };
  });
}

function accPortalPublicar(usuario, body) {
  if (['admin', 'master'].indexOf(usuario.rol) === -1) {
    return jsonOut({ ok: false, error: 'Solo admin o máster pueden publicar cambios del portal.' });
  }
  const id = String((body && body.id) || '').trim();
  const sha = String((body && body.contenido_sha256) || '').trim();
  if (!id || !sha) {
    return jsonOut({ ok: false, error: 'Falta el id o contenido_sha256 para publicar.' });
  }

  return conCandado(function () {
    const conf = TABS.Portal_Revisiones;
    const hoja = obtenerHojaSeguro('Portal_Revisiones', true);
    const numFila = buscarFila(hoja, conf, id);
    if (numFila < 0) return { ok: false, error: 'No se encontró la revisión «' + id + '».' };
    const fila = leerFilaPortalPorNumero(hoja, conf, numFila);
    if (String(fila.estado) !== 'aprobada') {
      return { ok: false, error: 'Solo se puede publicar una revisión aprobada (estado actual: ' + fila.estado + ').' };
    }
    if (!String(fila.revisor_id || '') || String(fila.revisor_id) === String(fila.autor_id)) {
      return { ok: false, error: 'La revisión no cuenta con aprobación válida de una segunda persona.' };
    }
    if (!comparacionConstante(sha, fila.contenido_sha256)) {
      return { ok: false, conflicto: true, error: 'El contenido cambió (contenido_sha256 no coincide); recarga antes de publicar.' };
    }
    const integridad = validarIntegridadFilaPortal(fila);
    if (!integridad.ok) {
      return { ok: false, error: integridad.error || 'La revisión no cumple el esquema.' };
    }

    const ahora = new Date().toISOString();
    const actualizada = Object.assign({}, fila, {
      estado: 'publicada',
      publicado_en: ahora,
    });
    hoja.getRange(numFila, 1, 1, conf.headers.length).setValues([serializarFilaPortal(actualizada)]);
    anotarHistorial(usuario, 'Portal_Revisiones', id, [
      ['estado', 'aprobada', 'publicada'],
      ['publicado_en', '', ahora],
    ]);
    const v = subirVersion();
    return {
      ok: true,
      schemaVersion: 1,
      v: v,
      revision: {
        id: id,
        version_seq: Number(fila.version_seq) || 0,
        estado: 'publicada',
        contenido_sha256: integridad.sha256,
        publicado_en: ahora,
        contenido: integridad.contenido,
      },
    };
  });
}

function accPortalRestaurar(usuario, body) {
  if (['admin', 'master'].indexOf(usuario.rol) === -1) {
    return jsonOut({ ok: false, error: 'Solo admin o máster pueden restaurar versiones del portal.' });
  }
  const origenId = String((body && (body.id || body.origen_id || body.restaurada_de_id)) || '').trim();
  if (!origenId) {
    return jsonOut({ ok: false, error: 'Falta el id de la versión a restaurar.' });
  }
  const resMotivo = validarMotivoPortal(body, false);
  if (!resMotivo.ok) return jsonOut({ ok: false, error: resMotivo.error });
  const motivo = resMotivo.motivo;

  return conCandado(function () {
    const conf = TABS.Portal_Revisiones;
    const hoja = obtenerHojaSeguro('Portal_Revisiones', true);
    const numFila = buscarFila(hoja, conf, origenId);
    if (numFila < 0) return { ok: false, error: 'No se encontró la revisión origen «' + origenId + '».' };
    const origen = leerFilaPortalPorNumero(hoja, conf, numFila);
    const estadoOrigen = String(origen.estado || '');
    if (estadoOrigen !== 'publicada' && estadoOrigen !== 'restaurada') {
      return { ok: false, error: 'Solo se pueden restaurar versiones publicadas o restauradas (estado actual: ' + estadoOrigen + ').' };
    }
    const integridad = validarIntegridadFilaPortal(origen);
    if (!integridad.ok) {
      return { ok: false, error: integridad.error || 'La versión origen falló la verificación de integridad.' };
    }

    const ahora = new Date().toISOString();
    const nuevoId = conf.prefix + siguienteNumero(hoja, conf);
    const seq = siguienteVersionSeqPortal(hoja, conf);
    const revisorNombre = String(usuario.nombre || usuario.id);
    const nueva = {
      id: nuevoId,
      version_seq: String(seq),
      estado: 'restaurada',
      contenido_json: integridad.json,
      contenido_sha256: integridad.sha256,
      autor_id: String(origen.autor_id || ''),
      autor_nombre: String(origen.autor_nombre || ''),
      creado_en: ahora,
      revisor_id: String(usuario.id),
      revisor_nombre: revisorNombre,
      revisado_en: ahora,
      motivo_revision: motivo,
      publicado_en: ahora,
      restaurada_de_id: origenId,
    };
    hoja.appendRow(serializarFilaPortal(nueva));
    anotarHistorial(usuario, 'Portal_Revisiones', nuevoId, [
      ['(restauración)', origenId, 'v' + seq + ' · ' + integridad.sha256.slice(0, 12)],
    ]);
    const v = subirVersion();
    return {
      ok: true,
      schemaVersion: 1,
      v: v,
      revision: Object.assign({}, nueva, { version_seq: seq, contenido_valido: true, contenido: integridad.contenido }),
    };
  });
}

// ---------------------------------------------------------------------------
//  Predios — Padrón confidencial de negociación de tierra y suelo (P1-1)
//  - Acceso EXCLUSIVO para roles admin y master (fail-closed en servidor).
//  - Fuera de PESTANAS_POR_ROL y ESCRITURA_POR_ROL (no viaja en getAll ni se
//    edita vía guardar/crear/borrar genéricos ni se filtra en Historial).
// ---------------------------------------------------------------------------
const ESTATUS_PREDIOS_VALIDOS = ['sin_contacto', 'negociando', 'carta_intencion', 'aportado_pac', 'descartado'];
const PREDIOS_CAMPOS_TEXTO = {
  edificio_id: 60,
  alias: 160,
  frente_calle: 200,
  contacto_ref: 200,
  esquema_propuesto: 120,
  notas: 2000,
};
const PREDIOS_CAMPOS_NUM = ['m2_terreno', 'precio_pedido', 'valor_banqueta_m2', 'valor_residual_max'];

function tienePermisoPredios(usuario) {
  return Boolean(usuario && (usuario.rol === 'admin' || usuario.rol === 'master'));
}

function obtenerHojaPredios(yaConCandado) {
  return obtenerHojaSeguro('Predios', yaConCandado);
}

function limpiarApostrofeFormulaPredio(v) {
  const s = String(v === undefined || v === null ? '' : v);
  if (s.charAt(0) === "'" && /^[=+\-@\t\r]/.test(s.slice(1))) return s.slice(1);
  return s;
}

function formatearFilaPredio(fila) {
  const obj = {};
  TABS.Predios.headers.forEach(function (col) {
    obj[col] = limpiarApostrofeFormulaPredio(fila[col]);
  });
  return obj;
}

function validarCuadraPredio(raw) {
  if (raw === undefined) return { ok: true, omitido: true };
  if (raw === null) return { ok: true, valor: '' };
  if (typeof raw !== 'string' && typeof raw !== 'number') {
    return { ok: false, error: 'La cuadra debe ser texto C01..C33 o vacía.' };
  }
  const s = String(raw).trim();
  if (!s) return { ok: true, valor: '' };
  const m = /^c(0[1-9]|[12][0-9]|3[0-3])$/i.exec(s);
  if (!m) {
    return { ok: false, error: 'La cuadra debe estar entre C01 y C33 (o vacía).' };
  }
  return { ok: true, valor: 'C' + m[1] };
}

function validarEstatusPredio(raw) {
  if (raw === undefined) return { ok: true, omitido: true };
  if (raw === null || raw === '') return { ok: true, valor: 'sin_contacto' };
  if (typeof raw !== 'string') {
    return { ok: false, error: 'El estatus de negociación debe ser texto.' };
  }
  const s = raw.trim().toLowerCase();
  if (!s) return { ok: true, valor: 'sin_contacto' };
  if (ESTATUS_PREDIOS_VALIDOS.indexOf(s) === -1) {
    return { ok: false, error: 'Estatus de negociación inválido.' };
  }
  return { ok: true, valor: s };
}

function validarNumeroPredio(raw, nombreCampo) {
  if (raw === undefined) return { ok: true, omitido: true };
  if (raw === null || raw === '') return { ok: true, valor: '' };
  if (typeof raw !== 'number' && typeof raw !== 'string') {
    return { ok: false, error: 'El campo ' + nombreCampo + ' debe ser numérico.' };
  }
  const s = String(raw).trim();
  if (!s) return { ok: true, valor: '' };
  const n = Number(s);
  if (!isFinite(n) || n < 0) {
    return { ok: false, error: 'El campo ' + nombreCampo + ' debe ser un número mayor o igual a 0.' };
  }
  return { ok: true, valor: String(n) };
}

function validarTextoPredio(raw, maxLen, nombreCampo) {
  if (raw === undefined) return { ok: true, omitido: true };
  if (raw === null) return { ok: true, valor: '' };
  if (typeof raw !== 'string' && typeof raw !== 'number') {
    return { ok: false, error: 'El campo ' + nombreCampo + ' debe ser texto.' };
  }
  const str = String(raw);
  if (PORTAL_CONTENIDO_ESQUEMA_V1.caracteresControlRe.test(str)) {
    return { ok: false, error: 'El campo ' + nombreCampo + ' contiene caracteres de control no permitidos.' };
  }
  const s = str.trim();
  if (s.length > maxLen) {
    return { ok: false, error: 'El campo ' + nombreCampo + ' excede ' + maxLen + ' caracteres.' };
  }
  return { ok: true, valor: s };
}

function accListarPredios(usuario, body) {
  if (!tienePermisoPredios(usuario)) {
    return jsonOut({ ok: false, error: 'Permiso denegado: solo Administración o Máster pueden ver Predios.' });
  }
  obtenerHojaPredios(false);
  const filas = leerHoja('Predios').map(formatearFilaPredio);
  return jsonOut({ ok: true, filas: filas, v: versionActual() });
}

function accGuardarPredio(usuario, body) {
  if (!tienePermisoPredios(usuario)) {
    return jsonOut({ ok: false, error: 'Permiso denegado: solo Administración o Máster pueden guardar Predios.' });
  }
  const crudo = body && (body.predio !== undefined ? body.predio : (body.fila !== undefined ? body.fila : body));
  if (!esObjetoPlanoPortal(crudo)) {
    return jsonOut({ ok: false, error: 'El predio debe enviarse como un objeto válido.' });
  }

  const idObjetivo = crudo.id !== undefined && crudo.id !== null ? String(crudo.id).trim() : '';

  const cuadraRes = validarCuadraPredio(Object.prototype.hasOwnProperty.call(crudo, 'cuadra_id') ? crudo.cuadra_id : undefined);
  if (!cuadraRes.ok) return jsonOut({ ok: false, error: cuadraRes.error });

  const estatusRes = validarEstatusPredio(Object.prototype.hasOwnProperty.call(crudo, 'estatus_negociacion') ? crudo.estatus_negociacion : undefined);
  if (!estatusRes.ok) return jsonOut({ ok: false, error: estatusRes.error });

  const nums = {};
  for (let i = 0; i < PREDIOS_CAMPOS_NUM.length; i++) {
    const k = PREDIOS_CAMPOS_NUM[i];
    const r = validarNumeroPredio(Object.prototype.hasOwnProperty.call(crudo, k) ? crudo[k] : undefined, k);
    if (!r.ok) return jsonOut({ ok: false, error: r.error });
    nums[k] = r;
  }

  const textos = {};
  const textoKeys = Object.keys(PREDIOS_CAMPOS_TEXTO);
  for (let i = 0; i < textoKeys.length; i++) {
    const k = textoKeys[i];
    const r = validarTextoPredio(Object.prototype.hasOwnProperty.call(crudo, k) ? crudo[k] : undefined, PREDIOS_CAMPOS_TEXTO[k], k);
    if (!r.ok) return jsonOut({ ok: false, error: r.error });
    textos[k] = r;
  }

  return conCandado(function () {
    const conf = TABS.Predios;
    const hoja = obtenerHojaPredios(true);
    const ahora = new Date().toISOString();
    const actor = String(usuario.nombre || usuario.id || '');

    let numFila = -1;
    let previa = {};
    let idFinal = idObjetivo;

    if (idObjetivo) {
      numFila = buscarFila(hoja, conf, idObjetivo);
      if (numFila < 0) {
        return { ok: false, error: 'No se encontró el predio «' + idObjetivo + '».' };
      }
      const vals = hoja.getRange(numFila, 1, 1, conf.headers.length).getValues()[0];
      conf.headers.forEach(function (col, i) { previa[col] = limpiarApostrofeFormulaPredio(vals[i]); });
    } else {
      idFinal = conf.prefix + siguienteNumero(hoja, conf);
    }

    const nuevo = {
      id: idFinal,
      cuadra_id: !cuadraRes.omitido ? cuadraRes.valor : (previa.cuadra_id || ''),
      edificio_id: !textos.edificio_id.omitido ? textos.edificio_id.valor : (previa.edificio_id || ''),
      alias: !textos.alias.omitido ? textos.alias.valor : (previa.alias || ''),
      frente_calle: !textos.frente_calle.omitido ? textos.frente_calle.valor : (previa.frente_calle || ''),
      m2_terreno: !nums.m2_terreno.omitido ? nums.m2_terreno.valor : (previa.m2_terreno || ''),
      contacto_ref: !textos.contacto_ref.omitido ? textos.contacto_ref.valor : (previa.contacto_ref || ''),
      estatus_negociacion: !estatusRes.omitido ? estatusRes.valor : (previa.estatus_negociacion || 'sin_contacto'),
      precio_pedido: !nums.precio_pedido.omitido ? nums.precio_pedido.valor : (previa.precio_pedido || ''),
      valor_banqueta_m2: !nums.valor_banqueta_m2.omitido ? nums.valor_banqueta_m2.valor : (previa.valor_banqueta_m2 || ''),
      valor_residual_max: !nums.valor_residual_max.omitido ? nums.valor_residual_max.valor : (previa.valor_residual_max || ''),
      esquema_propuesto: !textos.esquema_propuesto.omitido ? textos.esquema_propuesto.valor : (previa.esquema_propuesto || ''),
      notas: !textos.notas.omitido ? textos.notas.valor : (previa.notas || ''),
      actualizado_por: actor,
      actualizado_en: ahora,
    };

    const filaSerializada = conf.headers.map(function (col) {
      return col === 'id' ? nuevo.id : sanitizarValor(nuevo[col]);
    });

    if (numFila > 0) {
      hoja.getRange(numFila, 1, 1, conf.headers.length).setValues([filaSerializada]);
    } else {
      hoja.appendRow(filaSerializada);
    }

    const v = subirVersion();
    return { ok: true, predio: nuevo, fila: nuevo, v: v };
  });
}

function accEliminarPredio(usuario, body) {
  if (!tienePermisoPredios(usuario)) {
    return jsonOut({ ok: false, error: 'Permiso denegado: solo Administración o Máster pueden eliminar Predios.' });
  }
  if (!dentroDeLimite('borrar_predio_' + usuario.id, 25, 3600)) {
    return jsonOut({ ok: false, error: 'Demasiados borrados seguidos; espera una hora o pide ayuda a una cuenta maestra.' });
  }
  const id = String((body && (body.id || body.key)) || '').trim();
  if (!id) {
    return jsonOut({ ok: false, error: 'Falta el identificador del predio.' });
  }

  return conCandado(function () {
    const conf = TABS.Predios;
    const hoja = obtenerHojaPredios(true);
    const numFila = buscarFila(hoja, conf, id);
    if (numFila < 0) {
      return { ok: false, error: 'No se encontró el predio «' + id + '».' };
    }
    hoja.deleteRow(numFila);
    return { ok: true, id: id, v: subirVersion() };
  });
}

// ---------------------------------------------------------------------------
//  Observatorio — Registro compartido de publicaciones territoriales (B2)
//  - Lectura (listarObservatorio): admin, master, editor y visor.
//  - Escritura (guardarObservatorio): admin, master y editor (upsert idempotente).
//  - Fuera de PESTANAS_POR_ROL y ESCRITURA_POR_ROL; nunca viaja por getAll ni
//    se expone su traza de Historial al rol visor.
// ---------------------------------------------------------------------------
const OBSERVATORIO_MAX_PAYLOAD_BYTES = 32768;

function tienePermisoLecturaObservatorio(usuario) {
  return Boolean(usuario && ['admin', 'master', 'editor', 'visor'].indexOf(usuario.rol) !== -1);
}

function tienePermisoEscrituraObservatorio(usuario) {
  return Boolean(usuario && ['admin', 'master', 'editor'].indexOf(usuario.rol) !== -1);
}

function limpiarApostrofeObservatorio(v) {
  const s = String(v === undefined || v === null ? '' : v);
  if (s.charAt(0) === "'" && /^[=+\-@\t\r{[]/.test(s.slice(1))) return s.slice(1);
  return s;
}

function canonizarUrlObservatorio(raw) {
  if (typeof raw !== 'string') return '';
  if (PORTAL_CONTENIDO_ESQUEMA_V1.caracteresControlRe.test(raw)) return '';
  const s = raw.trim();
  if (!s || s.length > 2048 || /\s/.test(s)) return '';
  const m = /^(https?):\/\/([^/?#]+)(\/[^?#]*)?(\?[^#]*)?(#.*)?$/i.exec(s);
  if (!m) return '';
  const scheme = m[1].toLowerCase();
  const authority = m[2];
  if (!authority || authority.indexOf('@') !== -1 || /[<>"'\\]/.test(authority)) return '';
  const authMatch = /^([a-z0-9.-]+)(?::(\d{1,5}))?$/i.exec(authority);
  if (!authMatch) return '';
  const host = authMatch[1].toLowerCase();
  if (!host || host.charAt(0) === '.' || host.charAt(host.length - 1) === '.' || host.indexOf('..') !== -1) return '';
  if (host !== 'localhost' && host.indexOf('.') === -1) return '';
  const port = authMatch[2] || '';
  if (port) {
    const portNum = Number(port);
    if (!isFinite(portNum) || portNum < 1 || portNum > 65535) return '';
  }
  let hostOut = host;
  if (port && !((scheme === 'http' && port === '80') || (scheme === 'https' && port === '443'))) {
    hostOut += ':' + String(Number(port));
  }
  const path = m[3] || '/';
  let queryOut = '';
  if (m[4] && m[4].length > 1) {
    const parts = m[4].slice(1).split('&');
    const kept = [];
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (!part) continue;
      const eq = part.indexOf('=');
      const rawKey = eq >= 0 ? part.slice(0, eq) : part;
      let keyDecoded = rawKey;
      try { keyDecoded = decodeURIComponent(rawKey.replace(/\+/g, ' ')); } catch (e) { keyDecoded = rawKey; }
      if (keyDecoded.indexOf('utm_') === 0 || keyDecoded === 'fbclid' || keyDecoded === 'gclid' || keyDecoded === 'outputType') {
        continue;
      }
      kept.push(part);
    }
    if (kept.length > 0) queryOut = '?' + kept.join('&');
  }
  const href = scheme + '://' + hostOut + path + queryOut;
  return href.replace(/\/$/, '');
}

function neutralizarCamposObservatorio(val) {
  if (typeof val === 'string') {
    return /^[=+\-@\t\r]/.test(val) ? "'" + val : val;
  }
  if (Array.isArray(val)) {
    const arr = [];
    for (let i = 0; i < val.length; i++) {
      arr.push(neutralizarCamposObservatorio(val[i]));
    }
    return arr;
  }
  if (val && typeof val === 'object') {
    const out = {};
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (val[k] === undefined) continue;
      const cleanKey = /^[=+\-@\t\r]/.test(k) ? "'" + k : k;
      out[cleanKey] = neutralizarCamposObservatorio(val[k]);
    }
    return out;
  }
  return val;
}

function validarObjetoObservatorioProfundo(val, profundidad) {
  if (profundidad > 12) return { ok: false, error: 'El JSON del Observatorio excede la profundidad permitida.' };
  if (val === undefined || val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    if (typeof val === 'number' && !isFinite(val)) {
      return { ok: false, error: 'El JSON contiene números no válidos.' };
    }
    return { ok: true };
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      const r = validarObjetoObservatorioProfundo(val[i], profundidad + 1);
      if (!r.ok) return r;
    }
    return { ok: true };
  }
  if (esObjetoPlanoPortal(val)) {
    const keys = Object.getOwnPropertyNames(val);
    for (let i = 0; i < keys.length; i++) {
      const r = validarObjetoObservatorioProfundo(val[keys[i]], profundidad + 1);
      if (!r.ok) return r;
    }
    return { ok: true };
  }
  return { ok: false, error: 'El JSON contiene valores u objetos no permitidos.' };
}

function formatearFilaObservatorio(fila) {
  const id = String(limpiarApostrofeObservatorio(fila.id) || '').trim();
  const urlCanonica = String(limpiarApostrofeObservatorio(fila.url_canonica) || '').trim();
  const payloadStr = String(limpiarApostrofeObservatorio(fila.payload_json) || '').trim();
  const actualizadoPor = String(limpiarApostrofeObservatorio(fila.actualizado_por) || '').trim();
  const actualizadoEn = String(limpiarApostrofeObservatorio(fila.actualizado_en) || '').trim();
  let payload = null;
  if (payloadStr) {
    try {
      const parsed = JSON.parse(payloadStr);
      if (esObjetoPlanoPortal(parsed)) payload = parsed;
    } catch (e) {
      payload = null;
    }
  }
  return {
    id: id,
    url_canonica: urlCanonica,
    payload_json: payloadStr,
    payload: payload,
    actualizado_por: actualizadoPor,
    actualizado_en: actualizadoEn,
  };
}

function buscarFilaObservatorioPorUrl(hoja, conf, urlCanonica) {
  const colUrl = conf.headers.indexOf('url_canonica');
  if (colUrl < 0) return -1;
  const ultima = hoja.getLastRow();
  if (ultima < 2) return -1;
  const valores = hoja.getRange(2, colUrl + 1, ultima - 1, 1).getValues();
  for (let i = 0; i < valores.length; i++) {
    const raw = String(limpiarApostrofeObservatorio(valores[i][0]) || '').trim();
    if (!raw) continue;
    if (raw === urlCanonica || canonizarUrlObservatorio(raw) === urlCanonica) return i + 2;
  }
  return -1;
}

function accListarObservatorio(usuario) {
  if (!tienePermisoLecturaObservatorio(usuario)) {
    return jsonOut({ ok: false, error: 'Tu rol no puede consultar el Observatorio.' });
  }
  obtenerHojaSeguro('Observatorio', false);
  const items = leerHoja('Observatorio').map(formatearFilaObservatorio);
  return jsonOut({
    ok: true,
    items: items,
    total: items.length,
    v: versionActual(),
  });
}

function accGuardarObservatorio(usuario, body) {
  if (!tienePermisoEscrituraObservatorio(usuario)) {
    return jsonOut({ ok: false, error: 'Permiso denegado: tu rol no puede editar el Observatorio.' });
  }
  const tieneEnvoltorio = Boolean(
    body && (
      body.entrada !== undefined ||
      body.publicacion !== undefined ||
      body.item !== undefined ||
      body.registro !== undefined
    )
  );
  const crudo = tieneEnvoltorio
    ? (body.entrada !== undefined ? body.entrada :
      (body.publicacion !== undefined ? body.publicacion :
      (body.item !== undefined ? body.item : body.registro)))
    : body;

  if (!esObjetoPlanoPortal(crudo)) {
    return jsonOut({ ok: false, error: 'La entrada del Observatorio debe ser un objeto válido.' });
  }

  let payloadBase = null;
  if (Object.prototype.hasOwnProperty.call(crudo, 'payload_json') && crudo.payload_json !== undefined) {
    if (typeof crudo.payload_json === 'string') {
      if (utf8BytesLengthPortal(crudo.payload_json) > OBSERVATORIO_MAX_PAYLOAD_BYTES) {
        return jsonOut({ ok: false, error: 'payload_json excede el límite máximo de ' + OBSERVATORIO_MAX_PAYLOAD_BYTES + ' bytes.' });
      }
      if (!crudo.payload_json.trim()) {
        return jsonOut({ ok: false, error: 'payload_json no puede estar vacío.' });
      }
      let parsed;
      try {
        parsed = JSON.parse(crudo.payload_json);
      } catch (e) {
        return jsonOut({ ok: false, error: 'payload_json debe ser un JSON válido.' });
      }
      if (!esObjetoPlanoPortal(parsed)) {
        return jsonOut({ ok: false, error: 'payload_json debe representar un objeto JSON válido.' });
      }
      payloadBase = parsed;
    } else if (esObjetoPlanoPortal(crudo.payload_json)) {
      payloadBase = crudo.payload_json;
    } else {
      return jsonOut({ ok: false, error: 'payload_json debe ser una cadena o un objeto JSON válido.' });
    }
  } else if (Object.prototype.hasOwnProperty.call(crudo, 'payload') && crudo.payload !== undefined) {
    if (!esObjetoPlanoPortal(crudo.payload)) {
      return jsonOut({ ok: false, error: 'payload debe ser un objeto JSON válido.' });
    }
    payloadBase = crudo.payload;
  } else {
    payloadBase = {};
    const omitir = tieneEnvoltorio
      ? { url_canonica: true, actualizado_por: true, actualizado_en: true }
      : { action: true, codigo: true, token: true, url_canonica: true, actualizado_por: true, actualizado_en: true };
    const llaves = Object.getOwnPropertyNames(crudo);
    for (let i = 0; i < llaves.length; i++) {
      const k = llaves[i];
      if (omitir[k]) continue;
      if (crudo[k] !== undefined) payloadBase[k] = crudo[k];
    }
  }

  const profCheck = validarObjetoObservatorioProfundo(payloadBase, 0);
  if (!profCheck.ok) {
    return jsonOut({ ok: false, error: profCheck.error });
  }

  const tieneUrlCanonica = Object.prototype.hasOwnProperty.call(crudo, 'url_canonica') &&
    crudo.url_canonica !== undefined && crudo.url_canonica !== null && String(crudo.url_canonica).trim() !== '';
  const urlCanonicaInput = tieneUrlCanonica ? canonizarUrlObservatorio(crudo.url_canonica) : '';
  if (tieneUrlCanonica && !urlCanonicaInput) {
    return jsonOut({ ok: false, error: 'url_canonica debe ser una URL http:// o https:// válida.' });
  }

  const urlPayloadCruda = Object.prototype.hasOwnProperty.call(payloadBase, 'url') && payloadBase.url !== undefined && payloadBase.url !== null
    ? payloadBase.url
    : (Object.prototype.hasOwnProperty.call(crudo, 'url') ? crudo.url : undefined);
  const tieneUrlPayload = urlPayloadCruda !== undefined && urlPayloadCruda !== null && String(urlPayloadCruda).trim() !== '';
  const urlCanonicaPayload = tieneUrlPayload ? canonizarUrlObservatorio(urlPayloadCruda) : '';
  if (tieneUrlPayload && !urlCanonicaPayload) {
    return jsonOut({ ok: false, error: 'La URL de la publicación debe comenzar con http:// o https://.' });
  }

  if (urlCanonicaInput && urlCanonicaPayload && urlCanonicaInput !== urlCanonicaPayload) {
    return jsonOut({ ok: false, error: 'url_canonica no coincide con la URL del payload.' });
  }

  const urlCanonica = urlCanonicaInput || urlCanonicaPayload;
  if (!urlCanonica) {
    return jsonOut({ ok: false, error: 'Se requiere una URL http:// o https:// obligatoria.' });
  }

  const idCrudo = crudo.id !== undefined && crudo.id !== null
    ? crudo.id
    : (payloadBase.id !== undefined && payloadBase.id !== null ? payloadBase.id : '');
  const idObjetivo = typeof idCrudo === 'string' || typeof idCrudo === 'number' ? String(idCrudo).trim() : '';

  const payloadSanitizado = neutralizarCamposObservatorio(payloadBase);
  if (!payloadSanitizado.url) payloadSanitizado.url = urlCanonica;

  const bytesPreliminar = utf8BytesLengthPortal(JSON.stringify(payloadSanitizado));
  if (bytesPreliminar > OBSERVATORIO_MAX_PAYLOAD_BYTES) {
    return jsonOut({ ok: false, error: 'payload_json excede el límite máximo de ' + OBSERVATORIO_MAX_PAYLOAD_BYTES + ' bytes.' });
  }

  return conCandado(function () {
    const conf = TABS.Observatorio;
    const hoja = obtenerHojaSeguro('Observatorio', true);
    const filaPorUrl = buscarFilaObservatorioPorUrl(hoja, conf, urlCanonica);
    const filaPorId = idObjetivo ? buscarFila(hoja, conf, idObjetivo) : -1;

    if (filaPorUrl > 0 && filaPorId > 0 && filaPorUrl !== filaPorId) {
      return { ok: false, conflicto: true, error: 'El identificador y la URL corresponden a registros distintos del Observatorio.' };
    }

    const numFila = filaPorUrl > 0 ? filaPorUrl : filaPorId;
    let idFinal = '';
    let prevUrl = '';
    if (numFila > 0) {
      const vals = hoja.getRange(numFila, 1, 1, conf.headers.length).getValues()[0];
      idFinal = String(limpiarApostrofeObservatorio(vals[0]) || '').trim() || (conf.prefix + siguienteNumero(hoja, conf));
      prevUrl = String(limpiarApostrofeObservatorio(vals[1]) || '').trim();
    } else {
      idFinal = conf.prefix + siguienteNumero(hoja, conf);
    }

    if (!payloadSanitizado.id) {
      payloadSanitizado.id = idFinal;
    }
    const payloadJson = JSON.stringify(payloadSanitizado);
    if (utf8BytesLengthPortal(payloadJson) > OBSERVATORIO_MAX_PAYLOAD_BYTES) {
      return { ok: false, error: 'payload_json excede el límite máximo de ' + OBSERVATORIO_MAX_PAYLOAD_BYTES + ' bytes.' };
    }

    const ahora = new Date().toISOString();
    const actor = String(usuario.nombre || usuario.id || '');
    const filaSerializada = [
      sanitizarValor(idFinal),
      sanitizarValor(urlCanonica),
      sanitizarValor(payloadJson),
      sanitizarValor(actor),
      sanitizarValor(ahora),
    ];

    if (numFila > 0) {
      hoja.getRange(numFila, 1, 1, conf.headers.length).setValues([filaSerializada]);
      anotarHistorial(usuario, 'Observatorio', idFinal, [['(actualización)', prevUrl || idFinal, urlCanonica]]);
    } else {
      hoja.appendRow(filaSerializada);
      anotarHistorial(usuario, 'Observatorio', idFinal, [['(registro nuevo)', '', urlCanonica]]);
    }

    const v = subirVersion();
    return {
      ok: true,
      creado: numFila < 0,
      id: idFinal,
      url_canonica: urlCanonica,
      item: {
        id: idFinal,
        url_canonica: urlCanonica,
        payload_json: payloadJson,
        payload: payloadSanitizado,
        actualizado_por: actor,
        actualizado_en: ahora,
      },
      v: v,
    };
  });
}

// ---------------------------------------------------------------------------
//  Utilería de hojas
// ---------------------------------------------------------------------------
function abrirSheet() {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function obtenerHoja(nombre) {
  const conf = TABS[nombre];
  const ss = abrirSheet();
  let hoja = ss.getSheetByName(nombre);
  if (!hoja) {
    hoja = ss.insertSheet(nombre);
    hoja.getRange(1, 1, 1, conf.headers.length).setValues([conf.headers]);
    hoja.setFrozenRows(1);
    blindarColumnas(hoja, conf.headers);
    return hoja;
  }
  // Extender encabezados en caliente si TABS ganó columnas nuevas al final.
  const ultCol = hoja.getLastColumn();
  const actuales = ultCol > 0
    ? hoja.getRange(1, 1, 1, Math.max(ultCol, conf.headers.length)).getValues()[0]
    : [];
  for (let i = 0; i < conf.headers.length; i++) {
    if (String(actuales[i] || '').trim() !== conf.headers[i]) {
      hoja.getRange(1, 1, 1, conf.headers.length).setValues([conf.headers]);
      hoja.setFrozenRows(1);
      blindarColumnas(hoja, conf.headers);
      break;
    }
  }
  return hoja;
}

function leerHoja(nombre) {
  const hoja = obtenerHoja(nombre);
  const ultimaFila = hoja.getLastRow();
  const ultimaCol = hoja.getLastColumn();
  if (ultimaFila < 2 || ultimaCol < 1) return [];

  const rango = hoja.getRange(1, 1, ultimaFila, ultimaCol).getValues();
  const headers = rango[0];
  const filas = [];
  for (let r = 1; r < rango.length; r++) {
    const fila = rango[r];
    if (fila.every(function (c) { return c === '' || c === null; })) continue;
    const obj = {};
    for (let c = 0; c < headers.length; c++) {
      if (!headers[c]) continue;
      obj[headers[c]] = normalizarValor(fila[c]);
    }
    filas.push(obj);
  }
  return filas;
}

function buscarFila(hoja, conf, key) {
  const col = conf.headers.indexOf(conf.keyField);
  if (col < 0) return -1;
  const ultima = hoja.getLastRow();
  if (ultima < 2) return -1;
  const valores = hoja.getRange(2, col + 1, ultima - 1, 1).getValues();
  const objetivo = String(key).trim();
  for (let i = 0; i < valores.length; i++) {
    if (String(valores[i][0]).trim() === objetivo && valores[i][0] !== '') return i + 2;
  }
  return -1;
}

// Fechas como texto yyyy-MM-dd en la zona del negocio.
function normalizarValor(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return v;
}

// Anti-inyección de fórmulas: los textos que empiezan como fórmula se guardan
// con apóstrofe (Sheets lo consume como marcador y devuelve el texto limpio).
// Así las mini-fórmulas '=alumnos*mensualidad*12' viajan intactas y JAMÁS se
// ejecutan dentro del Sheet.
function sanitizarValor(v) {
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(v)) return "'" + v;
  return v;
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

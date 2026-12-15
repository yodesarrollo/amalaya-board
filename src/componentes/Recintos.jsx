import React, { useMemo, useState } from 'react'
import { usarDatos } from '../datos.jsx'
import { puedeEditarRol } from '../roles.js'
import { moneda } from '../formato.js'
import { mapaConfig, configNum } from '../calc.js'
import { ARTISTAS_SONORA, leerRecintos, calcularRecinto, consolidarRecintos } from '../recintos.js'
import {
  AGENDA_DIURNA_SEMANAL,
  DEFAULTS_USO_DIURNO,
  LIMITES_USO_DIURNO,
  simularUsoDiurnoForo,
} from '../agenda-diurna.js'
import { ACTIVOS_VISUALES_FORO, FORO_FICHA_OFICIAL, PRESETS_AFORO_FORO } from '../foro-ficha.js'
import { BASE } from '../config.js'
import './recintos.css'
const dinero=v=>Number.isFinite(v)?moneda(v):'Por definir'
const campos=[['capacidad','Capacidad / unidades'],['periodos','Periodos por año'],['ocupacion','Ocupación (%)'],['precio','Precio unitario (MXN)'],['retencion','Ingreso retenido (%)'],['extra','Complemento neto por unidad (MXN)'],['variable','Costo variable (%)'],['fijos','Costo fijo anual (MXN)'],['renta','Renta imputada anual (MXN)'],['regalias','Regalías brutas anuales (MXN)'],['split','Participación del distrito (%)'],['costoRegalias','Gestión de regalías (%)'],['area','Área asignada (m²)']]
const CAMPOS_USO_DIURNO=[
  ['corporativosAnuales','Eventos corporativos y privados diurnos (al año)',1],
  ['mercaditosAnuales','Mercaditos, abasto y desayunos (al año)',1],
  ['talleresEnsayosAnuales','Talleres, ensayos y galería abierta (al año)',1],
  ['comunitariosAnuales','Jornadas comunitarias y domingos familiares (al año)',1],
  ['ingresoNetoPromedioEvento','Ingreso neto promedio por evento diurno (MXN)','any'],
  ['costoOperativoEvento','Costo operativo por evento diurno (MXN)','any'],
  ['fijosForoAnual','Costo fijo anual del Foro (MXN)','any'],
  ['capacidadBaseForo','Capacidad base nocturna del Foro (personas)',1],
  ['periodosNocturnosAnual','Noches de concierto al año',1],
  ['margenNocturnoPorAsistente','Margen nocturno por asistente (MXN)','any'],
]
export function RecintosVista({datos,sesion,modo,editarFila,guardados={},reintentarGuardado,espacioId}) {
  const leidos=leerRecintos(datos)
  const validos=espacioId?leidos.validos.filter(x=>x.fila.espacio_id===espacioId):leidos.validos
  const errores=leidos.errores
  const [seleccion,setSeleccion]=useState(espacioId||validos[0]?.fila.espacio_id)
  const [escenario,setEscenario]=useState('base')
  const [cambios,setCambios]=useState({})
  const [usoDiurno,setUsoDiurno]=useState(()=>({...DEFAULTS_USO_DIURNO}))
  const editable=modo!=='demo'&&puedeEditarRol(sesion?.rol)
  const puedeSimularDiurno=editable||modo==='demo'
  const simDiurna=useMemo(()=>simularUsoDiurnoForo(usoDiurno),[usoDiurno])
  const planes=validos.map(x=>cambios[x.fila.id]||x.plan)
  const acciones=configNum(mapaConfig(datos?.Config),'acciones_emitidas',0)
  const total=errores.length ? {errores:['Hay borradores ilegibles: no se consolida un total parcial.']} : consolidarRecintos(planes,acciones,escenario)
  const indice=validos.findIndex(x=>x.fila.espacio_id===seleccion)
  const idx=indice<0?0:indice, actual=validos[idx], plan=planes[idx]
  const espacio=datos?.Espacios?.find(e=>e.id===actual?.fila.espacio_id)
  const resultado=plan?calcularRecinto(plan,escenario):null
  function cambiar(planNuevo){setCambios(x=>({...x,[actual.fila.id]:planNuevo}));if(editable)editarFila('Conocimientos',actual.fila.id,{texto:JSON.stringify(planNuevo),estado:'nos falta'})}
  function unidad(i,clave,valor){cambiar({...plan,unidades:plan.unidades.map((u,j)=>i===j?{...u,[clave]:valor}:u)})}
  function etapa(i,j,clave,valor){unidad(i,'etapas',plan.unidades[i].etapas.map((e,k)=>k===j?{...e,[clave]:valor}:e))}
  // Simulación local: nunca escribe ni contamina la pestaña Conocimientos del Sheet.
  function cambiarUsoDiurno(clave,valor){if(puedeSimularDiurno)setUsoDiurno(prev=>({...prev,[clave]:valor}))}
  function restablecerUsoDiurno(){if(puedeSimularDiurno)setUsoDiurno({...DEFAULTS_USO_DIURNO})}
  function simularCeroDiurno(){if(puedeSimularDiurno)setUsoDiurno(prev=>({...prev,corporativosAnuales:0,mercaditosAnuales:0,talleresEnsayosAnuales:0,comunitariosAnuales:0}))}
  const estado=actual&&guardados[`Conocimientos|${actual.fila.id}`]
  return <section className="recintos max-w-6xl mx-auto p-4 sm:p-6" aria-label="Recintos y negocios">
    <header className="recintos-intro"><div><p className="text-oro text-xs uppercase tracking-widest">Del lugar al negocio</p><h1 className="font-titulo text-3xl mt-2">Recintos que generan valor.</h1><p className="text-arena mt-2">Modelo operativo por recinto · Zona Núcleo Amalaya · parámetros editables por Dirección.</p></div><button className="boton-secundario" onClick={()=>window.print()}>Imprimir modelo</button></header>
    {!validos.length?<p role="status" className="tarjeta p-5 mt-5">No hay un modelo de recintos disponible para esta sesión. El acceso a los datos de negocio conserva los permisos del tablero.</p>:<>
    {!espacioId&&<div className="recintos-kpis"><Kpi nombre="Valor patrimonial modelado" valor={dinero(total.valor)}/><Kpi nombre={`Valor por acción · ${acciones.toLocaleString('es-MX')} acciones`} valor={dinero(total.porAccion)}/><Kpi nombre="Flujo anual antes de deuda e impuestos" valor={dinero(total.flujo)} detalle={total.inversion>0?`Yield on Cost operativo ${(total.flujo/total.inversion*100).toFixed(2)}%`:undefined}/><Kpi nombre="Inversión inicial modelada" valor={dinero(total.inversion)} detalle={`Deuda modelada ${dinero(total.deuda)}`}/></div>}
    <p className="recintos-nota">Valor de estudio = inmueble + operación después de renta imputada + regalías netas − deuda. No es precio de colocación ni avalúo. La renta imputada evita valorar dos veces el uso del inmueble; no se descuenta del flujo consolidado del propietario-operador.</p>
    <div className="recintos-barra"><div className="flex flex-wrap gap-2" aria-label="Escenario del modelo">{[['prudente','Prudente'],['base','Base'],['impulso','Impulso']].map(([v,n])=><button className={escenario===v?'boton-primario':'boton-secundario'} key={v} onClick={()=>setEscenario(v)} aria-pressed={escenario===v}>{n}</button>)}</div><span className="text-xs text-arena">{escenario==='base'?'Escenario base calibrado':escenario==='prudente'?'Demanda −20% · precios −10% · costos +10%':'Demanda +10% (máx. 100%) · precios +10% · costos +5%'}</span></div>
    {(total.errores.length>0||errores.length>0)&&<p role="alert" className="text-ladrillo">Revisar: {[...total.errores,...errores].join(' · ')}. No se muestra una suma parcial como total.</p>}
    {!espacioId&&<div className="recintos-selector" aria-label="Seleccionar recinto">{validos.map((x,i)=>{const e=datos.Espacios.find(e=>e.id===x.fila.espacio_id);const a=ARTISTAS_SONORA.find(a=>a.nombre===planes[i].artista);const cara=(datos?.Archivos||[]).find(ar=>String(ar.espacio_id)===String(x.fila.espacio_id)&&String(ar.tipo)==='cara'&&String(ar.file_id||'').startsWith('local:'));const thumbSrc=cara?`${BASE}caras/${String(cara.file_id).slice(6)}`:(a?`${BASE}caras/${a.foto}`:null);return <button key={x.fila.id} className={`tarjeta recintos-chip ${idx===i?'elegido':''}`} onClick={()=>setSeleccion(x.fila.espacio_id)} aria-pressed={idx===i}>{thumbSrc&&<img src={thumbSrc} alt={e?.nombre||a?.nombre||x.fila.espacio_id}/>}<span><small>Recinto {i+1}</small><strong>{e?.nombre||x.fila.espacio_id}</strong><small>{planes[i].unidades.length} unidades de negocio</small></span></button>})}</div>}
    {plan&&<article className="recintos-detalle"><div className="recintos-barra"><div><h2 className="font-titulo text-2xl">{espacio?.nombre}</h2><p className="text-arena text-sm">{plan.concepto}</p></div><span role="status" className="text-sm text-arena">{modo==='demo'?'Simulación temporal':estado==='ok'?'Guardado en el tablero':estado==='error'?<button onClick={()=>reintentarGuardado?.('Conocimientos',actual.fila.id)}>Error al guardar · Reintentar</button>:estado?'Guardando…':'Modelo sincronizado'}</span></div>
    <p className="recintos-nota">{plan.fuente} · {plan.ubicacion}</p>
    <div className="recintos-kpis"><Kpi nombre="Valor del recinto después de deuda" valor={dinero(resultado?.valor)}/><Kpi nombre="Contribución a cada acción del conjunto" valor={dinero(acciones>0?resultado?.valor/acciones:null)}/><Kpi nombre="Flujo después de servicio de deuda, antes de impuestos" valor={dinero(resultado?.libre)}/><Kpi nombre="Cobertura de deuda (DSCR)" valor={resultado?.dscr==null?(Number(plan.deuda)>0?'Falta servicio de deuda':'Sin deuda modelada'):resultado.dscr.toFixed(2)+'×'}/></div>
    <details className="tarjeta p-4 mt-4"><summary>Inversión, inmueble y deuda del recinto</summary><div className="recintos-campos mt-4">{[['area','Área construida disponible (m²)'],['inversion','Inversión inicial total (MXN)'],['activo','Valor inmueble estabilizado (MXN)'],['deuda','Saldo de deuda (MXN)'],['servicioDeuda','Servicio anual de deuda (MXN)'],['multiplo','Múltiplo operativo (años)'],['multiploRegalias','Múltiplo regalías (años)']].map(([k,n])=><Campo key={k} nombre={n} valor={plan[k]} editable={editable||modo==='demo'} onChange={v=>cambiar({...plan,[k]:v})}/> )}</div><p className="recintos-nota">{plan.baseValor}. Inversión es desembolso; valor es una hipótesis distinta. Recuperación simple antes de deuda e impuestos: {resultado?.recuperacion>0?resultado.recuperacion.toFixed(1)+' años':'no alcanzable con flujo positivo'}.</p></details>
    {plan.unidades.map((u,i)=>{const r=resultado?.unidades?.[i];const artista=ARTISTAS_SONORA.find(a=>a.nombre===u.artista);return <details className="tarjeta recintos-unidad" key={u.id} open={i===0}><summary><span className="recintos-cara">{artista&&<img src={`${BASE}caras/${artista.foto}`} alt={artista.nombre}/>}<span><strong>{u.nombre}</strong><small>{u.modelo} · {u.unidad}</small></span></span><span className="text-oro">{dinero(r?.valor)}<small>valor asignado de la unidad</small></span></summary><div className="recintos-contenido"><p>{u.propuesta}</p>{artista&&<p className="recintos-nota">Identidad musical propuesta: {u.artista} · {artista.origen}. Referencia creativa; no representa sociedad, respaldo ni contratación confirmada. <a href={artista.fuente} target="_blank" rel="noreferrer">Origen</a> · <a href={`${BASE}caras/CREDITOS.md`} target="_blank" rel="noreferrer">Créditos de fotografía</a></p>}<div className="recintos-kpis"><Kpi nombre="Ingreso retenido anual" valor={dinero(r?.ingreso)}/><Kpi nombre="Flujo operativo + regalías netas" valor={dinero(r?.flujo)}/><Kpi nombre="Ocupación de equilibrio tras renta imputada" valor={r?.equilibrio==null?'No calculable':r.equilibrio.toFixed(1)+'%'+(r.equilibrio>100?' · no alcanzable':'')}/></div><p className="recintos-nota">{u.formula}. Los periodos y precios corresponden a la unidad indicada; no suman aforo de pie y butacas.</p><details><summary>Editar supuestos de esta unidad</summary><div className="recintos-campos mt-3">{campos.map(([k,n])=><Campo key={k} nombre={`${u.nombre}: ${n}`} valor={u[k]} editable={editable||modo==='demo'} onChange={v=>unidad(i,k,v)}/>)}</div><p className="recintos-nota">Regalías: bruto × participación del distrito × (1 − gestión). Cero significa no monetizarlas en este escenario. El complemento es ingreso neto retenido, no ventas brutas del concesionario.</p></details><h3 className="font-titulo text-xl mt-5">Decisiones para llevarlo a operación</h3><ol className="recintos-etapas">{u.etapas.map((e,j)=><li key={j}><b>{j+1}. {e.nombre}</b><p>{e.propuesta}</p><p className="recintos-nota">Para cerrar: {e.criterio} · Responsable propuesto: {e.responsable} · {e.plazo}</p><label>Decisión de socios<textarea className="campo mt-1" placeholder="Pendiente de decisión" value={e.decision||''} disabled={!editable&&modo!=='demo'} onChange={ev=>etapa(i,j,'decision',ev.target.value)}/></label><span className="text-xs text-oro">{e.decision?'Decisión registrada para revisión':'Pendiente · no aprobada'}</span></li>)}</ol><p className="recintos-nota">Indicadores: {u.kpis}. Riesgo principal: {u.riesgo}.</p></div></details>})}
    <details className="tarjeta p-4 mt-4"><summary>Conciliación del valor del recinto</summary><p className="recintos-nota">Inmueble {dinero(resultado?.activo)} + operación residual {dinero(resultado?.operativo)} + regalías {dinero(resultado?.regalias)} − deuda {dinero(resultado?.deuda)} = {dinero(resultado?.valor)}. Área de unidades {resultado?.areaAsignada?.toLocaleString('es-MX')} / {plan.area?.toLocaleString('es-MX')} m²; el área común no asignada permanece en el recinto. El valor asignado de cada unidad no es un título de propiedad ni una acción independiente.</p></details>
    </article>}</>}
    <section className="tarjeta recintos-foro-oficial" aria-labelledby="titulo-ficha-foro">
      <div className="recintos-barra">
        <div>
          <p className="recintos-agenda-eyebrow">Ficha técnica e inversión oficial · Puebla Arquitectos, ago 2026</p>
          <h2 id="titulo-ficha-foro" className="font-titulo text-2xl mt-1">
            {FORO_FICHA_OFICIAL.titulo}
          </h2>
          <p className="recintos-agenda-sub">
            {FORO_FICHA_OFICIAL.fuente} · Referencia de programa arquitectónico, blindaje técnico y parámetros de estudio.
          </p>
        </div>
        <span className="recintos-agenda-estado lectura">Referencia oficial · solo lectura</span>
      </div>

      <div className="recintos-kpis">
        <Kpi
          nombre="Área construida total"
          valor={`${FORO_FICHA_OFICIAL.superficieConstruidaM2.toLocaleString('es-MX')} m²`}
          detalle="Programa arquitectónico en 5 zonas"
        />
        <Kpi
          nombre="Aforo máximo de pie"
          valor={`${FORO_FICHA_OFICIAL.aforoMaximoPie.toLocaleString('es-MX')} pax`}
          detalle={FORO_FICHA_OFICIAL.notaAforoPie}
        />
        <Kpi
          nombre="Aforo en butacas"
          valor={`${FORO_FICHA_OFICIAL.aforoButacas.toLocaleString('es-MX')} pax`}
          detalle="Configuración con butacas numeradas"
        />
        <Kpi
          nombre="Estacionamiento vinculado"
          valor={`${FORO_FICHA_OFICIAL.estacionamiento.healyCajones} HEALY · ${FORO_FICHA_OFICIAL.estacionamiento.perifericoCajones} perif.`}
          detalle={FORO_FICHA_OFICIAL.estacionamiento.resumen}
        />
      </div>

      <div className="recintos-galeria-foro" aria-label="Galería arquitectónica oficial del Foro Amalaya">
        {ACTIVOS_VISUALES_FORO.map((item)=>(
          <figure key={item.id} className="recintos-galeria-card">
            <a href={`${BASE}${item.archivo}`} target="_blank" rel="noopener noreferrer" title={`Ampliar ${item.titulo}`}>
              <img src={`${BASE}${item.archivo}`} alt={item.titulo} loading="lazy" />
            </a>
            <figcaption>
              <small>{item.lamina} · {item.categoria}</small>
              <strong>{item.titulo}</strong>
              <span>{item.pie}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      <details className="recintos-foro-details">
        <summary>
          Programa arquitectónico (5 zonas · {FORO_FICHA_OFICIAL.superficieConstruidaM2.toLocaleString('es-MX')} m²)
        </summary>
        <div className="recintos-foro-grid">
          {FORO_FICHA_OFICIAL.programaAreas.map((zona)=>(
            <article key={zona.id} className="recintos-foro-card">
              <h4>{zona.zona}</h4>
              <ul>
                {zona.espacios.map((espacioItem)=>(
                  <li key={espacioItem}>{espacioItem}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </details>

      <details className="recintos-foro-details">
        <summary>
          Ingeniería y blindaje (MSM · EDGE -40% OPEX · INAH-02-002 Modalidad A + 12% · Triple Net NNN)
        </summary>
        <div className="recintos-foro-grid">
          {Object.entries(FORO_FICHA_OFICIAL.blindajeTecnico).map(([clave,item])=>(
            <article key={clave} className="recintos-foro-card">
              <h4>{item.titulo}</h4>
              <p className="recintos-foro-destaque">{item.resumen}</p>
              <p className="recintos-foro-desc">{item.detalle}</p>
            </article>
          ))}
        </div>
      </details>

      <details className="recintos-foro-details">
        <summary>Parámetros del Informe de Inversión (tesis de estudio, no garantía)</summary>
        <p className="recintos-foro-aviso" role="note">
          <strong>Tesis de estudio, no garantía:</strong> {FORO_FICHA_OFICIAL.tesisInversion.avisoEstudio}.
        </p>
        <div className="recintos-kpis">
          <Kpi nombre="TIR apalancada (tesis de estudio)" valor={FORO_FICHA_OFICIAL.tesisInversion.tirApalancada}/>
          <Kpi nombre="MOIC (tesis de estudio)" valor={FORO_FICHA_OFICIAL.tesisInversion.moic}/>
          <Kpi nombre="Yield on Cost (tesis de estudio)" valor={FORO_FICHA_OFICIAL.tesisInversion.yieldOnCost}/>
          <Kpi nombre="Cap Rate (tesis de estudio)" valor={FORO_FICHA_OFICIAL.tesisInversion.capRate}/>
        </div>
        <div className="recintos-foro-grid">
          <article className="recintos-foro-card">
            <h4>Estructura de capital y referencia de suelo</h4>
            <p className="recintos-foro-desc">{FORO_FICHA_OFICIAL.tesisInversion.estructuraCapital}</p>
            <p className="recintos-foro-meta">{FORO_FICHA_OFICIAL.tesisInversion.referenciaSuelo}</p>
          </article>
          <article className="recintos-foro-card">
            <h4>Cascada de distribución (4 tramos)</h4>
            <ol className="recintos-foro-cascada">
              {FORO_FICHA_OFICIAL.tesisInversion.cascada.map((tramo)=>(
                <li key={tramo}>{tramo}</li>
              ))}
            </ol>
          </article>
        </div>
      </details>
    </section>

    <section className="tarjeta recintos-agenda" aria-labelledby="titulo-agenda-diurna">
      <div className="recintos-barra">
        <div>
          <p className="recintos-agenda-eyebrow">Escena 13 · La calle también vive por la mañana · 21-oct</p>
          <h2 id="titulo-agenda-diurna" className="font-titulo text-2xl mt-1">
            Agenda diurna y uso multipropósito del Foro («La calle también vive por la mañana»)
          </h2>
          <p className="recintos-agenda-sub">
            Activación semanal de mañana y simulador de cuánto costo fijo anual del Foro se cubre antes de depender de la taquilla nocturna.
          </p>
        </div>
        <span role="status" className={`recintos-agenda-estado${puedeSimularDiurno ? '' : ' lectura'}`}>
          {puedeSimularDiurno ? 'Simulación local · no altera Conocimientos' : 'Solo lectura en esta sesión'}
        </span>
      </div>

      <div className="recintos-agenda-grid" role="list" aria-label="Agenda semanal diurna">
        {AGENDA_DIURNA_SEMANAL.map((bloque)=>(
          <article key={bloque.id} className="recintos-agenda-card" role="listitem">
            <div className="recintos-agenda-card-top">
              <span className="recintos-agenda-dias">{bloque.dias}</span>
              {bloque.diaAlternativo&&<span className="recintos-agenda-alt">{bloque.diaAlternativo}</span>}
            </div>
            <h3 className="font-titulo text-lg mt-1">{bloque.titulo}</h3>
            <p className="recintos-agenda-horario">{bloque.horario}</p>
            <p className="recintos-agenda-desc">{bloque.descripcion}</p>
            <p className="recintos-agenda-meta">
              <strong>Vínculo:</strong> {bloque.vinculo} · {bloque.estado}
            </p>
          </article>
        ))}
      </div>

      <div className="recintos-agenda-sim">
        <div className="recintos-barra">
          <div>
            <h3 className="font-titulo text-xl">Simulador de equilibrio nocturno con programación diurna</h3>
            <p className="recintos-agenda-sub">
              Ajusta los eventos diurnos y supuestos unitarios para medir el alivio sobre el punto de equilibrio nocturno.
            </p>
          </div>
          {puedeSimularDiurno&&(
            <div className="recintos-agenda-acciones">
              <button type="button" className="boton-secundario" onClick={simularCeroDiurno}>
                Comparar con 0 eventos diurnos
              </button>
              <button type="button" className="boton-secundario" onClick={restablecerUsoDiurno}>
                Restablecer base
              </button>
            </div>
          )}
        </div>

        <div className="recintos-kpis">
          <Kpi
            nombre="Eventos diurnos al año"
            valor={`${simDiurna.totalEventosDiurnos.toLocaleString('es-MX')} eventos`}
            detalle={`Ingreso bruto ${dinero(simDiurna.ingresoDiurnoBruto)} · costo op. ${dinero(simDiurna.costoDiurnoOperativo)}`}
          />
          <Kpi
            nombre="Contribución neta diurna al costo fijo"
            valor={dinero(simDiurna.contribucionNetaDiurna)}
            detalle={`Cubre ${simDiurna.coberturaFijosDiurnaPct.toFixed(1)}% del fijo · resta ${dinero(simDiurna.fijoCubiertoRestante)}`}
          />
          <Kpi
            nombre="Ocupación nocturna de equilibrio (sin vs. con)"
            valor={`${simDiurna.equilibrioNocturnoSinDiurnoPct.toFixed(1)}% → ${simDiurna.equilibrioNocturnoConDiurnoPct.toFixed(1)}%`}
            detalle={`${simDiurna.asistentesNocheSinDiurno} → ${simDiurna.asistentesNocheConDiurno} boletos/noche${simDiurna.excedeCapacidadSinDiurno||simDiurna.excedeCapacidadConDiurno?' · tope 100%':''}`}
          />
          <Kpi
            nombre="Puntos porcentuales reducidos"
            valor={`${simDiurna.reduccionPuntosPct>=0?'−':'+'}${Math.abs(simDiurna.reduccionPuntosPct).toFixed(1)} pts`}
            detalle={simDiurna.totalEventosDiurnos===0?'Sin programación diurna activa':'Menor presión sobre la taquilla nocturna'}
          />
        </div>

        <div className="recintos-presets" role="group" aria-label="Aforo base de referencia del Foro">
          <span className="recintos-presets-label">Aforo de referencia (personas):</span>
          <div className="recintos-presets-btns">
            {PRESETS_AFORO_FORO.map((preset)=>{
              const activo=Number(usoDiurno.capacidadBaseForo)===preset.capacidad
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`recintos-preset-btn${activo?' activo':''}`}
                  aria-pressed={Number(usoDiurno.capacidadBaseForo) === preset.capacidad}
                  disabled={!puedeSimularDiurno}
                  onClick={()=>cambiarUsoDiurno('capacidadBaseForo', preset.capacidad)}
                >
                  {preset.etiqueta}
                </button>
              )
            })}
          </div>
        </div>

        <div className="recintos-campos mt-3" aria-label="Supuestos editables de uso diurno del Foro">
          {CAMPOS_USO_DIURNO.map(([clave,nombre,step])=>(
            <Campo
              key={clave}
              nombre={nombre}
              valor={usoDiurno[clave]}
              min={LIMITES_USO_DIURNO[clave].min}
              max={LIMITES_USO_DIURNO[clave].max}
              step={step}
              editable={puedeSimularDiurno}
              onChange={(v)=>cambiarUsoDiurno(clave,v)}
            />
          ))}
        </div>

        <p className="recintos-agenda-nota-mercado" role="note">
          <strong>Realidad de plaza:</strong> {simDiurna.notaRealidadMercado}
        </p>
        <p className="recintos-nota">{simDiurna.disclaimer}</p>
      </div>
    </section>
  </section>
}
function Campo({nombre,valor,onChange,editable,min=0,max,step='any'}){return <label className="text-xs text-arena">{nombre}<input className="campo mt-1 cifra" type="number" min={min} max={max} step={step} value={valor??''} disabled={!editable} onChange={e=>onChange(e.target.value===''?'':Number(e.target.value))}/></label>}
function Kpi({nombre,valor,detalle}){return <div className="tarjeta p-4"><small className="text-arena">{nombre}</small><strong className="font-titulo block text-xl mt-1 cifra">{valor}</strong>{detalle&&<span className="recintos-kpi-detalle">{detalle}</span>}</div>}
export default function Recintos({espacioId}){const ctx=usarDatos();return <RecintosVista {...ctx} espacioId={espacioId}/>}

import { Fragment, type ReactNode, createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { CajaCD } from '../componentes/CajaCD'
import { Diana, type DardoEnDiana, type EnlaceADisco } from '../componentes/Diana'
import { HojaCompartir } from '../componentes/HojaCompartir'
import {
  type Cita,
  type DiscoDelInforme,
  type Extremo,
  type Informe as DatosInforme,
  EXTREMOS_A_LA_VISTA,
  colorDe,
  discosDelExtremo,
  esManoAMano,
  etiquetaTiro,
  faltan,
  faltanTiro,
  fondoSinPodio,
  frasePunteria,
  posicionDardo,
  fraseReparto,
  fraseTermometro,
  fraseTibiometro,
  lucesPrendidas,
  nombreCorto,
  notasEnLinea,
  porcentajeTibio,
  puestos,
  dosDecimales,
  useInforme,
  yMas,
} from '../datos/informe'
import { conComa } from '../datos/loQuePasaste'
import { tarjetaDelInforme } from '../datos/tarjetas'
import { tarjetaDelInforme as dibujarInforme } from '../lib/tarjetas'
import { useMarco, useRondaActual } from '../datos/ronda'
import { dosCifras } from '../lib/texto'

const CON_BOTONERA = { encabezado: false, botonera: true }

/**
 * Figma 06f · El informe de la ronda (183:3680), HU-21 (#113); con pocos datos, 06g (184:3816).
 * Se llega desde "Ver el informe de la ronda" en La Ronda y vuelve con "← LA RONDA".
 * Los números salen de informe_ronda (solo discos cerrados que podés ver, RN-13 y RN-01);
 * cada bloque se muestra cuando alcanza su mínimo (RN-12) y, si no, dice cuánto falta.
 * Desde la placa del pasillo (02i) llega con state { blanco, aLaPunteria }: arranca en la puntería mirándote a vos.
 * Cada disco que nombra abre su detalle (06i); al volver con "← INFORME" llega con state { bloque, blanco }
 * y baja al bloque donde estabas.
 */
export default function Informe() {
  useMarco(CON_BOTONERA)
  const ronda = useRondaActual()
  const { estado, reintentar } = useInforme(ronda.id)
  const desde = useLocation().state as { blanco?: string; aLaPunteria?: boolean; bloque?: string } | null
  const [compartiendo, setCompartiendo] = useState(false)
  const informe = estado.tipo === 'listo' ? estado.informe : null
  const generar = useCallback(() => dibujarInforme(tarjetaDelInforme(informe!, ronda.nombre)), [informe, ronda.nombre])

  return (
    <div className="informe">
      <header className="encabezado-ronda encabezado-ronda--propio">
        <Link className="mono-m encabezado-ronda__volver" to={`/ronda/${ronda.id}/ronda`}>← LA RONDA</Link>
        <p className="mono-s encabezado-ronda__nombre">{ronda.nombre.toUpperCase()}</p>
      </header>
      <h1 className="cartel-xl informe__titulo">El<br />informe</h1>

      {estado.tipo === 'cargando' && <p className="cargando">Cargando…</p>}
      {estado.tipo === 'error' && (
        <div className="detalle__aviso">
          <p role="alert" className="error">No pudimos armar el informe.</p>
          <button className="boton boton--contorno" type="button" onClick={reintentar}>Probar de nuevo</button>
        </div>
      )}
      {estado.tipo === 'listo' && (
        <VistaInforme
          informe={estado.informe}
          blanco={desde?.blanco}
          bloque={desde?.aLaPunteria ? 'punteria' : desde?.bloque}
          onCompartir={() => setCompartiendo(true)}
        />
      )}
      {compartiendo && informe && (
        <HojaCompartir
          titulo="Compartí el informe"
          bajada="El ticket de la ronda, para historias."
          nota="VA CON EL LINK A CABINA86.COM. TUS AMIGOS SALEN CON SU NOMBRE DE PILA."
          nombreArchivo="cabina86-informe.jpg"
          generar={generar}
          onCerrar={() => setCompartiendo(false)}
        />
      )}
    </div>
  )
}

/** El contenido del informe, sin la carga (también sirve para mirarlo con datos de ejemplo). */
export function VistaInforme({
  informe: i,
  blanco,
  bloque,
  onCompartir,
}: {
  informe: DatosInforme
  blanco?: string
  /** El id del bloque al que baja al llegar: la puntería desde la placa, o el bloque del disco del que volvés */
  bloque?: string
  /** Figma 06h (#127): COMPARTIR al lado del total abre la hoja con el ticket del informe (08e) */
  onCompartir?: () => void
}) {
  const t = i.termometro
  const hayCerrados = i.faltan_cerrados === 0

  const fondo = fondoSinPodio(i)
  useBajarAlBloque(bloque)

  return (
    <>
      <div className="informe__fila-total">
        <p className="lcd informe__total">
          {dosCifras(i.discos)} {i.discos === 1 ? 'DISCO' : 'DISCOS'} · {dosCifras(i.notas)} {i.notas === 1 ? 'NOTA' : 'NOTAS'}
        </p>
        {onCompartir && (
          <button className="chip-accion" type="button" aria-label="Compartir el informe" onClick={onCompartir}>
            COMPARTIR ↗
          </button>
        )}
      </div>
      <p className="mono-s informe__aclaracion">SOLO CUENTAN LOS DISCOS QUE YA ESCUCHARON TODOS</p>

      <Bloque titulo="El termómetro">
        <dl className="numeros-lcd">
          <NumeroLcd rotulo="NOTAS" valor={dosCifras(t.notas)} />
          <NumeroLcd rotulo="PROM" valor={t.faltan ? '--' : conComa(t.promedio ?? 0)} apagado={t.faltan > 0} />
          <NumeroLcd rotulo="1 Y 2" valor={t.faltan ? '--' : dosCifras(t.uno_y_dos)} apagado={t.faltan > 0} />
          <NumeroLcd rotulo="9 Y 10" valor={t.faltan ? '--' : dosCifras(t.nueve_y_diez)} apagado={t.faltan > 0} />
        </dl>
        <p className="lcd informe__lcd-grande">{t.faltan ? faltan.notas(t.faltan) : `${porcentajeTibio(t)}% ENTRE 6 Y 8`}</p>
        <p className="texto-m-fuerte informe__frase">
          {t.faltan ? 'El termómetro arranca con 10 notas en discos que ya escucharon todos.' : fraseTermometro(t)}
        </p>
      </Bloque>

      <Bloque titulo="El tibiómetro" bajada="Cuántas de sus notas caen entre 6 y 8. Más alto, más tibio.">
        <ul className="vumetros">
          {i.tibiometro.map((f) => (
            <FilaVumetro key={f.sigla} nombre={nombreCorto(f.nombre)} pct={f.faltan ? null : f.entre_6_y_8_pct} />
          ))}
        </ul>
        <p className="texto-s">
          {i.tibiometro.some((f) => f.faltan === 0) ? fraseTibiometro(i.tibiometro) : 'Cada uno entra al tibiómetro cuando tenga 5 notas.'}
        </p>
      </Bloque>

      {t.faltan === 0 && (
        <Bloque titulo="Cómo se reparten las notas">
          <Reparto reparto={t.reparto} />
          <p className="texto-s">{fraseReparto(t)}</p>
        </Bloque>
      )}

      <Bloque id="podio" titulo="El podio">
        {hayCerrados ? (
          <Podio podio={i.podio} />
        ) : (
          <p className="mono-s">{faltan.podio(i.faltan_cerrados)}</p>
        )}
      </Bloque>

      {hayCerrados && fondo.length > 0 && (
        <Bloque id="fondo" titulo="El fondo de la bandeja">
          <ol className="puestos">
            <Puesto posicion={String(i.discos)} discos={fondo} bloque="fondo" linea={notasEnLinea} />
          </ol>
        </Bloque>
      )}

      {hayCerrados && i.discordia.length > 0 && (
        <Bloque id="discordia" titulo="Los discos de la discordia">
          <Discordia disco={i.discordia[0]} />
          {i.discordia.length > 1 && (
            <p className="mono-s">
              TAMBIÉN:{' '}
              {i.discordia.slice(1).map((d, n) => (
                <span key={d.pase_id}>
                  {n > 0 && <br />}
                  <ADisco pase={d.pase_id} bloque="discordia">{d.titulo.toUpperCase()}</ADisco> · {d.alta.sigla} {d.alta.puntaje} · {d.baja.sigla} {d.baja.puntaje}
                </span>
              ))}
            </p>
          )}
        </Bloque>
      )}

      <Bloque id="punteria" titulo="La puntería" bajada="Cada disco que le pasaste a alguien es un dardo: más cerca del centro, más le gustó comparado con lo que suele poner.">
        <Punteria informe={i} inicial={blanco} />
      </Bloque>

      {/* En rondas de dos no hay discos en común: cada disco lo escucha solo el otro */}
      {!esManoAMano(i) && (
        <Bloque id="compatibilidad" titulo="Compatibilidad" bajada="Qué tanto ordenan los discos igual, de a dos.">
          <Compatibilidad pares={i.compatibilidad} />
        </Bloque>
      )}

      {hayCerrados && i.extremos.length > 0 && (
        <Bloque id="extremos" titulo="Lo más alto y lo más bajo">
          <ul className="extremos">
            {i.extremos.map((e) => (
              <li key={e.sigla} className="extremos__fila">
                <p className="texto-m-fuerte">{nombreCorto(e.nombre)}</p>
                <LineaExtremo rotulo="MÁS ALTA" extremo={e.alta} />
                <LineaExtremo rotulo="MÁS BAJA" extremo={e.baja} />
              </li>
            ))}
          </ul>
        </Bloque>
      )}

      {hayCerrados && i.oportunidad.promesas > 0 && (
        <Bloque id="oportunidad" titulo="Tengo que darle otra oportunidad" bajada="Comentarios que prometen volver a escucharlo. ¿Alguno lo hizo?">
          <p className="lcd informe__lcd-grande">
            {i.oportunidad.promesas} {i.oportunidad.promesas === 1 ? 'PROMESA' : 'PROMESAS'} DE VOLVER
          </p>
          {i.oportunidad.citas.map((c) => <TarjetaCita key={`${c.sigla}-${c.titulo}`} cita={c} bloque="oportunidad" />)}
        </Bloque>
      )}

      {hayCerrados && i.picante && (
        <Bloque id="picante" titulo="La más picante">
          <TarjetaCita cita={i.picante} bloque="picante" marino />
        </Bloque>
      )}

      {!hayCerrados && (
        <p className="mono-s informe__pie">
          EL FONDO DE LA BANDEJA, LA DISCORDIA, LAS NOTAS MÁS ALTAS Y MÁS BAJAS Y LAS CRÍTICAS APARECEN CUANDO LA RONDA TENGA 3 DISCOS QUE ESCUCHARON TODOS.
        </p>
      )}
      <p className="mono-s informe__pie">
        SE ACTUALIZA CADA VEZ QUE LA RONDA TERMINA DE ESCUCHAR UN DISCO. LAS NOTAS DE UN DISCO APARECEN CUANDO LO ESCUCHARON TODOS.
      </p>
    </>
  )
}

export function Bloque({ id, titulo, bajada, children }: { id?: string; titulo: string; bajada?: string; children: ReactNode }) {
  return (
    <section id={id} className="informe__bloque" aria-label={titulo}>
      <h2 className="cartel-m">{titulo}</h2>
      {bajada && <p className="texto-s">{bajada}</p>}
      {children}
    </section>
  )
}

function NumeroLcd({ rotulo, valor, apagado = false }: { rotulo: string; valor: string; apagado?: boolean }) {
  return (
    <div className={`numero-lcd${apagado ? ' numero-lcd--apagado' : ''}`}>
      <dt className="lcd-s">{rotulo}</dt>
      <dd className="lcd-l">{valor}</dd>
    </div>
  )
}

/** Vúmetro de 10 luces (Figma 06f: tibiómetro y compatibilidad); sin datos, apagado y "--" */
function FilaVumetro({ nombre, pct }: { nombre: string; pct: number | null }) {
  const prendidas = lucesPrendidas(pct)
  return (
    <li className="vumetro">
      <span className="texto-m-fuerte vumetro__nombre">{nombre}</span>
      <span className="vumetro__luces" role="img" aria-label={pct === null ? 'Sin datos todavía' : `${pct} %`}>
        {Array.from({ length: 10 }, (_, n) => (
          <span key={n} className={`vumetro__luz${n < prendidas ? ' vumetro__luz--prendida' : ''}`} />
        ))}
      </span>
      <span className="lcd-l vumetro__pct" aria-hidden="true">{pct === null ? '--' : `${pct}%`}</span>
    </li>
  )
}

function Reparto({ reparto }: { reparto: number[] }) {
  const max = Math.max(1, ...reparto)
  return (
    <ul className="reparto" aria-label="Cuántas notas hay de cada valor, del 1 al 10">
      {reparto.map((cantidad, n) => (
        <li key={n} className={`reparto__nota${cantidad ? '' : ' reparto__nota--vacia'}`} aria-label={`${cantidad} de ${n + 1}`}>
          <span className="lcd-s reparto__cantidad" aria-hidden="true">{dosCifras(cantidad)}</span>
          <span className="reparto__barra" style={{ height: `${Math.max(2, Math.round((cantidad / max) * 96))}px` }} aria-hidden="true" />
          <span className="lcd-s reparto__valor" aria-hidden="true">{n + 1}</span>
        </li>
      ))}
    </ul>
  )
}

// ── Los discos del informe se tocan (06i) ──

/** Desde dónde se abre un disco del informe: la pantalla del informe o el adelanto de La Ronda (vuelve ahí) */
const DesdeDonde = createContext<'informe' | 'ronda'>('informe')

/** A dónde lleva un disco del informe: su detalle, con lo necesario para volver al mismo bloque */
function useEnlaceADisco(): EnlaceADisco {
  const ronda = useRondaActual()
  const volver = useContext(DesdeDonde)
  return (pase, bloque, extra) => ({ to: `/ronda/${ronda.id}/disco/${pase}`, state: { volver, bloque, ...extra } })
}

/** Un disco que el informe nombra: abre su detalle. Sin pase (la base todavía no lo mandaba), queda el texto. */
function ADisco({ pase, bloque, className = 'informe__link', extra, children }: { pase?: string; bloque: string; className?: string; extra?: object; children: ReactNode }) {
  const enlace = useEnlaceADisco()
  if (!pase) return <span className={className === 'informe__link' ? undefined : className}>{children}</span>
  const { to, state } = enlace(pase, bloque, extra)
  return <Link className={className} to={to} state={state}>{children}</Link>
}

/** Al llegar (o volver de un disco), baja al bloque donde estabas */
function useBajarAlBloque(bloque?: string) {
  useEffect(() => {
    if (bloque) document.getElementById(bloque)?.scrollIntoView({ block: 'start' })
  }, [bloque])
}

function Podio({ podio }: { podio: DatosInforme['podio'] }) {
  return (
    <ol className="puestos">
      {puestos(podio).map(({ puesto, discos }) => (
        <Puesto key={puesto} posicion={String(puesto)} discos={discos} bloque="podio" linea={(d) => (d.de_nombre ? `DE ${nombreCorto(d.de_nombre).toUpperCase()}` : '')} />
      ))}
    </ol>
  )
}

/**
 * Un puesto del podio o el fondo. Con un disco, abre el disco. Empatado ("A Different Age y 3 más · 4 EMPATADOS"),
 * se despliega la lista de los empatados y cada uno abre su disco (Figma 06i).
 */
function Puesto({ posicion, discos, bloque, linea }: { posicion: string; discos: DiscoDelInforme[]; bloque: string; linea: (d: DiscoDelInforme) => string }) {
  const [abierto, setAbierto] = useState(false)
  const d = discos[0]
  const empate = discos.length > 1
  const contenido = (
    <>
      <span className="puesto__posicion" aria-label={`Puesto ${posicion}`}>{posicion}</span>
      <span className="puesto__caja"><CajaCD tapa={d.tapa_url} titulo={d.titulo} /></span>
      <span className="puesto__datos">
        <span className={`texto-m-fuerte puesto__titulo${empate ? ' puesto__titulo--empate' : ''}`}>{empate ? `${d.titulo} y ${discos.length - 1} más` : d.titulo}</span>
        <span className="lcd-s">{empate ? `${discos.length} EMPATADOS ${abierto ? '▴' : '▾'}` : linea(d)}</span>
      </span>
      <span className="lcd-l puesto__promedio">{conComa(d.promedio)}</span>
    </>
  )
  return (
    <li className="puestos__item">
      {empate ? (
        <button type="button" className="puesto" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}>
          {contenido}
        </button>
      ) : (
        <ADisco pase={d.pase_id} bloque={bloque} className="puesto">{contenido}</ADisco>
      )}
      {empate && abierto && (
        <ul className="empatados">
          {discos.map((x) => (
            <li key={x.pase_id}>
              <ADisco pase={x.pase_id} bloque={bloque} className="empatado">
                <span className="empatado__caja"><CajaCD tapa={x.tapa_url} titulo={x.titulo} /></span>
                <span className="puesto__datos">
                  <span className="texto-m-fuerte puesto__titulo">{x.titulo}</span>
                  <span className="lcd-s">{linea(x)}</span>
                </span>
                <span className="lcd-l empatado__flecha" aria-hidden="true">→</span>
              </ADisco>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

/** "MÁS ALTA  9 · ARTAUD, CLICS MODERNOS Y 4 MÁS ▾": a la vista dos y el resto se despliega abajo (06i) */
function LineaExtremo({ rotulo, extremo: e }: { rotulo: string; extremo: Extremo }) {
  const [abierto, setAbierto] = useState(false)
  const discos = discosDelExtremo(e)
  const mas = yMas(discos.length)
  return (
    <>
      <p className="mono-s">
        {rotulo}&nbsp; {e.puntaje} ·{' '}
        {discos.slice(0, EXTREMOS_A_LA_VISTA).map((d, n) => (
          <Fragment key={d.pase_id ?? d.titulo}>
            {n > 0 && ', '}
            <ADisco pase={d.pase_id} bloque="extremos">{d.titulo.toUpperCase()}</ADisco>
          </Fragment>
        ))}
        {mas && (
          <>
            {' '}
            <button type="button" className="informe__mas" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}>
              {mas} {abierto ? '▴' : '▾'}
            </button>
          </>
        )}
      </p>
      {abierto && (
        <ul className="extremos__desplegado">
          {discos.slice(EXTREMOS_A_LA_VISTA).map((d) => (
            <li key={d.pase_id ?? d.titulo} className="mono-s">
              <ADisco pase={d.pase_id} bloque="extremos">{d.titulo.toUpperCase()}</ADisco>
              {d.pase_id && <span aria-hidden="true"> →</span>}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Discordia({ disco: d }: { disco: DatosInforme['discordia'][number] }) {
  return (
    <ADisco pase={d.pase_id} bloque="discordia" className="discordia">
      <span className="discordia__tapa">
        {d.tapa_url ? <img src={d.tapa_url} alt="" loading="lazy" /> : <span className="cartel-s">{d.titulo}</span>}
      </span>
      <div className="discordia__datos">
        <p className="texto-s">
          <strong className="discordia__titulo">{d.titulo}</strong> · {d.artista}
          {d.de_nombre ? ` · lo pasó ${nombreCorto(d.de_nombre)}` : ''}
        </p>
        <dl className="numeros-lcd">
          <NumeroLcd rotulo={d.baja.sigla} valor={dosCifras(d.baja.puntaje)} />
          <NumeroLcd rotulo={d.alta.sigla} valor={dosCifras(d.alta.puntaje)} />
        </dl>
        <p className="texto-m-fuerte discordia__frase">
          {d.puntos} {d.puntos === 1 ? 'punto' : 'puntos'} de diferencia.{d.puntos <= 4 ? ' En una ronda de tibios, es un escándalo.' : ' Se armó.'}
        </p>
      </div>
    </ADisco>
  )
}

/**
 * Figma 06e · El adelanto del informe en La Ronda (HU-22, #114): el podio, la compatibilidad (solo los vúmetros)
 * y la discordia (solo el primero). Cada bloque aparece si alcanza su mínimo (RN-12); si no, no está.
 */
export function AdelantoInforme({ informe: i }: { informe: DatosInforme }) {
  const hayCerrados = i.faltan_cerrados === 0
  const compatibles = esManoAMano(i) ? [] : i.compatibilidad.filter((p) => p.pct !== null)
  const desde = useLocation().state as { bloque?: string } | null
  useBajarAlBloque(desde?.bloque)
  if (!hayCerrados && compatibles.length === 0) return null
  return (
    <DesdeDonde.Provider value="ronda">
    <div className="adelanto-informe">
      {hayCerrados && i.podio.length > 0 && (
        <Bloque id="podio" titulo="El podio">
          <Podio podio={i.podio} />
        </Bloque>
      )}
      {compatibles.length > 0 && (
        <Bloque titulo="Compatibilidad" bajada="Qué tanto ordenan los discos igual, de a dos.">
          <ul className="vumetros">
            {compatibles.map((p) => (
              <FilaVumetro key={`${p.a.sigla}-${p.b.sigla}`} nombre={`${nombreCorto(p.a.nombre)} × ${nombreCorto(p.b.nombre)}`} pct={p.pct} />
            ))}
          </ul>
        </Bloque>
      )}
      {hayCerrados && i.discordia.length > 0 && (
        <Bloque id="discordia" titulo="La discordia">
          <Discordia disco={i.discordia[0]} />
        </Bloque>
      )}
    </div>
    </DesdeDonde.Provider>
  )
}

function Compatibilidad({ pares }: { pares: DatosInforme['compatibilidad'] }) {
  const conDatos = pares.filter((p) => p.pct !== null)
  const minFaltan = Math.min(...pares.map((p) => p.faltan))
  return (
    <>
      <ul className="vumetros">
        {pares.map((p) => (
          <FilaVumetro key={`${p.a.sigla}-${p.b.sigla}`} nombre={`${nombreCorto(p.a.nombre)} × ${nombreCorto(p.b.nombre)}`} pct={p.pct} />
        ))}
      </ul>
      {conDatos.length > 0 ? (
        <>
          <p className="mono-s">
            {conDatos.map((p, n) => (
              <span key={`${p.a.sigla}-${p.b.sigla}`}>
                {n > 0 && <br />}
                {p.a.sigla} × {p.b.sigla}
                {p.une && <> · LOS UNE <ADisco pase={p.une.pase_id} bloque="compatibilidad">{p.une.titulo.toUpperCase()}</ADisco></>}
                {p.separa && <> · LOS SEPARA <ADisco pase={p.separa.pase_id} bloque="compatibilidad">{p.separa.titulo.toUpperCase()}</ADisco></>}
              </span>
            ))}
          </p>
          <p className="texto-s">Sale de pocos discos por par: es para reírse, no para decidir amistades.</p>
        </>
      ) : (
        pares.length > 0 && <p className="mono-s">{faltan.enComun(minFaltan)}</p>
      )}
    </>
  )
}

/** Figma 06f · La puntería: chips para elegir a quién mirar, la diana con sus dardos y una fila por quien le pasa */
function Punteria({ informe: i, inicial }: { informe: DatosInforme; inicial?: string }) {
  const p = i.punteria
  const medidos = p.tiros.filter((t) => t.diferencia !== null)
  const manoAMano = esManoAMano(i)
  const [blanco, setBlanco] = useState(() =>
    inicial && i.integrantes.some((x) => x.sigla === inicial) ? inicial : (medidos[0]?.a ?? i.integrantes[0]?.sigla ?? ''),
  )
  const quien = i.integrantes.find((x) => x.sigla === blanco)
  // Los que le pasan a este blanco, en el orden de la ronda: cada uno tiene su porción de la diana y su color
  const tiros = p.tiros.filter((t) => t.a === blanco)
  const deQuien = i.integrantes.filter((x) => tiros.some((t) => t.de === x.sigla))
  const dardos: DardoEnDiana[] = deQuien.flatMap((x, porcion) => {
    const suyos = p.dardos.filter((d) => d.a === blanco && d.de === x.sigla)
    return suyos.map((d, n) => ({ ...d, ...posicionDardo(d.z, n, suyos.length, porcion, deQuien.length), color: colorDe(i.integrantes, x.sigla) }))
  })
  const frase = frasePunteria(p)
  const enlace = useEnlaceADisco()
  // Al volver de un disco, la puntería sigue mirando al mismo
  const alDisco: EnlaceADisco = (pase, bloque) => enlace(pase, bloque, { blanco })

  return (
    <>
      <div className="punteria__blancos" role="group" aria-label="A quién mirar">
        {i.integrantes.map((x) => (
          <button key={x.sigla} type="button" className={`chip${x.sigla === blanco ? ' chip--activo' : ''}`} aria-pressed={x.sigla === blanco} onClick={() => setBlanco(x.sigla)}>
            A {nombreCorto(x.nombre)}
          </button>
        ))}
      </div>
      <div className="punteria__diana">
        <Diana
          key={blanco}
          dardos={dardos}
          enlace={alDisco}
          apagada={medidos.length === 0}
          etiqueta={quien ? `La diana de ${nombreCorto(quien.nombre)}: ${dardos.length} discos` : 'La diana'}
        />
      </div>
      {medidos.length === 0 ? (
        <p className="mono-s">CADA TIRO SE MIDE CUANDO UNO LE PASÓ 5 DISCOS AL OTRO Y LOS ESCUCHÓ.</p>
      ) : (
        <>
          {deQuien.some((x) => dardos.some((d) => d.de === x.sigla)) && (
            <ul className="punteria__leyenda">
              {deQuien.filter((x) => dardos.some((d) => d.de === x.sigla)).map((x) => (
                <li key={x.sigla} className="mono-s">
                  <span className={`dardo-muestra dardo--${colorDe(i.integrantes, x.sigla)}`} aria-hidden="true" /> DE {nombreCorto(x.nombre).toUpperCase()}
                </li>
              ))}
            </ul>
          )}
          <p className="mono-s">CENTRO: MUY ARRIBA DE SU PROMEDIO · PUNTEADA: SU PROMEDIO · BORDE: MUY ABAJO</p>
          <ul className="punteria__tiros">
            {[...tiros].sort((a, b) => (b.diferencia ?? -99) - (a.diferencia ?? -99)).map((t) => (
              <li key={t.de} className="punteria__tiro">
                <p className="punteria__arriba">
                  <span className="texto-m-fuerte">De {nombreCorto(t.de_nombre)}</span>
                  {!manoAMano && etiquetaTiro(t.diferencia) && <span className="mono-s punteria__etiqueta">{etiquetaTiro(t.diferencia)}</span>}
                </p>
                {t.le_pone != null && t.a_todo != null && <p className="mono-s">{lineaTiro(t, p.tiros, manoAMano)}</p>}
                <p className="mono-s">
                  {t.diferencia === null || !t.mejor || !t.errado
                    ? faltanTiro(t.faltan, t.de_nombre)
                    : (
                        <>
                          MEJOR TIRO: <ADisco pase={t.mejor.pase_id} bloque="punteria" extra={{ blanco }}>{t.mejor.titulo.toUpperCase()}</ADisco> ({t.mejor.puntaje}) · ERRADO:{' '}
                          <ADisco pase={t.errado.pase_id} bloque="punteria" extra={{ blanco }}>{t.errado.titulo.toUpperCase()}</ADisco> ({t.errado.puntaje})
                        </>
                      )}
                </p>
              </li>
            ))}
          </ul>
          {frase && <p className="texto-s">{frase}</p>}
        </>
      )}
    </>
  )
}

/**
 * "MAXI LE PONE 6,93 A LO DE MANU · A TODO, 6,73", con dos decimales como la placa. Mano a mano no hay "a todo"
 * que comparar: "MAXI LE PONE 6,93 A LO DE FACU · FACU A LO DE MAXI, 7,24".
 */
function lineaTiro(t: DatosInforme['punteria']['tiros'][number], tiros: DatosInforme['punteria']['tiros'], manoAMano: boolean) {
  const a = nombreCorto(t.a_nombre).toUpperCase()
  const de = nombreCorto(t.de_nombre).toUpperCase()
  const ida = `${a} LE PONE ${dosDecimales(t.le_pone!)} A LO DE ${de}`
  if (!manoAMano) return `${ida} · A TODO, ${dosDecimales(t.a_todo!)}`
  const vuelta = tiros.find((x) => x.de === t.a && x.a === t.de)?.le_pone
  return `${ida} · ${de} A LO DE ${a}, ${vuelta == null ? '--' : dosDecimales(vuelta)}`
}

function TarjetaCita({ cita: c, bloque, marino = false }: { cita: Cita; bloque: string; marino?: boolean }) {
  return (
    <ADisco pase={c.pase_id} bloque={bloque} className="informe__cita-link">
      <figure className={`aviso informe__cita${marino ? ' informe__cita--marino' : ''}`}>
        <figcaption className="mono-s aviso__rotulo">
          {nombreCorto(c.nombre).toUpperCase()} · {c.puntaje} A {c.titulo.toUpperCase()}
        </figcaption>
        <blockquote className="aviso__texto">“{c.comentario}”</blockquote>
      </figure>
    </ADisco>
  )
}

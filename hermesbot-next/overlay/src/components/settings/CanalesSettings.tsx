// OpenBot: Ajustes > Funciones > Bots en WhatsApp y Telegram (server/canales, server/routes/canales.ts).
// Textos en español directamente: esta parte es solo de OpenBot.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { api } from "@/state/api";
import { SETTINGS_INPUT, SettingRow, SettingsGroup, SettingsRows, Switch } from "../SettingsPrimitives";

type Canal = "whatsapp" | "telegram";
interface Avisos { permisos: boolean; terminadas: boolean; fallos: boolean }
interface Estado {
  conexiones: { whatsapp: { conectado: boolean; numero: string | null }; telegram: { conectado: boolean; usuario: string | null } };
  personasOpenbot: Array<{ clave: string; nombre: string }>;
  personas: Array<{ id: string; nombre: string; clave: string | null; whatsapp: string | null; telegram: boolean; avisos: Avisos; avisosPor: Canal | null }>;
  bots: Array<{
    id: string; name: string; principal: boolean; jefe: boolean; whatsapp: boolean; telegram: boolean;
    contactoPropio: { activo: boolean; tokenPuesto: boolean; estado: string; error: string | null; usuario: string | null };
  }>;
}
type Conexion = "apagado" | "conectando" | "esperando-qr" | "conectado" | "error";
interface EstadoConexiones {
  telegram: { estado: Conexion; cuenta?: string; error?: string; activo: boolean; tokenPuesto: boolean; tokenDeEntorno: boolean };
  whatsapp: { estado: Conexion; cuenta?: string; error?: string; qr?: string; activo: boolean; vinculado: boolean; disponible: boolean };
}
interface Codigo { persona?: string; codigo: string; expira: number; whatsapp: string | null; telegram: string | null; telegramPropios: Array<{ bot: string; enlace: string }> }

const nota = "text-[12px] leading-5 text-ink-secondary";
const fallo = (texto?: string | null) => (texto ? <p role="alert" className="text-[12px] text-danger">{texto}</p> : null);
const SELECT = `${SETTINGS_INPUT} w-auto max-w-full pr-6`;
const AVISOS: Array<{ id: keyof Avisos; titulo: string; linea: string }> = [
  { id: "permisos", titulo: "Permisos y preguntas", linea: "Cuando un bot necesita tu permiso o te pregunta algo en cualquier conversación. Contestas desde el móvil." },
  { id: "terminadas", titulo: "Trabajos terminados", linea: "Cuando un bot termina un trabajo o una rutina en otra conversación." },
  { id: "fallos", titulo: "Fallos", linea: "Cuando una rutina o un trabajo falla." },
];

function Enlace({ titulo, url, pie }: { titulo: string; url: string; pie: string }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-hairline/40 p-3">
      <div className="shrink-0 rounded-md bg-white p-2"><QRCodeSVG value={url} size={112} /></div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="text-[13px] font-medium text-ink">{titulo}</div>
        <p className={nota}>{pie}</p>
        <a href={url} target="_blank" rel="noreferrer" className="break-all text-[12px] text-accent underline">{url}</a>
      </div>
    </div>
  );
}

function PanelCodigo({ codigo, nombre, cerrar }: { codigo: Codigo; nombre: string; cerrar: () => void }) {
  const minutos = Math.max(1, Math.round((codigo.expira - Date.now()) / 60000));
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-accent/40 bg-accent/5 p-3">
      <div className="text-[13px] text-ink">
        Código para vincular a <strong>{nombre}</strong>: <span className="ml-1 rounded-md bg-app px-2 py-0.5 font-mono text-[16px] tracking-wider">{codigo.codigo}</span>
        <span className={`${nota} ml-2`}>(vale {minutos} min, una sola vez)</span>
      </div>
      <p className={nota}>Desde el móvil de {nombre}, manda este código al bot. Lo más fácil: escanea un código QR con la cámara y pulsa enviar; el mensaje ya va escrito.</p>
      <div className="flex flex-col gap-2">
        {codigo.whatsapp && <Enlace titulo="WhatsApp" url={codigo.whatsapp} pie="Abre el chat con el número de OpenBot con el código escrito." />}
        {codigo.telegram && <Enlace titulo="Telegram (contacto general)" url={codigo.telegram} pie="Abre el bot de Telegram; pulsa «Iniciar»." />}
        {codigo.telegramPropios.map((p) => <Enlace key={p.enlace} titulo={`Telegram · ${p.bot}`} url={p.enlace} pie="Vale también para los demás contactos: con una vez basta." />)}
      </div>
      {!codigo.whatsapp && !codigo.telegram && <p className={nota}>Ni WhatsApp ni Telegram están conectados todavía. Conéctalos en el paso 1 de «Bots en WhatsApp y Telegram» y saca otro código.</p>}
      <div><button type="button" className="ui-button" onClick={cerrar}>Hecho</button></div>
    </div>
  );
}

function ContactoPropio({ bot, ocupado, enviar }: { bot: Estado["bots"][number]; ocupado: boolean; enviar: (path: string, method: string, body?: unknown) => Promise<boolean> }) {
  const [abierto, setAbierto] = useState(false);
  const [token, setToken] = useState("");
  const cp = bot.contactoPropio;
  const estado = cp.estado === "conectado" ? `Conectado como @${cp.usuario}` : cp.activo ? (cp.estado === "error" ? "Hay un problema" : "Conectando…") : cp.tokenPuesto ? "Apagado" : "Sin crear";
  return (
    <div className="flex flex-col gap-2 px-3 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[13px] text-ink">{bot.name}{bot.principal ? " · principal" : bot.jefe ? " · jefe" : ""}</div>
          <div className={nota}>{estado}</div>
          {fallo(cp.estado === "error" ? cp.error : null)}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {cp.tokenPuesto && <Switch checked={cp.activo} aria-label={`Contacto propio de ${bot.name}`} disabled={ocupado} onClick={() => void enviar("/api/canales", "PATCH", { contactoPropio: { [bot.id]: !cp.activo } })} />}
          <button type="button" className="ui-button" onClick={() => setAbierto(!abierto)}>{cp.tokenPuesto ? "Cambiar" : "Crear"}</button>
        </div>
      </div>
      {abierto && (
        <div className="flex flex-col gap-2 rounded-lg border border-hairline/40 p-3">
          <ol className={`${nota} list-decimal pl-5`}>
            <li>En Telegram abre @BotFather y escribe /newbot.</li>
            <li>Ponle de nombre «{bot.name}» y un usuario que acabe en «bot» (por ejemplo, {bot.name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "")}_openbot_bot).</li>
            <li>Copia el token que te da y pégalo aquí. Si quieres, ponle también su foto con /setuserpic.</li>
          </ol>
          <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); void enviar(`/api/canales/bots/${bot.id}/telegram`, "PUT", { token }).then((ok) => { if (ok) { setToken(""); setAbierto(false); } }); }}>
            <input type="password" autoComplete="off" spellCheck={false} value={token} onChange={(e) => setToken(e.target.value)} placeholder="Token de BotFather" aria-label={`Token de Telegram de ${bot.name}`} className={`${SETTINGS_INPUT} min-w-0 flex-1`} />
            <button type="submit" className="ui-button" disabled={ocupado || !token.trim()}>Guardar</button>
            {cp.tokenPuesto && <button type="button" className="ui-button" disabled={ocupado} onClick={() => void enviar(`/api/canales/bots/${bot.id}/telegram`, "DELETE")}>Quitar contacto</button>}
          </form>
        </div>
      )}
    </div>
  );
}

function Paso({ n, titulo, hecho, children }: { n: number; titulo: string; hecho: boolean; children: ReactNode }) {
  return (
    <div className="flex gap-3 px-3 py-3">
      <div className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${hecho ? "bg-success text-white" : "bg-accent/15 text-accent"}`}>{hecho ? "✓" : n}</div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="text-[14px] font-medium text-ink">{titulo}</div>
        {children}
      </div>
    </div>
  );
}

function ConectarTelegram({ c, ocupado, poner }: { c: EstadoConexiones["telegram"]; ocupado: boolean; poner: (token: string) => Promise<boolean> }) {
  const [token, setToken] = useState("");
  const [abierto, setAbierto] = useState(false);
  if (c.estado === "conectado" && !abierto) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink">
        <span className="text-success">●</span> Telegram conectado como <strong>{c.cuenta}</strong>
        {!c.tokenDeEntorno && <button type="button" className="ui-button" onClick={() => setAbierto(true)}>Cambiar</button>}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-hairline/40 p-3">
      <div className="text-[13px] font-medium text-ink">Telegram <span className={`${nota} font-normal`}>· gratis, oficial y sin riesgo</span></div>
      {c.estado === "conectando" && c.tokenPuesto ? <p className={nota}>Conectando…</p> : null}
      {fallo(c.estado === "error" ? c.error : null)}
      {c.tokenDeEntorno ? <p className={nota}>El token viene de la variable OPENBOT_TELEGRAM_TOKEN del servidor.</p> : (
        <>
          <ol className={`${nota} list-decimal pl-5`}>
            <li>En Telegram, busca <strong>@BotFather</strong>, pulsa Iniciar y escribe <code>/newbot</code>.</li>
            <li>Ponle un nombre (por ejemplo «OpenBot») y un usuario que acabe en «bot».</li>
            <li>Copia el token que te da (números, dos puntos y letras) y pégalo aquí.</li>
          </ol>
          <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); void poner(token.trim()).then((ok) => { if (ok) { setToken(""); setAbierto(false); } }); }}>
            <input type="password" autoComplete="off" spellCheck={false} value={token} onChange={(e) => setToken(e.target.value)}
              placeholder={c.tokenPuesto ? "Token guardado (pega otro para cambiarlo)" : "Pega aquí el token de BotFather"} aria-label="Token del bot de Telegram" className={`${SETTINGS_INPUT} min-w-0 flex-1`} />
            <button type="submit" className="ui-button ui-button-primary" disabled={ocupado || !token.trim()}>Conectar</button>
            {abierto && <button type="button" className="ui-button" onClick={() => setAbierto(false)}>Cancelar</button>}
          </form>
        </>
      )}
    </div>
  );
}

function ConectarWhatsapp({ c, ocupado, accion }: { c: EstadoConexiones["whatsapp"]; ocupado: boolean; accion: (path: string, body?: unknown, method?: string) => Promise<boolean> }) {
  if (!c.disponible) return null;
  if (c.estado === "conectado") {
    return <div className="flex items-center gap-2 text-[13px] text-ink"><span className="text-success">●</span> WhatsApp conectado con <strong>{c.cuenta}</strong></div>;
  }
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-hairline/40 p-3">
      <div className="text-[13px] font-medium text-ink">WhatsApp <span className={`${nota} font-normal`}>· con un número solo para el bot</span></div>
      {fallo(c.estado === "error" ? c.error : null)}
      {c.estado === "esperando-qr" && c.qr ? (
        <div className="flex flex-col items-start gap-2">
          <p className={nota}>En el <strong>teléfono del bot</strong>: WhatsApp → Ajustes → Dispositivos vinculados → Vincular un dispositivo, y escanea este código. Cambia solo cada 20 segundos; si caduca, sale otro.</p>
          <div className="rounded-lg bg-white p-3"><QRCodeSVG value={c.qr} size={208} /></div>
          <button type="button" className="ui-button" disabled={ocupado} onClick={() => void accion("/api/grupos", { whatsapp: { activo: false } }, "PATCH")}>Cancelar</button>
        </div>
      ) : c.activo && (c.estado === "conectando" || c.estado === "apagado") ? (
        <p className={nota}>{c.vinculado ? "Conectando con WhatsApp…" : "Preparando el código QR… (tarda unos segundos)"}</p>
      ) : (
        <>
          <p className={nota}>Funciona como WhatsApp Web, que es una vía no oficial: WhatsApp puede bloquear el número. Usa una SIM o número aparte (vale un prepago o WhatsApp Business), nunca el tuyo: si vinculas tu propio número, no podrás escribirte a ti mismo.</p>
          <div>
            {c.vinculado
              ? <button type="button" className="ui-button ui-button-primary" disabled={ocupado} onClick={() => void accion("/api/grupos", { whatsapp: { activo: true } }, "PATCH")}>Volver a conectar</button>
              : <button type="button" className="ui-button ui-button-primary" disabled={ocupado} onClick={() => void accion("/api/grupos/whatsapp/vincular")}>Conectar con código QR</button>}
          </div>
        </>
      )}
    </div>
  );
}

export function CanalesSettings() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [codigo, setCodigo] = useState<(Codigo & { nombre: string; donde: "pasos" | "lista" }) | null>(null);
  const [nueva, setNueva] = useState({ clave: "", nombre: "" });
  const [conexiones, setConexiones] = useState<EstadoConexiones | null>(null);
  const [quien, setQuien] = useState("");

  const leer = useCallback(async () => {
    try {
      const [c, g] = await Promise.all([api<Estado>("/api/canales", { background: true }), api<EstadoConexiones>("/api/grupos", { background: true })]);
      setEstado(c);
      setConexiones(g);
    } catch { /* el próximo intento */ }
  }, []);
  useEffect(() => { void leer(); }, [leer]);
  // Mientras se conecta, se espera el QR o hay un código a la vista, se mira cada 2 segundos; si no, cada 10.
  const vigilando = Boolean(codigo) || Boolean(conexiones && [conexiones.telegram, conexiones.whatsapp].some((c) => c.estado === "conectando" || c.estado === "esperando-qr" || (c.activo && c.estado === "apagado")));
  useEffect(() => {
    const timer = setInterval(() => void leer(), vigilando ? 2000 : 10000);
    return () => clearInterval(timer);
  }, [vigilando, leer]);

  /** Conectar Telegram o WhatsApp (son las mismas rutas que la tarjeta de grupos). */
  const accionConexion = async (path: string, body?: unknown, method = "POST"): Promise<boolean> => {
    if (ocupado) return false;
    setOcupado(true);
    setError("");
    try {
      setConexiones(await api<EstadoConexiones>(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }));
      void leer();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo conectar.");
      void leer();
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const enviar = async (path: string, method: string, body?: unknown): Promise<boolean> => {
    if (ocupado) return false;
    setOcupado(true);
    setError("");
    try {
      const out = await api<Estado & { estado?: Estado }>(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      setEstado(out.estado ?? out);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
      void leer();
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const anadir = async (dato = nueva, donde: "pasos" | "lista" = "lista") => {
    const elegida = estado?.personasOpenbot.find((p) => p.clave === dato.clave);
    const nombre = (dato.nombre || elegida?.nombre || "").trim();
    if (!nombre) { setError("Elige quién es o escribe un nombre."); return; }
    setOcupado(true);
    setError("");
    try {
      const out = await api<Codigo & { estado: Estado }>("/api/canales/personas", { method: "POST", body: JSON.stringify({ nombre, ...(elegida ? { clave: elegida.clave } : {}) }) });
      setEstado(out.estado);
      setCodigo({ ...out, nombre, donde });
      setNueva({ clave: "", nombre: "" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo añadir.");
    } finally {
      setOcupado(false);
    }
  };

  const otroCodigo = async (id: string, nombre: string, donde: "pasos" | "lista" = "lista") => {
    try { setCodigo({ ...(await api<Codigo>(`/api/canales/personas/${id}/codigo`, { method: "POST" })), persona: id, nombre, donde }); } catch (e) { setError(e instanceof Error ? e.message : "No se pudo sacar el código."); }
  };

  if (!estado) return null;
  const { conexiones: cx } = estado;
  const ninguno = !estado.bots.some((b) => b.whatsapp || b.telegram);
  const conectado = cx.telegram.conectado || cx.whatsapp.conectado;
  const vinculados = estado.personas.filter((p) => p.telegram || p.whatsapp);
  const sinVincular = estado.personas.find((p) => !p.telegram && !p.whatsapp);
  const principal = estado.bots.find((b) => b.principal) ?? estado.bots.find((b) => b.jefe);

  return (
    <>
      <SettingsGroup block="openbot-canales" label="Bots en WhatsApp y Telegram"
        description={<p className={nota}>Habla con tus bots desde el móvil igual que en la app: mismas herramientas, misma memoria. Te escriben ahí sus respuestas, recordatorios y resultados, y te piden permiso cuando lo necesitan. Lo hablado queda en la app, en una conversación «Telegram · Nombre» o «WhatsApp · Nombre».</p>}
        footnote={error ? fallo(error) : null}>
        <SettingsRows>
          <Paso n={1} titulo="Conecta Telegram, WhatsApp o los dos" hecho={conectado}>
            {conexiones && <ConectarTelegram c={conexiones.telegram} ocupado={ocupado} poner={(t) => accionConexion("/api/grupos/telegram/token", { token: t }, "PUT")} />}
            {conexiones && <ConectarWhatsapp c={conexiones.whatsapp} ocupado={ocupado} accion={accionConexion} />}
          </Paso>
          <Paso n={2} titulo="Vincula tu móvil" hecho={vinculados.length > 0}>
            {!conectado ? <p className={nota}>Primero conecta Telegram o WhatsApp en el paso 1.</p> : vinculados.length > 0 ? (
              <div className="flex flex-col gap-1">
                {vinculados.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center gap-2 text-[13px] text-ink">
                    <span className="text-success">●</span> <strong>{p.nombre}</strong>
                    <span className={nota}>{[p.telegram ? "Telegram" : null, p.whatsapp ? `WhatsApp (${p.whatsapp})` : null].filter(Boolean).join(" y ")}</span>
                    {((!p.telegram && cx.telegram.conectado) || (!p.whatsapp && cx.whatsapp.conectado)) && (
                      <button type="button" className="ui-button" disabled={ocupado} onClick={() => void otroCodigo(p.id, p.nombre, "pasos")}>Vincular {p.telegram ? "WhatsApp" : "Telegram"} también</button>
                    )}
                  </div>
                ))}
                {codigo?.donde === "pasos" && vinculados.some((p) => p.id === codigo.persona) ? <PanelCodigo codigo={codigo} nombre={codigo.nombre} cerrar={() => setCodigo(null)} /> : null}
              </div>
            ) : sinVincular ? (
              <div className="flex flex-col gap-2">
                <div><button type="button" className="ui-button ui-button-primary" disabled={ocupado} onClick={() => void otroCodigo(sinVincular.id, sinVincular.nombre, "pasos")}>Vincular el móvil de {sinVincular.nombre}</button></div>
                {codigo?.donde === "pasos" && codigo.persona === sinVincular.id ? <PanelCodigo codigo={codigo} nombre={codigo.nombre} cerrar={() => setCodigo(null)} /> : null}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <p className={nota}>Te saldrá un código QR: lo escaneas con la cámara del móvil, se abre el chat con el código ya escrito y pulsas enviar.</p>
                <div className="flex flex-wrap items-center gap-2">
                  {estado.personasOpenbot.length > 1 && (
                    <select className={SELECT} value={quien || estado.personasOpenbot[0]!.clave} onChange={(e) => setQuien(e.target.value)} aria-label="Quién eres">
                      {estado.personasOpenbot.map((o) => <option key={o.clave} value={o.clave}>{o.nombre}</option>)}
                    </select>
                  )}
                  <button type="button" className="ui-button ui-button-primary" disabled={ocupado} onClick={() => {
                    const clave = quien || estado.personasOpenbot[0]?.clave || "";
                    const elegida = estado.personasOpenbot.find((o) => o.clave === clave);
                    void anadir({ clave, nombre: elegida && !/^Dueño/.test(elegida.nombre) ? "" : "Yo" }, "pasos");
                  }}>Vincular mi móvil</button>
                </div>
                </div>
            )}
          </Paso>
          <Paso n={3} titulo="Escríbele" hecho={false}>
            {vinculados.length === 0 ? <p className={nota}>Cuando tu móvil esté vinculado, escríbele como a cualquier contacto.</p> : (
              <div className={`${nota} flex flex-col gap-1`}>
                <p>
                  {cx.telegram.usuario && <>En Telegram: <a className="text-accent underline" href={`https://t.me/${cx.telegram.usuario}`} target="_blank" rel="noreferrer">@{cx.telegram.usuario}</a>. </>}
                  {cx.whatsapp.numero && <>En WhatsApp: <a className="text-accent underline" href={`https://wa.me/${cx.whatsapp.numero}`} target="_blank" rel="noreferrer">+{cx.whatsapp.numero}</a>.</>}
                </p>
                <p>Te contesta {principal ? `«${principal.name}»` : "tu bot principal"}. Para hablar con otro, escribe <strong>/bots</strong> o <strong>@Nombre</strong> (por ejemplo «@Tareas recuérdame…»). <strong>/nuevo</strong> empieza una conversación limpia y <strong>/parar</strong> detiene lo que esté haciendo.</p>
                <p>Notas de voz, fotos y archivos también valen.</p>
              </div>
            )}
          </Paso>
        </SettingsRows>
      </SettingsGroup>

      <SettingsGroup block="openbot-canales-bots" label="Qué bots puedes usar desde el móvil (opcional)"
        description={<p className={nota}>{ninguno ? `Ahora mismo te atiende solo ${principal ? `«${principal.name}»` : "el bot principal"}. ` : ""}Enciende los que quieras tener a mano en el móvil; con «/bots» o «@Nombre» cambias entre ellos.</p>}>
        <SettingsRows>
          {estado.bots.map((b) => (
            <SettingRow key={b.id} title={b.name} tag={b.principal ? "Principal" : b.jefe ? "Jefe" : undefined}>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-[12px] text-ink-secondary">WhatsApp
                  <Switch checked={b.whatsapp} aria-label={`${b.name} en WhatsApp`} disabled={ocupado} onClick={() => void enviar("/api/canales", "PATCH", { bots: { [b.id]: { whatsapp: !b.whatsapp } } })} />
                </label>
                <label className="flex items-center gap-2 text-[12px] text-ink-secondary">Telegram
                  <Switch checked={b.telegram} aria-label={`${b.name} en Telegram`} disabled={ocupado} onClick={() => void enviar("/api/canales", "PATCH", { bots: { [b.id]: { telegram: !b.telegram } } })} />
                </label>
              </div>
            </SettingRow>
          ))}
        </SettingsRows>
      </SettingsGroup>

      <SettingsGroup block="openbot-canales-personas" label="Quién puede hablar con los bots (opcional)"
        description={<p className={nota}>Solo contestan a las personas de esta lista. A quien no está, el bot solo le explica cómo vincularse; no ve nada más. Aquí añades a otra persona (por ejemplo tu pareja) y eliges qué avisos le llegan.</p>}>
        <SettingsRows>
          {estado.personas.map((p) => (
            <div key={p.id} className="flex flex-col gap-2 px-3 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[14px] font-medium text-ink">{p.nombre}</div>
                  <div className={nota}>
                    WhatsApp: {p.whatsapp ?? "sin vincular"} · Telegram: {p.telegram ? "vinculado" : "sin vincular"}
                    {!p.clave && estado.personasOpenbot.length > 1 ? " · sus mensajes salen como del dueño" : ""}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap justify-end gap-2">
                  <button type="button" className="ui-button" disabled={ocupado} onClick={() => void otroCodigo(p.id, p.nombre)}>{p.whatsapp || p.telegram ? "Vincular otro móvil" : "Sacar código"}</button>
                  <button type="button" className="ui-button" disabled={ocupado} onClick={() => { if (window.confirm(`¿Quitar a ${p.nombre}? Dejará de poder hablar con los bots desde el móvil. Sus conversaciones siguen en la app.`)) void enviar(`/api/canales/personas/${p.id}`, "DELETE"); }}>Quitar</button>
                </div>
              </div>
              {codigo?.donde === "lista" && codigo.persona === p.id ? <PanelCodigo codigo={codigo} nombre={p.nombre} cerrar={() => setCodigo(null)} /> : null}
              <div className="flex flex-col gap-1 rounded-lg bg-app/60 p-2">
                <div className="text-[12px] font-medium text-ink-secondary">Avisos que le llegan al móvil (además de las respuestas de sus conversaciones)</div>
                {AVISOS.map((a) => (
                  <SettingRow key={a.id} title={a.titulo} subtitle={a.linea}>
                    <Switch checked={p.avisos[a.id]} aria-label={`${a.titulo} para ${p.nombre}`} disabled={ocupado} onClick={() => void enviar("/api/canales", "PATCH", { persona: { id: p.id, avisos: { [a.id]: !p.avisos[a.id] } } })} />
                  </SettingRow>
                ))}
                {p.whatsapp && p.telegram && (
                  <SettingRow title="Los avisos llegan por">
                    <select className={SELECT} value={p.avisosPor ?? "whatsapp"} disabled={ocupado} onChange={(e) => void enviar("/api/canales", "PATCH", { persona: { id: p.id, avisosPor: e.target.value } })} aria-label="Por dónde llegan los avisos">
                      <option value="whatsapp">WhatsApp</option>
                      <option value="telegram">Telegram</option>
                    </select>
                  </SettingRow>
                )}
              </div>
            </div>
          ))}
          <div className="flex flex-col gap-2 px-3 py-3">
            <div className="text-[13px] font-medium text-ink">Añadir a alguien</div>
            <div className="flex flex-wrap items-center gap-2">
              {estado.personasOpenbot.length > 0 && (
                <select className={SELECT} value={nueva.clave} onChange={(e) => setNueva({ clave: e.target.value, nombre: "" })} aria-label="Quién es en OpenBot">
                  <option value="">Elige quién es…</option>
                  {estado.personasOpenbot.map((o) => <option key={o.clave} value={o.clave}>{o.nombre}</option>)}
                </select>
              )}
              {!nueva.clave && <input value={nueva.nombre} onChange={(e) => setNueva({ clave: "", nombre: e.target.value })} placeholder="Nombre" maxLength={60} aria-label="Nombre" className={`${SETTINGS_INPUT} w-48`} />}
              <button type="button" className="ui-button ui-button-primary" disabled={ocupado} onClick={() => void anadir()}>Añadir y sacar código</button>
            </div>
            {codigo && !codigo.persona && <PanelCodigo codigo={codigo} nombre={codigo.nombre} cerrar={() => setCodigo(null)} />}
          </div>
        </SettingsRows>
      </SettingsGroup>

      <SettingsGroup block="openbot-canales-propios" label="Contacto propio de cada bot en Telegram (avanzado)"
        description={<p className={nota}>Cada bot puede ser un contacto más en tu Telegram, con su nombre y su foto: ahí solo habla ese bot. Cada uno necesita su propio bot nuevo en @BotFather, distinto del de arriba. No hace falta para nada más.</p>}>
        <SettingsRows>
          {estado.bots.map((b) => <ContactoPropio key={b.id} bot={b} ocupado={ocupado} enviar={enviar} />)}
        </SettingsRows>
      </SettingsGroup>
    </>
  );
}

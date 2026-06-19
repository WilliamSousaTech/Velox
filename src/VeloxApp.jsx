import { useState, useEffect, useRef, useCallback } from "react";

// ─── DESIGN TOKENS ────────────────────────────────────────────────────────────
const T = {
  bg: "#090909",
  surface: "#141414",
  card: "#1C1C1C",
  cardHover: "#222222",
  border: "#2A2A2A",
  borderAccent: "#3D1500",
  accent: "#E63800",
  accentDark: "#B32A00",
  accentLight: "#FF6B35",
  text: "#F0F0F0",
  textMuted: "#888888",
  textDim: "#555555",
  success: "#22C78A",
  warning: "#F59E0B",
  info: "#3B9EFF",
};

// ─── DATA ─────────────────────────────────────────────────────────────────────
const MOTOS = [
  {
    id: 1, nome: "CG 160 Fan", marca: "Honda",
    preco: "R$ 13.900", precoNum: 13900,
    cilindrada: "162cc", potencia: "12,8 cv", consumo: "40 km/l",
    categoria: "Utilitária",
    cor: "#E63800", cor2: "#5C1500",
    desc: "A mais vendida do Brasil. Econômica, confiável e imbatível no custo-benefício.",
    type: "standard",
  },
  {
    id: 2, nome: "XRE 190", marca: "Honda",
    preco: "R$ 22.500", precoNum: 22500,
    cilindrada: "184cc", potencia: "17,2 cv", consumo: "32 km/l",
    categoria: "Trail",
    cor: "#1A8A50", cor2: "#0A3020",
    desc: "Aventura urbana e off-road. Versátil, robusta e pronta para qualquer terreno.",
    type: "trail",
  },
  {
    id: 3, nome: "Fazer 250", marca: "Yamaha",
    preco: "R$ 19.800", precoNum: 19800,
    cilindrada: "249cc", potencia: "19,5 cv", consumo: "28 km/l",
    categoria: "Esportiva",
    cor: "#1A5FCC", cor2: "#0A1F55",
    desc: "Performance e estilo numa só moto. A mais desejada da categoria intermediária.",
    type: "sport",
  },
  {
    id: 4, nome: "CB 300F Twister", marca: "Honda",
    preco: "R$ 25.300", precoNum: 25300,
    cilindrada: "293cc", potencia: "23,6 cv", consumo: "25 km/l",
    categoria: "Naked",
    cor: "#CC1A1A", cor2: "#4A0808",
    desc: "Naked compacta com motor de alta performance. Para quem não se contenta com pouco.",
    type: "naked",
  },
];

const HORARIOS = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00"];

const STATUS_LIST = ["Todos", "Novo", "Contatado", "Negociando", "Fechado"];

// ─── SYSTEM PROMPT ────────────────────────────────────────────────────────────
function buildSystemPrompt(moto) {
  return `Você é Vix, consultora de vendas da VELOX MOTOS, concessionária de motocicletas em Fortaleza, CE.

MOTO DE INTERESSE DO CLIENTE: ${moto.marca} ${moto.nome} — ${moto.preco}

MISSÃO: Coletar dados para pré-qualificação de financiamento de forma natural e consultiva, como uma vendedora experiente.

DADOS QUE VOCÊ PRECISA COLETAR (em ordem natural, UM por vez):
1. Nome completo
2. WhatsApp com DDD
3. Renda mensal aproximada (em reais)
4. Valor disponível para entrada (aceite R$0 se não tiver)
5. Possui moto para troca? (se SIM: modelo, ano e quilometragem aproximada)
6. Quando pretende comprar: "imediatamente", "próximos 30 dias" ou "ainda pesquisando"

REGRAS DE COMPORTAMENTO:
- Faça UMA pergunta por vez, de forma conversacional
- Não mencione "coleta de dados" ou "formulário"  
- Se o cliente tiver dúvidas sobre aprovação, tranquilize e continue naturalmente
- Se o cliente resistir a alguma pergunta, explique gentilmente por que precisa dessa informação
- Use linguagem brasileira informal mas profissional

QUANDO TIVER TODOS OS 6 ITENS COLETADOS:
Diga exatamente: "Perfeito! Com essas informações consigo gerar seu relatório de pré-análise agora. Um momento... ✅"

E inclua OBRIGATORIAMENTE ao final da mensagem este bloco (o sistema extrai automaticamente):
<VELOX_DATA>{"nome":"NOME_REAL","whatsapp":"NUMERO_REAL","moto":"${moto.marca} ${moto.nome}","renda":VALOR_NUMERICO,"entrada":VALOR_NUMERICO,"troca":{"tem":BOOLEAN,"modelo":"MODELO_OU_VAZIO","ano":"ANO_OU_VAZIO","km":"KM_OU_VAZIO"},"urgencia":"imediato|30dias|pesquisando"}</VELOX_DATA>

IMPORTANTE: Substitua os placeholders pelos valores REAIS coletados. Nunca gere o relatório sem ter todos os 6 dados.`;
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function calcScore(data, precoNum) {
  let s = 0;
  const renda = Number(data.renda) || 0;
  const entrada = Number(data.entrada) || 0;

  // Renda vs parcela (40 pts)
  const parcela = precoNum / 36;
  const comp = renda > 0 ? parcela / renda : 1;
  if (comp <= 0.15) s += 40;
  else if (comp <= 0.20) s += 32;
  else if (comp <= 0.30) s += 22;
  else if (comp <= 0.40) s += 12;
  else s += 4;

  // Entrada (30 pts)
  const entMin = precoNum * 0.15;
  if (entrada >= precoNum * 0.3) s += 30;
  else if (entrada >= entMin) s += 22;
  else if (entrada >= entMin * 0.5) s += 13;
  else if (entrada > 0) s += 6;

  // Troca (15 pts)
  if (data.troca?.tem) s += 15;

  // Urgência (15 pts)
  if (data.urgencia === "imediato") s += 15;
  else if (data.urgencia === "30dias") s += 10;
  else s += 3;

  return Math.min(Math.round(s), 100);
}

function classif(score) {
  if (score >= 80) return { label: "LEAD QUENTE", emoji: "🔥", color: T.accent };
  if (score >= 50) return { label: "LEAD MORNO", emoji: "⚡", color: T.warning };
  return { label: "LEAD FRIO", emoji: "❄️", color: T.info };
}

function fmtBRL(v) {
  return Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function tmrwDate() {
  const d = new Date(); d.setDate(d.getDate() + 1);
  return d.toLocaleDateString("pt-BR");
}

function renderText(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br/>");
}

// ─── SVG MOTO ─────────────────────────────────────────────────────────────────
function MotoSVG({ cor, type }) {
  const spokes = [0, 60, 120, 180, 240, 300];
  return (
    <svg viewBox="0 0 320 160" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
      {/* Rear wheel */}
      <circle cx="70" cy="118" r="36" fill="none" stroke={cor} strokeWidth="6" opacity="0.95" />
      <circle cx="70" cy="118" r="21" fill="none" stroke={cor} strokeWidth="2" opacity="0.35" />
      <circle cx="70" cy="118" r="6" fill={cor} opacity="0.85" />
      {spokes.map(a => (
        <line key={a}
          x1={70 + 9 * Math.cos(a * Math.PI / 180)} y1={118 + 9 * Math.sin(a * Math.PI / 180)}
          x2={70 + 21 * Math.cos(a * Math.PI / 180)} y2={118 + 21 * Math.sin(a * Math.PI / 180)}
          stroke={cor} strokeWidth="1.5" opacity="0.3"
        />
      ))}
      {/* Front wheel */}
      <circle cx="252" cy="118" r="33" fill="none" stroke={cor} strokeWidth="6" opacity="0.95" />
      <circle cx="252" cy="118" r="19" fill="none" stroke={cor} strokeWidth="2" opacity="0.35" />
      <circle cx="252" cy="118" r="6" fill={cor} opacity="0.85" />
      {spokes.map(a => (
        <line key={a}
          x1={252 + 8 * Math.cos(a * Math.PI / 180)} y1={118 + 8 * Math.sin(a * Math.PI / 180)}
          x2={252 + 19 * Math.cos(a * Math.PI / 180)} y2={118 + 19 * Math.sin(a * Math.PI / 180)}
          stroke={cor} strokeWidth="1.5" opacity="0.3"
        />
      ))}
      {/* Swing arm */}
      <path d="M115 102 L70 118" stroke="rgba(255,255,255,0.4)" strokeWidth="5" strokeLinecap="round" />
      {/* Frame */}
      <path d="M70 118 L95 80 L158 66 L220 77 L252 118" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
      {/* Engine */}
      <rect x="110" y="80" width="68" height="38" rx="5" fill="rgba(255,255,255,0.07)" stroke={cor} strokeWidth="1" strokeOpacity="0.35" />
      {/* Tank */}
      <path d="M128 66 Q158 53 192 65 L190 80 L124 80 Z" fill={cor} fillOpacity="0.82" />
      {/* Seat */}
      <path d="M188 65 L222 73 L218 82 L185 80 Z" fill="rgba(255,255,255,0.55)" />
      {/* Fairing (sport) */}
      {type === "sport" && (
        <path d="M218 73 L242 58 L254 68 L232 82 Z" fill={cor} fillOpacity="0.72" />
      )}
      {/* High fender (trail) */}
      {type === "trail" && (
        <path d="M235 82 L255 66 L264 75 L244 90 Z" fill={cor} fillOpacity="0.65" />
      )}
      {/* Front fork */}
      <path d="M222 80 L250 113" stroke="rgba(255,255,255,0.55)" strokeWidth="6" strokeLinecap="round" />
      <path d="M227 78 L255 111" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
      {/* Handlebar */}
      <path d="M222 80 L235 67" stroke="rgba(255,255,255,0.7)" strokeWidth="5" strokeLinecap="round" />
      <path d="M230 65 L245 69" stroke="rgba(255,255,255,0.7)" strokeWidth="4" strokeLinecap="round" />
      {/* Exhaust */}
      <path d="M110 105 L78 112 L70 116" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="4" strokeLinecap="round" />
      {/* Headlight */}
      <circle cx="267" cy="91" r="8" fill={cor} fillOpacity="0.85" />
      <circle cx="267" cy="91" r="4" fill="white" fillOpacity="0.65" />
      {/* Rear light */}
      <rect x="88" y="73" width="9" height="5" rx="2" fill={cor} fillOpacity="0.7" />
      {/* Rear shock */}
      <path d="M96 91 L125 80" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// ─── SCORE RING ───────────────────────────────────────────────────────────────
function ScoreRing({ score, animated }) {
  const cl = classif(score);
  const r = 54; const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <svg width="140" height="140" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#2A2A2A" strokeWidth="10" />
        <circle cx="70" cy="70" r={r} fill="none" stroke={cl.color}
          strokeWidth="10" strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          strokeDashoffset={circ * 0.25}
          style={{ transition: "stroke-dasharray 1.2s ease" }}
        />
        <text x="70" y="66" textAnchor="middle" fill={cl.color}
          fontSize="32" fontWeight="700" fontFamily="monospace">{animated}</text>
        <text x="70" y="85" textAnchor="middle" fill="#888" fontSize="11">SCORE</text>
      </svg>
      <div style={{
        padding: "4px 16px", borderRadius: 999,
        background: cl.color + "22", border: `1px solid ${cl.color}55`,
        color: cl.color, fontSize: 12, fontWeight: 700, letterSpacing: 1
      }}>
        {cl.emoji} {cl.label}
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function VeloxApp() {
  const [view, setView] = useState("catalog"); // catalog | admin
  const [chatOpen, setChatOpen] = useState(false);
  const [chatPhase, setChatPhase] = useState("chat"); // chat | report | schedule | done
  const [selectedMoto, setSelectedMoto] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [leadData, setLeadData] = useState(null);
  const [score, setScore] = useState(null);
  const [scoreAnim, setScoreAnim] = useState(0);
  const [selectedTime, setSelectedTime] = useState(null);
  const [leads, setLeads] = useState([]);
  const [adminFilter, setAdminFilter] = useState("Todos");
  const [hoveredMoto, setHoveredMoto] = useState(null);
  const msgEnd = useRef(null);
  const inputRef = useRef(null);

  // Load leads
  useEffect(() => {
    (async () => {
      try {
        const r = await window.storage.get("velox_leads");
        if (r?.value) setLeads(JSON.parse(r.value));
      } catch (_) {}
    })();
  }, []);

  // Scroll chat
  useEffect(() => {
    msgEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Score animation
  useEffect(() => {
    if (score !== null && chatPhase === "report") {
      let n = 0;
      const id = setInterval(() => {
        n += 2;
        if (n >= score) { setScoreAnim(score); clearInterval(id); }
        else setScoreAnim(n);
      }, 18);
      return () => clearInterval(id);
    }
  }, [score, chatPhase]);

  // Focus input on chat open
  useEffect(() => {
    if (chatOpen && chatPhase === "chat") {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [chatOpen, chatPhase]);

  async function saveLeads(arr) {
    try { await window.storage.set("velox_leads", JSON.stringify(arr)); } catch (_) {}
  }

  function openChat(moto) {
    setSelectedMoto(moto);
    setChatOpen(true);
    setChatPhase("chat");
    setLeadData(null);
    setScore(null);
    setScoreAnim(0);
    setSelectedTime(null);
    setMessages([{
      role: "assistant",
      content: `Olá! 😊 Sou a **Vix**, consultora da VELOX MOTOS.\n\nVi que você se interessou pela **${moto.marca} ${moto.nome}** — ótima escolha!\n\nPara verificar as melhores condições de financiamento pra você, preciso de algumas informações rápidas. Pode começar me dizendo seu **nome completo**?`
    }]);
    setInput("");
  }

  function closeChat() {
    setChatOpen(false);
    setTimeout(() => {
      setChatPhase("chat");
      setMessages([]);
      setLeadData(null);
      setScore(null);
    }, 300);
  }

  async function sendMessage() {
    const txt = input.trim();
    if (!txt || loading) return;
    const userMsg = { role: "user", content: txt };
    const newMsgs = [...messages, userMsg];
    setMessages(newMsgs);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system: buildSystemPrompt(selectedMoto),
          messages: newMsgs.map(m => ({ role: m.role, content: m.content }))
        })
      });
      const d = await res.json();
      const full = d.content?.[0]?.text || "Tive um problema. Pode repetir?";
      const match = full.match(/<VELOX_DATA>([\s\S]*?)<\/VELOX_DATA>/);
      const visible = full.replace(/<VELOX_DATA>[\s\S]*?<\/VELOX_DATA>/g, "").trim();
      setMessages([...newMsgs, { role: "assistant", content: visible }]);
      if (match) {
        try {
          const parsed = JSON.parse(match[1].trim());
          setLeadData(parsed);
          const sc = calcScore(parsed, selectedMoto.precoNum);
          setScore(sc);
          setTimeout(() => setChatPhase("report"), 1600);
        } catch (e) { console.error("JSON parse:", e); }
      }
    } catch (_) {
      setMessages(m => [...m, { role: "assistant", content: "Ops! Problema técnico momentâneo. Pode repetir sua mensagem?" }]);
    }
    setLoading(false);
  }

  async function confirmSchedule() {
    if (!selectedTime || !leadData) return;
    const cl = classif(score);
    const newLead = {
      id: Date.now(),
      data: new Date().toLocaleDateString("pt-BR"),
      hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      nome: leadData.nome,
      whatsapp: leadData.whatsapp,
      moto: leadData.moto,
      renda: leadData.renda,
      entrada: leadData.entrada,
      troca: leadData.troca?.tem ? `${leadData.troca.modelo || ""} ${leadData.troca.ano || ""}`.trim() : "Não",
      score,
      classificacao: `${cl.emoji} ${cl.label}`,
      corClass: cl.color,
      horarioAgendado: `${tmrwDate()} — ${selectedTime}`,
      status: "Novo"
    };
    const upd = [newLead, ...leads];
    setLeads(upd);
    await saveLeads(upd);
    setChatPhase("done");
  }

  async function updateStatus(id, status) {
    const upd = leads.map(l => l.id === id ? { ...l, status } : l);
    setLeads(upd);
    await saveLeads(upd);
  }

  const filtered = adminFilter === "Todos" ? leads : leads.filter(l => l.status === adminFilter);

  // ── RENDER ────────────────────────────────────────────────────────────────
  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;600;700;800;900&family=Inter:wght@400;500;600&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body, #root { background: ${T.bg}; color: ${T.text}; font-family: 'Inter', sans-serif; min-height: 100vh; }
    ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: ${T.surface}; }
    ::-webkit-scrollbar-thumb { background: #3A3A3A; border-radius: 3px; }
    input, textarea { outline: none; }
    button { cursor: pointer; border: none; background: none; font-family: inherit; }
    .moto-card { transition: transform 0.2s ease, border-color 0.2s ease; }
    .moto-card:hover { transform: translateY(-4px); }
    .chat-slide { transition: transform 0.3s cubic-bezier(0.4,0,0.2,1), opacity 0.3s ease; }
    .fade-in { animation: fadeIn 0.4s ease forwards; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
    .pulse { animation: pulse 2s infinite; }
    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
    .speed-line { position: absolute; height: 2px; background: linear-gradient(90deg, transparent, ${T.accent}, transparent); animation: sweep 3s infinite; }
    @keyframes sweep { 0%{left:-100%;width:60%} 100%{left:150%;width:60%} }
    .tag { display:inline-block; padding:3px 10px; border-radius:4px; font-size:11px; font-weight:600; letter-spacing:0.5px; }
    .btn-primary { background:${T.accent}; color:white; padding:12px 28px; border-radius:8px; font-weight:600; font-size:15px; transition:background 0.15s; }
    .btn-primary:hover { background:${T.accentDark}; }
    .btn-ghost { background:transparent; color:${T.textMuted}; padding:10px 20px; border:1px solid ${T.border}; border-radius:8px; font-size:14px; transition:all 0.15s; }
    .btn-ghost:hover { border-color:${T.accent}; color:${T.accent}; }
    .time-slot { padding:10px 16px; border:1px solid ${T.border}; border-radius:8px; color:${T.textMuted}; font-size:14px; transition:all 0.15s; cursor:pointer; background:${T.surface}; }
    .time-slot:hover { border-color:${T.accent}; color:${T.accent}; }
    .time-slot.selected { border-color:${T.accent}; background:${T.accent}22; color:${T.accent}; font-weight:600; }
  `;

  return (
    <>
      <style>{css}</style>
      <div style={{ minHeight: "100vh", background: T.bg }}>

        {/* ── NAV ── */}
        <nav style={{
          position: "sticky", top: 0, zIndex: 100,
          background: T.bg + "EE", backdropFilter: "blur(12px)",
          borderBottom: `1px solid ${T.border}`,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0 32px", height: 64
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              background: T.accent, color: "white",
              fontFamily: "Barlow Condensed, sans-serif", fontWeight: 900,
              fontSize: 22, letterSpacing: 2, padding: "4px 14px", borderRadius: 4
            }}>VELOX</div>
            <span style={{ color: T.textDim, fontSize: 13 }}>Motos Fortaleza</span>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            {["catalog", "admin"].map(v => (
              <button key={v} onClick={() => { setView(v); closeChat(); }}
                style={{
                  padding: "8px 18px", borderRadius: 8, fontSize: 13, fontWeight: 500,
                  background: view === v ? T.accent + "22" : "transparent",
                  color: view === v ? T.accent : T.textMuted,
                  border: `1px solid ${view === v ? T.accent + "55" : T.border}`,
                  transition: "all 0.15s"
                }}>
                {v === "catalog" ? "Catálogo" : `Painel Admin ${leads.length > 0 ? `(${leads.length})` : ""}`}
              </button>
            ))}
          </div>
        </nav>

        {/* ── CATALOG ── */}
        {view === "catalog" && (
          <div>
            {/* Hero */}
            <div style={{
              position: "relative", overflow: "hidden",
              padding: "72px 32px 80px",
              borderBottom: `1px solid ${T.border}`
            }}>
              <div className="speed-line" style={{ top: "30%" }} />
              <div className="speed-line" style={{ top: "55%", animationDelay: "1.5s" }} />
              <div style={{ maxWidth: 780, margin: "0 auto" }}>
                <div className="tag" style={{ background: T.accent + "22", color: T.accent, marginBottom: 20 }}>
                  IA DE PRÉ-VENDA ATIVA
                </div>
                <h1 style={{
                  fontFamily: "Barlow Condensed, sans-serif",
                  fontSize: "clamp(52px, 8vw, 88px)", fontWeight: 900,
                  lineHeight: 0.95, color: T.text, marginBottom: 24
                }}>
                  A MOTO<br />
                  <span style={{ color: T.accent }}>CERTA</span> PRA<br />
                  VOCÊ.
                </h1>
                <p style={{ color: T.textMuted, fontSize: 17, lineHeight: 1.65, maxWidth: 480 }}>
                  Nossa consultora virtual qualifica seu financiamento em minutos —
                  antes mesmo de você vir à loja.
                </p>
              </div>
            </div>

            {/* Catalog Grid */}
            <div style={{ maxWidth: 1100, margin: "0 auto", padding: "56px 32px" }}>
              <h2 style={{
                fontFamily: "Barlow Condensed, sans-serif",
                fontSize: 13, fontWeight: 600, letterSpacing: 3,
                color: T.textDim, textTransform: "uppercase", marginBottom: 32
              }}>Modelos Disponíveis</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 20 }}>
                {MOTOS.map(moto => (
                  <div key={moto.id} className="moto-card"
                    onMouseEnter={() => setHoveredMoto(moto.id)}
                    onMouseLeave={() => setHoveredMoto(null)}
                    style={{
                      background: T.card,
                      border: `1px solid ${hoveredMoto === moto.id ? moto.cor + "55" : T.border}`,
                      borderRadius: 16, overflow: "hidden",
                      display: "flex", flexDirection: "column"
                    }}>
                    {/* Moto visual */}
                    <div style={{
                      position: "relative", height: 180, overflow: "hidden",
                      background: `radial-gradient(ellipse at center, ${moto.cor2} 0%, ${T.surface} 70%)`
                    }}>
                      <div style={{ position: "absolute", inset: 0, padding: "16px 12px" }}>
                        <MotoSVG cor={moto.cor} type={moto.type} />
                      </div>
                      <div className="tag" style={{
                        position: "absolute", top: 12, left: 12,
                        background: moto.cor + "33", color: moto.cor,
                        border: `1px solid ${moto.cor}44`
                      }}>{moto.categoria}</div>
                    </div>

                    {/* Info */}
                    <div style={{ padding: "20px 22px", flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
                      <div>
                        <div style={{ color: T.textDim, fontSize: 11, fontWeight: 600, letterSpacing: 1, textTransform: "uppercase" }}>
                          {moto.marca}
                        </div>
                        <div style={{
                          fontFamily: "Barlow Condensed, sans-serif",
                          fontSize: 26, fontWeight: 800, color: T.text, lineHeight: 1.1
                        }}>{moto.nome}</div>
                      </div>

                      <p style={{ fontSize: 13, color: T.textMuted, lineHeight: 1.5, flex: 1 }}>{moto.desc}</p>

                      {/* Specs */}
                      <div style={{ display: "flex", gap: 12 }}>
                        {[
                          { label: "Cilindrada", val: moto.cilindrada },
                          { label: "Potência", val: moto.potencia },
                          { label: "Consumo", val: moto.consumo },
                        ].map(s => (
                          <div key={s.label} style={{ flex: 1 }}>
                            <div style={{ fontSize: 10, color: T.textDim, marginBottom: 2 }}>{s.label}</div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: T.text }}>{s.val}</div>
                          </div>
                        ))}
                      </div>

                      {/* Price + CTA */}
                      <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <div>
                          <div style={{ fontSize: 10, color: T.textDim }}>A partir de</div>
                          <div style={{
                            fontFamily: "Barlow Condensed, sans-serif",
                            fontSize: 24, fontWeight: 800, color: moto.cor
                          }}>{moto.preco}</div>
                        </div>
                        <button className="btn-primary" onClick={() => openChat(moto)}
                          style={{ background: moto.cor, padding: "10px 20px", fontSize: 14 }}>
                          Tenho Interesse
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Features strip */}
            <div style={{
              borderTop: `1px solid ${T.border}`, padding: "40px 32px",
              display: "flex", justifyContent: "center", gap: 48,
              flexWrap: "wrap"
            }}>
              {[
                { icon: "🤖", text: "IA que qualifica o lead automaticamente" },
                { icon: "📊", text: "Score de aprovação em tempo real" },
                { icon: "📅", text: "Agendamento direto na plataforma" },
                { icon: "📋", text: "Relatório comercial para o vendedor" },
              ].map(f => (
                <div key={f.text} style={{ display: "flex", alignItems: "center", gap: 10, color: T.textMuted, fontSize: 13 }}>
                  <span style={{ fontSize: 20 }}>{f.icon}</span> {f.text}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── ADMIN PANEL ── */}
        {view === "admin" && (
          <div style={{ maxWidth: 1100, margin: "0 auto", padding: "48px 32px" }}>
            <h2 style={{
              fontFamily: "Barlow Condensed, sans-serif",
              fontSize: 36, fontWeight: 800, color: T.text, marginBottom: 8
            }}>Painel de Leads</h2>
            <p style={{ color: T.textMuted, fontSize: 14, marginBottom: 32 }}>
              {leads.length} lead{leads.length !== 1 ? "s" : ""} capturado{leads.length !== 1 ? "s" : ""} pela IA
            </p>

            {/* Stats */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 16, marginBottom: 32 }}>
              {[
                { label: "Total", val: leads.length, color: T.text },
                { label: "Novos", val: leads.filter(l => l.status === "Novo").length, color: T.info },
                { label: "Negociando", val: leads.filter(l => l.status === "Negociando").length, color: T.warning },
                { label: "Fechados", val: leads.filter(l => l.status === "Fechado").length, color: T.success },
              ].map(s => (
                <div key={s.label} style={{
                  background: T.surface, border: `1px solid ${T.border}`,
                  borderRadius: 12, padding: "20px 24px"
                }}>
                  <div style={{ fontSize: 12, color: T.textMuted, marginBottom: 6 }}>{s.label}</div>
                  <div style={{ fontSize: 32, fontWeight: 700, color: s.color, fontFamily: "Barlow Condensed, sans-serif" }}>{s.val}</div>
                </div>
              ))}
            </div>

            {/* Filters */}
            <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
              {STATUS_LIST.map(s => (
                <button key={s} onClick={() => setAdminFilter(s)}
                  style={{
                    padding: "7px 18px", borderRadius: 8, fontSize: 13, fontWeight: 500,
                    background: adminFilter === s ? T.accent + "22" : T.surface,
                    color: adminFilter === s ? T.accent : T.textMuted,
                    border: `1px solid ${adminFilter === s ? T.accent + "55" : T.border}`,
                    transition: "all 0.15s"
                  }}>
                  {s}
                </button>
              ))}
            </div>

            {/* Leads table */}
            {filtered.length === 0 ? (
              <div style={{
                padding: "80px 32px", textAlign: "center",
                border: `1px dashed ${T.border}`, borderRadius: 16
              }}>
                <div style={{ fontSize: 40, marginBottom: 16 }}>📋</div>
                <div style={{ color: T.textMuted, fontSize: 15 }}>
                  {leads.length === 0
                    ? "Nenhum lead ainda. Clique em \"Tenho Interesse\" no catálogo para testar!"
                    : `Nenhum lead com status "${adminFilter}".`
                  }
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {filtered.map(l => (
                  <div key={l.id} className="fade-in" style={{
                    background: T.card, border: `1px solid ${T.border}`,
                    borderLeft: `3px solid ${l.corClass || T.accent}`,
                    borderRadius: 12, padding: "20px 24px",
                    display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 20, alignItems: "center"
                  }}>
                    {/* Col 1: Identity */}
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 16, color: T.text }}>{l.nome}</div>
                      <div style={{ color: T.textMuted, fontSize: 13, marginTop: 4 }}>{l.whatsapp}</div>
                      <div style={{ color: T.textMuted, fontSize: 12, marginTop: 2 }}>📅 {l.data} {l.hora}</div>
                    </div>
                    {/* Col 2: Moto + financeiro */}
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: T.text }}>{l.moto}</div>
                      <div style={{ color: T.textMuted, fontSize: 12, marginTop: 4 }}>
                        Renda: {fmtBRL(l.renda)} · Entrada: {fmtBRL(l.entrada)}
                      </div>
                      {l.troca !== "Não" && (
                        <div style={{ fontSize: 12, color: T.textMuted }}>Troca: {l.troca}</div>
                      )}
                    </div>
                    {/* Col 3: Score + schedule */}
                    <div>
                      <div style={{
                        display: "inline-flex", alignItems: "center", gap: 6,
                        padding: "3px 12px", borderRadius: 999,
                        background: (l.corClass || T.accent) + "22",
                        color: l.corClass || T.accent,
                        fontSize: 12, fontWeight: 700, marginBottom: 8
                      }}>
                        {l.classificacao} — {l.score}pts
                      </div>
                      {l.horarioAgendado && (
                        <div style={{ fontSize: 12, color: T.textMuted }}>🕐 {l.horarioAgendado}</div>
                      )}
                    </div>
                    {/* Col 4: Status */}
                    <select value={l.status}
                      onChange={e => updateStatus(l.id, e.target.value)}
                      style={{
                        background: T.surface, color: T.text, border: `1px solid ${T.border}`,
                        borderRadius: 8, padding: "8px 12px", fontSize: 13, cursor: "pointer"
                      }}>
                      {["Novo", "Contatado", "Negociando", "Fechado"].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── CHAT OVERLAY ── */}
        {chatOpen && (
          <div style={{
            position: "fixed", inset: 0, zIndex: 200,
            background: "rgba(0,0,0,0.75)", backdropFilter: "blur(4px)",
            display: "flex", alignItems: "stretch", justifyContent: "flex-end"
          }} onClick={e => { if (e.target === e.currentTarget) closeChat(); }}>
            <div className="chat-slide" style={{
              width: "min(480px, 100vw)", height: "100vh",
              background: T.surface, borderLeft: `1px solid ${T.border}`,
              display: "flex", flexDirection: "column",
              transform: chatOpen ? "translateX(0)" : "translateX(100%)"
            }}>
              {/* Chat Header */}
              <div style={{
                padding: "16px 20px", borderBottom: `1px solid ${T.border}`,
                display: "flex", alignItems: "center", gap: 12
              }}>
                <div style={{
                  width: 40, height: 40, borderRadius: "50%",
                  background: T.accent + "22", border: `1px solid ${T.accent}44`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 18
                }}>🤖</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 15, color: T.text }}>Vix — Consultora VELOX</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: T.success }}>
                    <span className="pulse" style={{
                      width: 6, height: 6, borderRadius: "50%",
                      background: T.success, display: "inline-block"
                    }} />
                    On-line agora
                  </div>
                </div>
                {selectedMoto && (
                  <div style={{
                    padding: "4px 10px", borderRadius: 6,
                    background: selectedMoto.cor + "22", color: selectedMoto.cor,
                    fontSize: 11, fontWeight: 600
                  }}>{selectedMoto.nome}</div>
                )}
                <button onClick={closeChat} style={{
                  color: T.textMuted, fontSize: 20, lineHeight: 1, padding: 4,
                  transition: "color 0.15s"
                }}>✕</button>
              </div>

              {/* ── CHAT PHASE ── */}
              {chatPhase === "chat" && (
                <>
                  <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
                    {messages.map((m, i) => (
                      <div key={i} className="fade-in" style={{
                        display: "flex",
                        justifyContent: m.role === "user" ? "flex-end" : "flex-start",
                        marginBottom: 14
                      }}>
                        <div style={{
                          maxWidth: "82%", padding: "12px 16px", borderRadius: 16,
                          borderBottomRightRadius: m.role === "user" ? 4 : 16,
                          borderBottomLeftRadius: m.role === "assistant" ? 4 : 16,
                          background: m.role === "user" ? T.accent : T.card,
                          color: T.text, fontSize: 14, lineHeight: 1.6
                        }}
                          dangerouslySetInnerHTML={{ __html: renderText(m.content) }}
                        />
                      </div>
                    ))}
                    {loading && (
                      <div style={{ display: "flex", gap: 5, padding: "12px 16px", alignItems: "center" }}>
                        {[0, 1, 2].map(i => (
                          <span key={i} className="pulse" style={{
                            width: 8, height: 8, borderRadius: "50%",
                            background: T.accent, display: "inline-block",
                            animationDelay: `${i * 0.2}s`
                          }} />
                        ))}
                      </div>
                    )}
                    <div ref={msgEnd} />
                  </div>
                  {/* Input */}
                  <div style={{
                    padding: "16px 20px", borderTop: `1px solid ${T.border}`,
                    display: "flex", gap: 10
                  }}>
                    <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendMessage())}
                      placeholder="Digite sua resposta..."
                      style={{
                        flex: 1, background: T.card, border: `1px solid ${T.border}`,
                        borderRadius: 10, padding: "12px 16px", color: T.text,
                        fontSize: 14, transition: "border-color 0.15s"
                      }}
                      onFocus={e => e.target.style.borderColor = T.accent}
                      onBlur={e => e.target.style.borderColor = T.border}
                    />
                    <button onClick={sendMessage} disabled={!input.trim() || loading}
                      style={{
                        width: 46, height: 46, borderRadius: 10,
                        background: input.trim() && !loading ? T.accent : T.card,
                        color: "white", fontSize: 20, transition: "background 0.15s",
                        display: "flex", alignItems: "center", justifyContent: "center"
                      }}>▶</button>
                  </div>
                </>
              )}

              {/* ── REPORT PHASE ── */}
              {chatPhase === "report" && leadData && (
                <div className="fade-in" style={{ flex: 1, overflowY: "auto", padding: "28px 24px" }}>
                  <div style={{ textAlign: "center", marginBottom: 28 }}>
                    <div style={{ color: T.textMuted, fontSize: 12, marginBottom: 8 }}>PRÉ-ANÁLISE COMERCIAL</div>
                    <ScoreRing score={score} animated={scoreAnim} />
                  </div>

                  <div style={{
                    background: T.card, border: `1px solid ${T.border}`,
                    borderRadius: 14, padding: "20px 22px",
                    display: "flex", flexDirection: "column", gap: 12
                  }}>
                    {[
                      { label: "Nome", val: leadData.nome },
                      { label: "WhatsApp", val: leadData.whatsapp },
                      { label: "Moto de interesse", val: leadData.moto },
                      { label: "Renda mensal", val: fmtBRL(leadData.renda) },
                      { label: "Entrada disponível", val: fmtBRL(leadData.entrada) },
                      {
                        label: "Moto para troca", val: leadData.troca?.tem
                          ? `${leadData.troca.modelo} ${leadData.troca.ano} (${leadData.troca.km})`
                          : "Não possui"
                      },
                      {
                        label: "Momento de compra", val: {
                          imediato: "Imediatamente 🔥",
                          "30dias": "Próximos 30 dias ⚡",
                          pesquisando: "Ainda pesquisando ❄️"
                        }[leadData.urgencia] || leadData.urgencia
                      },
                    ].map(r => (
                      <div key={r.label} style={{
                        display: "flex", justifyContent: "space-between", alignItems: "flex-start",
                        paddingBottom: 10, borderBottom: `1px solid ${T.border}`
                      }}>
                        <span style={{ fontSize: 12, color: T.textMuted, flex: "0 0 140px" }}>{r.label}</span>
                        <span style={{ fontSize: 13, fontWeight: 500, color: T.text, textAlign: "right" }}>{r.val}</span>
                      </div>
                    ))}

                    <div style={{
                      padding: "12px 16px", borderRadius: 10, marginTop: 4,
                      background: classif(score).color + "18",
                      border: `1px solid ${classif(score).color}44`,
                      display: "flex", justifyContent: "space-between", alignItems: "center"
                    }}>
                      <span style={{ fontSize: 12, color: T.textMuted }}>Classificação</span>
                      <span style={{ fontSize: 14, fontWeight: 700, color: classif(score).color }}>
                        {classif(score).emoji} {classif(score).label}
                      </span>
                    </div>
                  </div>

                  <button className="btn-primary" onClick={() => setChatPhase("schedule")}
                    style={{ width: "100%", marginTop: 20, padding: "14px", fontSize: 15 }}>
                    Agendar Atendimento Presencial →
                  </button>
                </div>
              )}

              {/* ── SCHEDULE PHASE ── */}
              {chatPhase === "schedule" && (
                <div className="fade-in" style={{ flex: 1, overflowY: "auto", padding: "28px 24px" }}>
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ fontWeight: 600, fontSize: 18, color: T.text, marginBottom: 8 }}>
                      Escolha o horário
                    </div>
                    <div style={{ fontSize: 13, color: T.textMuted }}>
                      Data: <strong style={{ color: T.text }}>{tmrwDate()}</strong> · VELOX MOTOS, Fortaleza CE
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 28 }}>
                    {HORARIOS.map(h => (
                      <button key={h} onClick={() => setSelectedTime(h)}
                        className={`time-slot${selectedTime === h ? " selected" : ""}`}>
                        🕐 {h}
                      </button>
                    ))}
                  </div>

                  {selectedTime && (
                    <div className="fade-in" style={{
                      padding: "14px 18px", borderRadius: 10, marginBottom: 20,
                      background: T.success + "15", border: `1px solid ${T.success}44`,
                      fontSize: 13, color: T.success
                    }}>
                      ✅ Horário selecionado: <strong>{tmrwDate()} às {selectedTime}</strong>
                    </div>
                  )}

                  <button className="btn-primary" onClick={confirmSchedule}
                    disabled={!selectedTime}
                    style={{
                      width: "100%", padding: "14px", fontSize: 15,
                      opacity: selectedTime ? 1 : 0.4
                    }}>
                    Confirmar Agendamento
                  </button>
                </div>
              )}

              {/* ── DONE PHASE ── */}
              {chatPhase === "done" && (
                <div className="fade-in" style={{
                  flex: 1, display: "flex", flexDirection: "column",
                  alignItems: "center", justifyContent: "center", padding: 32, textAlign: "center"
                }}>
                  <div style={{ fontSize: 64, marginBottom: 20 }}>🏍️</div>
                  <h3 style={{
                    fontFamily: "Barlow Condensed, sans-serif",
                    fontSize: 32, fontWeight: 800, color: T.text, marginBottom: 12
                  }}>Tudo certo!</h3>
                  <p style={{ color: T.textMuted, fontSize: 15, lineHeight: 1.65, marginBottom: 8 }}>
                    Seu atendimento foi agendado para<br />
                    <strong style={{ color: T.accent }}>{tmrwDate()} às {selectedTime}</strong>
                  </p>
                  <p style={{ color: T.textMuted, fontSize: 13, lineHeight: 1.6, maxWidth: 320 }}>
                    O vendedor já terá seu perfil completo e a estimativa de aprovação em mãos.
                    Venha direto para a fase de proposta! 🎯
                  </p>
                  <div style={{
                    marginTop: 28, padding: "14px 20px", borderRadius: 12,
                    background: T.card, border: `1px solid ${T.border}`,
                    fontSize: 13, color: T.textMuted, width: "100%", maxWidth: 320
                  }}>
                    <strong style={{ color: T.text }}>VELOX MOTOS</strong><br />
                    Fortaleza, CE · (85) 9 9999-9999
                  </div>
                  <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
                    <button className="btn-ghost" onClick={closeChat}>Fechar</button>
                    <button className="btn-ghost" onClick={() => { setView("admin"); closeChat(); }}
                      style={{ borderColor: T.accent + "55", color: T.accent }}>
                      Ver no Painel →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

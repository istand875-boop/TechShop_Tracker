import { useState, useEffect, useCallback, useRef } from "react";

/* ─── Persistent storage ─── */
const STORE_KEY = "tsms_v2";
const persist = {
  load: () => { try { return JSON.parse(localStorage.getItem(STORE_KEY) || "null") || { customers: [], nextId: 1 }; } catch { return { customers: [], nextId: 1 }; } },
  save: (s) => { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch {} },
};

/* ─── Constants ─── */
const DEVICES = ["Phone", "Laptop", "Tablet", "Desktop", "Printer", "Other"];
const STATUSES = ["Pending", "In Progress", "Completed", "Delivered"];
const STATUS_META = {
  "Pending":     { color: "#E8A020", bg: "rgba(232,160,32,0.12)",  dot: "#E8A020" },
  "In Progress": { color: "#3B9EFF", bg: "rgba(59,158,255,0.12)", dot: "#3B9EFF" },
  "Completed":   { color: "#34C97B", bg: "rgba(52,201,123,0.12)", dot: "#34C97B" },
  "Delivered":   { color: "#A78BFA", bg: "rgba(167,139,250,0.12)",dot: "#A78BFA" },
};
const GOLD = "#DAA21C";
const NAVY = "#041C35";
const NAVY2 = "#0A2847";
const NAVY3 = "#122F50";
const BORDER = "rgba(218,162,28,0.2)";

/* ─── Tiny helpers ─── */
const fmt = (n) => Number(n || 0).toLocaleString("fr-CM");
const today = () => new Date().toISOString().split("T")[0];
const uid = () => Date.now() + Math.random();

/* ─── Shared UI atoms ─── */
const GoldDot = () => (
  <span style={{ display:"inline-block", width:8, height:8, borderRadius:"50%", background:GOLD, marginRight:6 }} />
);

function StatusPill({ status }) {
  const m = STATUS_META[status] || STATUS_META["Pending"];
  return (
    <span style={{
      display:"inline-flex", alignItems:"center", gap:5,
      background:m.bg, color:m.color,
      padding:"3px 10px", borderRadius:20,
      fontSize:11, fontWeight:700, letterSpacing:0.5, textTransform:"uppercase",
      border:`1px solid ${m.color}33`,
    }}>
      <span style={{ width:6, height:6, borderRadius:"50%", background:m.dot, display:"inline-block" }} />
      {status}
    </span>
  );
}

function Toggle({ value, onChange, label }) {
  return (
    <label style={{ display:"flex", alignItems:"center", gap:12, cursor:"pointer" }}>
      <div
        onClick={() => onChange(!value)}
        style={{
          width:44, height:24, borderRadius:12, position:"relative",
          background: value ? GOLD : "rgba(255,255,255,0.12)",
          transition:"background 0.2s", cursor:"pointer", flexShrink:0,
          border:`1px solid ${value ? GOLD : "rgba(255,255,255,0.2)"}`,
        }}
      >
        <div style={{
          width:18, height:18, borderRadius:9, background:"#fff",
          position:"absolute", top:2, left: value ? 22 : 2,
          transition:"left 0.2s", boxShadow:"0 1px 3px rgba(0,0,0,0.3)",
        }} />
      </div>
      {label && <span style={{ fontSize:14, color:"rgba(255,255,255,0.8)" }}>{label}</span>}
    </label>
  );
}

function Input({ label, error, style, ...props }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:5, ...style }}>
      {label && <label style={{ fontSize:12, fontWeight:600, color:"rgba(218,162,28,0.9)", textTransform:"uppercase", letterSpacing:0.8 }}>{label}</label>}
      <input
        {...props}
        style={{
          background:"rgba(255,255,255,0.05)", border:`1px solid ${error ? "#FF6B6B" : BORDER}`,
          borderRadius:8, padding:"11px 14px", fontSize:14, color:"#fff",
          outline:"none", fontFamily:"inherit", width:"100%", boxSizing:"border-box",
          transition:"border-color 0.2s",
        }}
        onFocus={e => e.target.style.borderColor = GOLD}
        onBlur={e => e.target.style.borderColor = error ? "#FF6B6B" : BORDER}
      />
      {error && <span style={{ fontSize:11, color:"#FF8080" }}>{error}</span>}
    </div>
  );
}

function Select({ label, error, children, ...props }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
      {label && <label style={{ fontSize:12, fontWeight:600, color:"rgba(218,162,28,0.9)", textTransform:"uppercase", letterSpacing:0.8 }}>{label}</label>}
      <select
        {...props}
        style={{
          background:NAVY2, border:`1px solid ${error ? "#FF6B6B" : BORDER}`,
          borderRadius:8, padding:"11px 14px", fontSize:14, color:"#fff",
          outline:"none", fontFamily:"inherit", width:"100%",
          cursor:"pointer", appearance:"none",
          backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23DAA21C' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
          backgroundRepeat:"no-repeat", backgroundPosition:"right 12px center",
          paddingRight:36,
        }}
      >
        {children}
      </select>
      {error && <span style={{ fontSize:11, color:"#FF8080" }}>{error}</span>}
    </div>
  );
}

function Textarea({ label, error, ...props }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
      {label && <label style={{ fontSize:12, fontWeight:600, color:"rgba(218,162,28,0.9)", textTransform:"uppercase", letterSpacing:0.8 }}>{label}</label>}
      <textarea
        {...props}
        style={{
          background:"rgba(255,255,255,0.05)", border:`1px solid ${error ? "#FF6B6B" : BORDER}`,
          borderRadius:8, padding:"11px 14px", fontSize:14, color:"#fff",
          outline:"none", fontFamily:"inherit", width:"100%", boxSizing:"border-box",
          resize:"vertical", minHeight:90,
        }}
        onFocus={e => e.target.style.borderColor = GOLD}
        onBlur={e => e.target.style.borderColor = error ? "#FF6B6B" : BORDER}
      />
      {error && <span style={{ fontSize:11, color:"#FF8080" }}>{error}</span>}
    </div>
  );
}

function Btn({ children, variant="primary", onClick, style={}, icon, small }) {
  const base = {
    display:"inline-flex", alignItems:"center", justifyContent:"center",
    gap:6, border:"none", borderRadius:8, cursor:"pointer",
    fontFamily:"inherit", fontWeight:600, transition:"all 0.15s",
    padding: small ? "6px 14px" : "11px 20px",
    fontSize: small ? 12 : 14,
  };
  const variants = {
    primary: { background:GOLD, color:NAVY },
    outline: { background:"transparent", color:GOLD, border:`1px solid ${GOLD}` },
    ghost: { background:"rgba(255,255,255,0.06)", color:"rgba(255,255,255,0.8)", border:"1px solid rgba(255,255,255,0.1)" },
    danger: { background:"rgba(239,68,68,0.15)", color:"#FC8181", border:"1px solid rgba(239,68,68,0.3)" },
    success: { background:"rgba(52,201,123,0.15)", color:"#34C97B", border:"1px solid rgba(52,201,123,0.3)" },
    whatsapp: { background:"rgba(37,211,102,0.15)", color:"#25D366", border:"1px solid rgba(37,211,102,0.3)" },
  };
  return (
    <button onClick={onClick} style={{ ...base, ...variants[variant], ...style }}
      onMouseEnter={e => { e.currentTarget.style.opacity = "0.85"; e.currentTarget.style.transform = "translateY(-1px)"; }}
      onMouseLeave={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.transform = "translateY(0)"; }}
    >
      {icon && <span style={{ fontSize: small ? 14 : 16 }}>{icon}</span>}
      {children}
    </button>
  );
}

function Card({ children, style={}, onClick }) {
  const hoverStyle = onClick ? {
    onMouseEnter: e => e.currentTarget.style.borderColor = GOLD + "66",
    onMouseLeave: e => e.currentTarget.style.borderColor = BORDER,
  } : {};
  return (
    <div
      onClick={onClick}
      style={{
        background:NAVY2, borderRadius:14, border:`1px solid ${BORDER}`,
        padding:"20px 22px", transition:"border-color 0.2s",
        cursor: onClick ? "pointer" : "default", ...style,
      }}
      {...hoverStyle}
    >
      {children}
    </div>
  );
}

function StatCard({ icon, label, value, sub, accent="#DAA21C" }) {
  return (
    <Card style={{ display:"flex", flexDirection:"column", gap:8 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <span style={{ fontSize:20 }}>{icon}</span>
        <span style={{ fontSize:11, fontWeight:600, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:0.8 }}>{label}</span>
      </div>
      <div style={{ fontSize:30, fontWeight:800, color:accent, lineHeight:1, marginTop:4 }}>{value}</div>
      {sub && <div style={{ fontSize:12, color:"rgba(255,255,255,0.4)", marginTop:2 }}>{sub}</div>}
    </Card>
  );
}

/* ─── Sidebar Nav ─── */
const NAV = [
  { id:"home",      icon:"⚡", label:"Home"       },
  { id:"add",       icon:"＋", label:"New Job"     },
  { id:"customers", icon:"👥", label:"Customers"   },
  { id:"dashboard", icon:"📊", label:"Dashboard"   },
  { id:"profile",   icon:"👤", label:"Profile"     },
];

function Sidebar({ view, setView, isMobile, open, setOpen }) {
  const content = (
    <div style={{
      width:220, background:NAVY, height:"100%",
      display:"flex", flexDirection:"column",
      borderRight:`1px solid ${BORDER}`,
    }}>
      {/* Logo */}
      <div style={{ padding:"28px 22px 22px", borderBottom:`1px solid ${BORDER}` }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{
            width:38, height:38, background:GOLD, borderRadius:10,
            display:"flex", alignItems:"center", justifyContent:"center",
            fontSize:18, fontWeight:900, color:NAVY, flexShrink:0,
          }}>⚡</div>
          <div>
            <div style={{ fontSize:18, fontWeight:900, color:GOLD, letterSpacing:0.5 }}>TechShop</div>
            <div style={{ fontSize:10, color:"rgba(255,255,255,0.35)", letterSpacing:1.5, textTransform:"uppercase" }}>Manager</div>
          </div>
        </div>
      </div>

      {/* Nav items */}
      <nav style={{ flex:1, padding:"16px 12px", display:"flex", flexDirection:"column", gap:4 }}>
        {NAV.map(n => {
          const active = view === n.id;
          return (
            <button
              key={n.id}
              onClick={() => { setView(n.id); if(isMobile) setOpen(false); }}
              style={{
                display:"flex", alignItems:"center", gap:10, width:"100%",
                padding:"11px 14px", borderRadius:10, border:"none", cursor:"pointer",
                background: active ? GOLD : "transparent",
                color: active ? NAVY : "rgba(255,255,255,0.55)",
                fontWeight: active ? 700 : 500, fontSize:14, textAlign:"left",
                fontFamily:"inherit", transition:"all 0.15s",
              }}
              onMouseEnter={e => { if(!active) { e.currentTarget.style.background="rgba(218,162,28,0.08)"; e.currentTarget.style.color="rgba(255,255,255,0.85)"; }}}
              onMouseLeave={e => { if(!active) { e.currentTarget.style.background="transparent"; e.currentTarget.style.color="rgba(255,255,255,0.55)"; }}}
            >
              <span style={{ fontSize:16, width:20, textAlign:"center" }}>{n.icon}</span>
              {n.label}
              {active && <span style={{ marginLeft:"auto", width:4, height:4, borderRadius:"50%", background:NAVY }} />}
            </button>
          );
        })}
      </nav>

      <div style={{ padding:"16px 22px", borderTop:`1px solid ${BORDER}` }}>
        <div style={{ fontSize:11, color:"rgba(255,255,255,0.25)", letterSpacing:0.5 }}>TSMS v1.0 · Yaoundé</div>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <>
        {open && (
          <div
            onClick={() => setOpen(false)}
            style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", zIndex:100 }}
          />
        )}
        <div style={{
          position:"fixed", left: open ? 0 : -240, top:0, bottom:0, zIndex:101,
          transition:"left 0.25s cubic-bezier(0.4,0,0.2,1)", width:220,
        }}>
          {content}
        </div>
      </>
    );
  }

  return <div style={{ flexShrink:0, width:220 }}>{content}</div>;
}

/* ─── Mobile top bar ─── */
function TopBar({ title, setOpen }) {
  return (
    <div style={{
      display:"flex", alignItems:"center", gap:12,
      padding:"14px 16px", background:NAVY,
      borderBottom:`1px solid ${BORDER}`, position:"sticky", top:0, zIndex:50,
    }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{ background:"none", border:"none", color:GOLD, fontSize:22, cursor:"pointer", lineHeight:1, padding:4 }}
      >
        ☰
      </button>
      <span style={{ fontSize:17, fontWeight:700, color:GOLD }}>⚡ {title}</span>
    </div>
  );
}

/* ─── HOME ─── */
function HomeView({ setView, customers }) {
  const pending   = customers.filter(c => c.status === "Pending").length;
  const inProg    = customers.filter(c => c.status === "In Progress").length;
  const completed = customers.filter(c => c.status === "Completed").length;
  const delivered = customers.filter(c => c.status === "Delivered").length;
  const revenue   = customers.reduce((s,c) => s + (c.paid ? Number(c.cost||0) : 0), 0);
  const unpaid    = customers.reduce((s,c) => s + (!c.paid ? Number(c.cost||0) : 0), 0);
  const recent    = [...customers].reverse().slice(0,5);

  return (
    <div style={{ padding:"28px 28px 40px" }}>
      {/* Hero */}
      <div style={{
        background:`linear-gradient(135deg, ${NAVY3} 0%, #0d2340 100%)`,
        borderRadius:16, padding:"28px 28px 24px",
        border:`1px solid ${BORDER}`, marginBottom:24, position:"relative", overflow:"hidden",
      }}>
        <div style={{
          position:"absolute", right:-20, top:-20, width:160, height:160,
          borderRadius:"50%", background:"rgba(218,162,28,0.05)", border:`1px solid rgba(218,162,28,0.1)`,
        }}/>
        <div style={{
          position:"absolute", right:30, top:30, width:80, height:80,
          borderRadius:"50%", background:"rgba(218,162,28,0.07)",
        }}/>
        <div style={{ position:"relative" }}>
          <div style={{ fontSize:13, color:"rgba(218,162,28,0.7)", fontWeight:600, letterSpacing:1, textTransform:"uppercase", marginBottom:8 }}>
            <GoldDot />TechShop Management System
          </div>
          <h1 style={{ fontSize:26, fontWeight:900, color:"#fff", margin:0, lineHeight:1.2 }}>
            Welcome back, <span style={{ color:GOLD }}>AE Tech</span> 👋
          </h1>
          <p style={{ color:"rgba(255,255,255,0.45)", fontSize:14, marginTop:8, marginBottom:20 }}>
            {customers.length} total repair job{customers.length !== 1 ? "s" : ""} registered
          </p>
          <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
            <Btn onClick={() => setView("add")} icon="＋">Register New Job</Btn>
            <Btn variant="outline" onClick={() => setView("customers")} icon="👥">View All Customers</Btn>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:12, marginBottom:24 }}>
        <StatCard icon="🛠" label="Total Jobs"   value={customers.length} sub="all time" />
        <StatCard icon="⏳" label="Pending"       value={pending}   accent="#E8A020" sub="awaiting work" />
        <StatCard icon="🔧" label="In Progress"   value={inProg}    accent="#3B9EFF" sub="being repaired" />
        <StatCard icon="✅" label="Completed"      value={completed} accent="#34C97B" sub="ready for pickup" />
        <StatCard icon="📦" label="Delivered"      value={delivered} accent="#A78BFA" sub="done" />
        <StatCard icon="💰" label="Revenue FCFA"  value={fmt(revenue)} accent={GOLD} sub={`${fmt(unpaid)} outstanding`} />
      </div>

      {/* Recent jobs */}
      {recent.length > 0 && (
        <div>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
            <h2 style={{ fontSize:16, fontWeight:700, color:"#fff", margin:0 }}>Recent Jobs</h2>
            <Btn variant="ghost" small onClick={() => setView("customers")}>View all →</Btn>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {recent.map(c => (
              <div key={c.id} style={{
                background:NAVY2, borderRadius:10, border:`1px solid ${BORDER}`,
                padding:"12px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:12,
              }}>
                <div style={{ minWidth:0 }}>
                  <div style={{ fontWeight:700, fontSize:15, color:"#fff", marginBottom:2 }}>{c.name}</div>
                  <div style={{ fontSize:12, color:"rgba(255,255,255,0.4)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                    {c.device} · {c.problem}
                  </div>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
                  <span style={{ fontSize:13, fontWeight:700, color: c.paid ? "#34C97B" : "#E8A020" }}>
                    {fmt(c.cost)} F
                  </span>
                  <StatusPill status={c.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {customers.length === 0 && (
        <Card style={{ textAlign:"center", padding:"48px 24px" }}>
          <div style={{ fontSize:48, marginBottom:12 }}>🛠</div>
          <div style={{ fontSize:18, fontWeight:700, color:"#fff", marginBottom:6 }}>No jobs yet</div>
          <div style={{ fontSize:14, color:"rgba(255,255,255,0.4)", marginBottom:20 }}>Register your first customer to get started</div>
          <Btn onClick={() => setView("add")} icon="＋">Register First Job</Btn>
        </Card>
      )}
    </div>
  );
}

/* ─── ADD CUSTOMER ─── */
function AddCustomerView({ onAdd }) {
  const empty = { name:"", whatsapp:"", device:"", problem:"", cost:"", paid:false, date:today(), status:"Pending" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);

  const set = (k,v) => setForm(f => ({ ...f, [k]:v }));

  const validate = () => {
    const e = {};
    if (!form.name.trim())               e.name    = "Customer name is required";
    if (!form.device)                    e.device  = "Select a device type";
    if (!form.problem.trim())            e.problem = "Problem description is required";
    if (!form.cost || isNaN(+form.cost)) e.cost    = "Enter a valid amount";
    return e;
  };

  const handleSave = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    onAdd({ ...form, id: uid(), cost: parseFloat(form.cost) });
    setForm(empty);
    setErrors({});
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div style={{ padding:"28px 28px 48px", maxWidth:640 }}>
      <div style={{ marginBottom:28 }}>
        <div style={{ fontSize:12, color:GOLD, fontWeight:600, letterSpacing:1, textTransform:"uppercase", marginBottom:6 }}>
          <GoldDot />New Repair Job
        </div>
        <h1 style={{ fontSize:24, fontWeight:900, color:"#fff", margin:0 }}>Register Customer</h1>
        <p style={{ color:"rgba(255,255,255,0.4)", fontSize:14, marginTop:6 }}>Fill in the details to create a new repair record.</p>
      </div>

      {saved && (
        <div style={{
          background:"rgba(52,201,123,0.12)", border:"1px solid rgba(52,201,123,0.3)",
          borderRadius:10, padding:"12px 16px", marginBottom:22,
          display:"flex", alignItems:"center", gap:10,
          color:"#34C97B", fontWeight:600, fontSize:14,
        }}>
          ✅ Customer registered successfully!
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:18 }}>
        {/* Row 1 */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
          <Input label="Customer Name *" placeholder="e.g. Jean-Paul Mbarga"
            value={form.name} onChange={e => set("name", e.target.value)} error={errors.name} />
          <Input label="WhatsApp Number" placeholder="+237 6XX XXX XXX"
            value={form.whatsapp} onChange={e => set("whatsapp", e.target.value)} />
        </div>

        {/* Device + Status */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
          <Select label="Device Type *" value={form.device} onChange={e => set("device",e.target.value)} error={errors.device}>
            <option value="">Select device…</option>
            {DEVICES.map(d => <option key={d} value={d}>{d}</option>)}
          </Select>
          <Select label="Initial Status" value={form.status} onChange={e => set("status",e.target.value)}>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>

        {/* Problem */}
        <Textarea label="Problem Description *" placeholder="Describe the issue, model, or any relevant details…"
          value={form.problem} onChange={e => set("problem", e.target.value)} error={errors.problem} />

        {/* Cost + Date */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
          <Input label="Cost (FCFA) *" type="number" placeholder="e.g. 15000"
            value={form.cost} onChange={e => set("cost", e.target.value)} error={errors.cost} />
          <Input label="Date Received" type="date"
            value={form.date} onChange={e => set("date", e.target.value)} />
        </div>

        {/* Payment toggle */}
        <Card style={{ padding:"16px 18px" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <div>
              <div style={{ fontSize:14, fontWeight:600, color:"#fff", marginBottom:2 }}>Payment Received</div>
              <div style={{ fontSize:12, color:"rgba(255,255,255,0.4)" }}>Mark as paid if payment was collected upfront</div>
            </div>
            <Toggle value={form.paid} onChange={v => set("paid",v)} />
          </div>
          {form.paid && (
            <div style={{ marginTop:10, background:"rgba(52,201,123,0.1)", borderRadius:6, padding:"6px 12px", fontSize:12, color:"#34C97B", fontWeight:600 }}>
              💰 {fmt(form.cost || 0)} FCFA will be marked as paid
            </div>
          )}
        </Card>

        {/* Actions */}
        <div style={{ display:"flex", gap:12, paddingTop:4 }}>
          <Btn onClick={handleSave} icon="💾" style={{ flex:1, justifyContent:"center" }}>Save Customer</Btn>
          <Btn variant="ghost" onClick={() => { setForm(empty); setErrors({}); }}>Clear</Btn>
        </div>
      </div>
    </div>
  );
}

/* ─── CUSTOMER LIST ─── */
function CustomerListView({ customers, onUpdate, onDelete }) {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterPaid, setFilterPaid] = useState("All");
  const [expandedId, setExpandedId] = useState(null);

  const filtered = customers.filter(c => {
    const q = search.toLowerCase();
    const matchQ = !q || c.name.toLowerCase().includes(q) || c.device.toLowerCase().includes(q) || (c.problem||"").toLowerCase().includes(q) || (c.whatsapp||"").includes(q);
    const matchS = filterStatus === "All" || c.status === filterStatus;
    const matchP = filterPaid === "All" || (filterPaid === "Paid" ? c.paid : !c.paid);
    return matchQ && matchS && matchP;
  }).reverse();

  const openWA = (num) => {
    if (!num) return;
    const clean = num.replace(/\D/g,"");
    window.open(`https://wa.me/${clean}`, "_blank");
  };

  return (
    <div style={{ padding:"28px 28px 48px" }}>
      {/* Header */}
      <div style={{ marginBottom:22 }}>
        <div style={{ fontSize:12, color:GOLD, fontWeight:600, letterSpacing:1, textTransform:"uppercase", marginBottom:6 }}>
          <GoldDot />{customers.length} record{customers.length!==1?"s":""}
        </div>
        <h1 style={{ fontSize:24, fontWeight:900, color:"#fff", margin:0 }}>All Customers</h1>
      </div>

      {/* Filters */}
      <div style={{ display:"flex", gap:10, marginBottom:16, flexWrap:"wrap" }}>
        <div style={{ position:"relative", flex:1, minWidth:200 }}>
          <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:"rgba(255,255,255,0.3)", fontSize:16 }}>🔍</span>
          <input
            style={{
              width:"100%", boxSizing:"border-box",
              background:"rgba(255,255,255,0.05)", border:`1px solid ${BORDER}`,
              borderRadius:8, padding:"10px 14px 10px 38px", fontSize:14,
              color:"#fff", outline:"none", fontFamily:"inherit",
            }}
            placeholder="Search name, device, problem…"
            value={search} onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          style={{
            background:NAVY2, border:`1px solid ${BORDER}`, borderRadius:8,
            padding:"10px 14px", fontSize:13, color:"rgba(255,255,255,0.8)",
            outline:"none", fontFamily:"inherit", cursor:"pointer",
          }}
          value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
        >
          <option value="All">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          style={{
            background:NAVY2, border:`1px solid ${BORDER}`, borderRadius:8,
            padding:"10px 14px", fontSize:13, color:"rgba(255,255,255,0.8)",
            outline:"none", fontFamily:"inherit", cursor:"pointer",
          }}
          value={filterPaid} onChange={e => setFilterPaid(e.target.value)}
        >
          <option value="All">All Payments</option>
          <option value="Paid">Paid</option>
          <option value="Unpaid">Unpaid</option>
        </select>
      </div>

      {/* Results count */}
      <div style={{ fontSize:12, color:"rgba(255,255,255,0.3)", marginBottom:14 }}>
        Showing {filtered.length} of {customers.length} records
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <Card style={{ textAlign:"center", padding:"48px 24px" }}>
          <div style={{ fontSize:40, marginBottom:12 }}>👥</div>
          <div style={{ fontSize:16, fontWeight:700, color:"rgba(255,255,255,0.6)" }}>No customers found</div>
          <div style={{ fontSize:13, color:"rgba(255,255,255,0.3)", marginTop:4 }}>Try adjusting your filters</div>
        </Card>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {filtered.map(c => {
            const expanded = expandedId === c.id;
            return (
              <div key={c.id} style={{
                background:NAVY2, borderRadius:12,
                border:`1px solid ${expanded ? GOLD+"44" : BORDER}`,
                overflow:"hidden", transition:"border-color 0.2s",
              }}>
                {/* Card header – always visible */}
                <div
                  onClick={() => setExpandedId(expanded ? null : c.id)}
                  style={{ padding:"14px 18px", cursor:"pointer", display:"flex", alignItems:"center", gap:12 }}
                >
                  {/* Avatar */}
                  <div style={{
                    width:40, height:40, borderRadius:10, background:`${GOLD}22`,
                    border:`1px solid ${GOLD}44`, display:"flex", alignItems:"center",
                    justifyContent:"center", fontSize:16, fontWeight:700, color:GOLD, flexShrink:0,
                  }}>
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:700, fontSize:15, color:"#fff", marginBottom:2 }}>{c.name}</div>
                    <div style={{ fontSize:12, color:"rgba(255,255,255,0.4)", display:"flex", gap:8, flexWrap:"wrap" }}>
                      <span>📱 {c.device}</span>
                      {c.whatsapp && <span>💬 {c.whatsapp}</span>}
                      <span>📅 {c.date}</span>
                    </div>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
                    <span style={{ fontSize:13, fontWeight:700, color: c.paid ? "#34C97B" : "#E8A020" }}>
                      {fmt(c.cost)} F
                    </span>
                    <StatusPill status={c.status} />
                    <span style={{ color:"rgba(255,255,255,0.3)", fontSize:12, marginLeft:4 }}>{expanded ? "▲" : "▼"}</span>
                  </div>
                </div>

                {/* Expanded detail */}
                {expanded && (
                  <div style={{ padding:"0 18px 16px", borderTop:`1px solid ${BORDER}` }}>
                    <div style={{ paddingTop:14, marginBottom:14 }}>
                      <div style={{ fontSize:12, color:GOLD, fontWeight:600, marginBottom:6, textTransform:"uppercase", letterSpacing:0.8 }}>Problem</div>
                      <div style={{ fontSize:14, color:"rgba(255,255,255,0.75)", lineHeight:1.6 }}>{c.problem}</div>
                    </div>

                    <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:14, padding:"10px 14px", background:"rgba(255,255,255,0.04)", borderRadius:8 }}>
                      <span style={{ fontSize:13, color:"rgba(255,255,255,0.5)" }}>Payment:</span>
                      <span style={{ fontWeight:700, color: c.paid ? "#34C97B" : "#E8A020", fontSize:13 }}>
                        {c.paid ? "✓ Paid" : "⏳ Unpaid"} — {fmt(c.cost)} FCFA
                      </span>
                    </div>

                    {/* Status buttons */}
                    <div style={{ marginBottom:12 }}>
                      <div style={{ fontSize:12, color:"rgba(255,255,255,0.3)", marginBottom:8, textTransform:"uppercase", letterSpacing:0.8 }}>Update Status</div>
                      <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                        {STATUSES.map(s => (
                          <button
                            key={s}
                            onClick={() => onUpdate(c.id, { status: s })}
                            style={{
                              padding:"6px 12px", borderRadius:7, border:"1px solid",
                              borderColor: c.status===s ? STATUS_META[s].color : "rgba(255,255,255,0.12)",
                              background: c.status===s ? STATUS_META[s].bg : "transparent",
                              color: c.status===s ? STATUS_META[s].color : "rgba(255,255,255,0.5)",
                              fontWeight:600, fontSize:11, cursor:"pointer", fontFamily:"inherit",
                              transition:"all 0.15s",
                            }}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                      {c.whatsapp && (
                        <Btn variant="whatsapp" small icon="💬" onClick={() => openWA(c.whatsapp)}>WhatsApp</Btn>
                      )}
                      <Btn
                        variant={c.paid ? "ghost" : "success"} small
                        icon={c.paid ? "💳" : "💰"}
                        onClick={() => onUpdate(c.id, { paid: !c.paid })}
                      >
                        {c.paid ? "Mark Unpaid" : "Mark Paid"}
                      </Btn>
                      <Btn
                        variant="danger" small icon="🗑"
                        onClick={() => { if(confirm(`Delete record for ${c.name}?`)) onDelete(c.id); }}
                      >
                        Delete
                      </Btn>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─── DASHBOARD ─── */
function Bar({ pct, color, height=8 }) {
  return (
    <div style={{ background:"rgba(255,255,255,0.07)", borderRadius:height, height, overflow:"hidden", flex:1 }}>
      <div style={{ background:color, height:"100%", width:`${Math.min(100, pct||0)}%`, borderRadius:height, transition:"width 0.6s ease" }} />
    </div>
  );
}

function DashboardView({ customers }) {
  const total     = customers.length;
  const byStatus  = STATUSES.reduce((a,s) => ({ ...a, [s]: customers.filter(c=>c.status===s).length }), {});
  const byDevice  = DEVICES.reduce((a,d)  => ({ ...a, [d]: customers.filter(c=>c.device===d).length }), {});
  const totalRev  = customers.reduce((s,c) => s + Number(c.cost||0), 0);
  const paidRev   = customers.reduce((s,c) => s + (c.paid ? Number(c.cost||0) : 0), 0);
  const unpaidRev = totalRev - paidRev;
  const colRate   = totalRev ? Math.round((paidRev/totalRev)*100) : 0;
  const maxDev    = Math.max(...Object.values(byDevice), 1);

  const STATUS_COLORS = { "Pending":"#E8A020","In Progress":"#3B9EFF","Completed":"#34C97B","Delivered":"#A78BFA" };
  const DEVICE_ICONS  = { Phone:"📱", Laptop:"💻", Tablet:"📟", Desktop:"🖥", Printer:"🖨", Other:"🔌" };

  return (
    <div style={{ padding:"28px 28px 48px" }}>
      <div style={{ marginBottom:24 }}>
        <div style={{ fontSize:12, color:GOLD, fontWeight:600, letterSpacing:1, textTransform:"uppercase", marginBottom:6 }}>
          <GoldDot />Analytics
        </div>
        <h1 style={{ fontSize:24, fontWeight:900, color:"#fff", margin:0 }}>Dashboard</h1>
        <p style={{ color:"rgba(255,255,255,0.4)", fontSize:14, marginTop:4 }}>Real-time overview of all shop operations</p>
      </div>

      {/* Top stats */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:12, marginBottom:20 }}>
        <StatCard icon="🛠" label="Total"      value={total}          />
        <StatCard icon="⏳" label="Pending"    value={byStatus["Pending"]}    accent="#E8A020" />
        <StatCard icon="🔧" label="In Progress" value={byStatus["In Progress"]} accent="#3B9EFF" />
        <StatCard icon="✅" label="Completed"  value={byStatus["Completed"]}  accent="#34C97B" />
        <StatCard icon="📦" label="Delivered"  value={byStatus["Delivered"]}  accent="#A78BFA" />
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:16 }}>
        {/* Revenue */}
        <Card>
          <div style={{ fontSize:14, fontWeight:700, color:"#fff", marginBottom:16, display:"flex", alignItems:"center", gap:6 }}>
            💰 Revenue Breakdown
          </div>
          {[
            { label:"Total Billed", value:totalRev, color:"#fff" },
            { label:"Collected",    value:paidRev,  color:"#34C97B" },
            { label:"Outstanding",  value:unpaidRev, color:"#E8A020" },
          ].map(r => (
            <div key={r.label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:"1px solid rgba(255,255,255,0.05)" }}>
              <span style={{ fontSize:13, color:"rgba(255,255,255,0.5)" }}>{r.label}</span>
              <span style={{ fontWeight:700, fontSize:14, color:r.color }}>{fmt(r.value)} F</span>
            </div>
          ))}
          <div style={{ marginTop:16 }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
              <span style={{ fontSize:12, color:"rgba(255,255,255,0.4)" }}>Collection rate</span>
              <span style={{ fontSize:13, fontWeight:700, color:"#34C97B" }}>{colRate}%</span>
            </div>
            <Bar pct={colRate} color="#34C97B" height={6} />
          </div>
        </Card>

        {/* Status breakdown */}
        <Card>
          <div style={{ fontSize:14, fontWeight:700, color:"#fff", marginBottom:16 }}>📊 Status Breakdown</div>
          {STATUSES.map(s => (
            <div key={s} style={{ marginBottom:12 }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                <span style={{ fontSize:13, color:"rgba(255,255,255,0.6)", display:"flex", alignItems:"center", gap:6 }}>
                  <span style={{ width:7, height:7, borderRadius:"50%", background:STATUS_COLORS[s], display:"inline-block" }} />
                  {s}
                </span>
                <span style={{ fontSize:13, fontWeight:700, color:STATUS_COLORS[s] }}>{byStatus[s]}</span>
              </div>
              <Bar pct={total ? (byStatus[s]/total)*100 : 0} color={STATUS_COLORS[s]} />
            </div>
          ))}
        </Card>
      </div>

      {/* Device breakdown */}
      <Card>
        <div style={{ fontSize:14, fontWeight:700, color:"#fff", marginBottom:16 }}>📱 Device Types</div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:12 }}>
          {DEVICES.map(d => byDevice[d] > 0 && (
            <div key={d} style={{ background:"rgba(255,255,255,0.04)", borderRadius:8, padding:"12px 14px" }}>
              <div style={{ fontSize:20, marginBottom:6 }}>{DEVICE_ICONS[d]}</div>
              <div style={{ fontSize:20, fontWeight:800, color:GOLD, lineHeight:1 }}>{byDevice[d]}</div>
              <div style={{ fontSize:11, color:"rgba(255,255,255,0.4)", marginTop:3, textTransform:"uppercase", letterSpacing:0.5 }}>{d}</div>
              <div style={{ marginTop:8 }}>
                <Bar pct={(byDevice[d]/maxDev)*100} color={GOLD} height={4} />
              </div>
            </div>
          ))}
        </div>
        {Object.values(byDevice).every(v=>v===0) && (
          <div style={{ textAlign:"center", color:"rgba(255,255,255,0.3)", fontSize:14, padding:"20px 0" }}>No data yet</div>
        )}
      </Card>
    </div>
  );
}

/* ─── PROFILE ─── */
function ProfileView({ customers }) {
  const [notifs, setNotifs] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const total     = customers.length;
  const completed = customers.filter(c=>c.status==="Completed"||c.status==="Delivered").length;
  const pending   = customers.filter(c=>c.status==="Pending").length;

  return (
    <div style={{ padding:"28px 28px 48px", maxWidth:580 }}>
      <div style={{ marginBottom:24 }}>
        <div style={{ fontSize:12, color:GOLD, fontWeight:600, letterSpacing:1, textTransform:"uppercase", marginBottom:6 }}>
          <GoldDot />Account
        </div>
        <h1 style={{ fontSize:24, fontWeight:900, color:"#fff", margin:0 }}>Profile</h1>
      </div>

      {/* Profile card */}
      <Card style={{ marginBottom:16, background:`linear-gradient(135deg, ${NAVY3} 0%, #0c2040 100%)` }}>
        <div style={{ display:"flex", alignItems:"center", gap:16, marginBottom:20 }}>
          <div style={{
            width:64, height:64, borderRadius:16,
            background:`${GOLD}22`, border:`2px solid ${GOLD}55`,
            display:"flex", alignItems:"center", justifyContent:"center",
            fontSize:28, flexShrink:0,
          }}>
            👤
          </div>
          <div>
            <div style={{ fontSize:20, fontWeight:800, color:"#fff" }}>AE TECH</div>
            <div style={{ fontSize:13, color:"rgba(255,255,255,0.4)", marginTop:2 }}>ae.tech@example.com</div>
            <div style={{ fontSize:11, color:GOLD, fontWeight:600, marginTop:4 }}>
              <GoldDot />Shop Owner
            </div>
          </div>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, borderTop:`1px solid ${BORDER}`, paddingTop:16 }}>
          {[
            { label:"Total Jobs", value:total, color:"#fff" },
            { label:"Completed", value:completed, color:"#34C97B" },
            { label:"Pending", value:pending, color:"#E8A020" },
          ].map(s => (
            <div key={s.label} style={{ textAlign:"center" }}>
              <div style={{ fontSize:22, fontWeight:800, color:s.color }}>{s.value}</div>
              <div style={{ fontSize:11, color:"rgba(255,255,255,0.35)", marginTop:2, textTransform:"uppercase", letterSpacing:0.5 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Settings */}
      <Card style={{ marginBottom:16 }}>
        <div style={{ fontSize:13, fontWeight:700, color:GOLD, textTransform:"uppercase", letterSpacing:0.8, marginBottom:14 }}>Settings</div>
        {[
          { icon:"🌙", label:"Dark Mode",     sub:"Toggle app theme",       value:darkMode, set:setDarkMode },
          { icon:"🔔", label:"Notifications", sub:"Receive repair alerts",  value:notifs,   set:setNotifs },
        ].map(s => (
          <div key={s.label} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 0", borderBottom:`1px solid ${BORDER}` }}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <span style={{ fontSize:18, width:24, textAlign:"center" }}>{s.icon}</span>
              <div>
                <div style={{ fontSize:14, fontWeight:600, color:"#fff" }}>{s.label}</div>
                <div style={{ fontSize:12, color:"rgba(255,255,255,0.35)" }}>{s.sub}</div>
              </div>
            </div>
            <Toggle value={s.value} onChange={s.set} />
          </div>
        ))}
      </Card>

      {/* Help & Support */}
      <Card style={{ marginBottom:16 }}>
        <div style={{ fontSize:13, fontWeight:700, color:GOLD, textTransform:"uppercase", letterSpacing:0.8, marginBottom:14 }}>Help & Support</div>
        {[["❓","FAQ"],["✉️","Contact Us"],["🔒","Privacy Policy"],["📋","Terms of Service"]].map(([icon,label]) => (
          <div key={label} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 0", borderBottom:`1px solid ${BORDER}`, cursor:"pointer" }}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <span style={{ fontSize:16, width:24, textAlign:"center" }}>{icon}</span>
              <span style={{ fontSize:14, color:"rgba(255,255,255,0.75)" }}>{label}</span>
            </div>
            <span style={{ color:"rgba(255,255,255,0.25)", fontSize:16 }}>›</span>
          </div>
        ))}
      </Card>

      <Btn variant="danger" icon="🚪" style={{ width:"100%", justifyContent:"center" }}
        onClick={() => alert("Logout requires authentication setup.")}>
        Sign Out
      </Btn>

      <div style={{ textAlign:"center", marginTop:20, fontSize:12, color:"rgba(255,255,255,0.2)" }}>
        TechShop Management System · v1.0.0 · Yaoundé, Cameroun
      </div>
    </div>
  );
}

/* ─── MOBILE BOTTOM NAV ─── */
function BottomNav({ view, setView }) {
  const items = [
    { id:"home",      icon:"⚡", label:"Home"    },
    { id:"customers", icon:"👥", label:"Jobs"     },
    { id:"add",       icon:"＋", label:"Add",  fab:true },
    { id:"dashboard", icon:"📊", label:"Stats"   },
    { id:"profile",   icon:"👤", label:"Profile" },
  ];
  return (
    <div style={{
      display:"flex", background:NAVY, borderTop:`1px solid ${BORDER}`,
      position:"sticky", bottom:0, zIndex:50,
    }}>
      {items.map(n => n.fab ? (
        <button
          key={n.id}
          onClick={() => setView(n.id)}
          style={{
            flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
            border:"none", background:"none", cursor:"pointer", padding:"6px 0 10px",
            position:"relative",
          }}
        >
          <div style={{
            width:50, height:50, borderRadius:"50%", background:GOLD,
            display:"flex", alignItems:"center", justifyContent:"center",
            fontSize:24, color:NAVY, fontWeight:900,
            position:"absolute", top:-18, boxShadow:`0 0 0 4px ${NAVY}, 0 4px 16px rgba(218,162,28,0.4)`,
          }}>＋</div>
          <div style={{ marginTop:36, fontSize:10, color:"rgba(255,255,255,0.4)" }}>Add</div>
        </button>
      ) : (
        <button
          key={n.id}
          onClick={() => setView(n.id)}
          style={{
            flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
            border:"none", background:"none", cursor:"pointer", padding:"10px 0",
            color: view===n.id ? GOLD : "rgba(255,255,255,0.35)",
            transition:"color 0.15s",
          }}
        >
          <span style={{ fontSize:20, marginBottom:2 }}>{n.icon}</span>
          <span style={{ fontSize:10, fontWeight:600 }}>{n.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ─── ROOT APP ─── */
export default function App() {
  const [store, setStore] = useState(() => persist.load());
  const [view, setView]   = useState("home");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  const saveStore = (s) => { setStore(s); persist.save(s); };

  const addCustomer = useCallback((c) => {
    setStore(s => {
      const updated = { ...s, customers: [...s.customers, { ...c, id: s.nextId }], nextId: s.nextId+1 };
      persist.save(updated);
      return updated;
    });
  }, []);

  const updateCustomer = useCallback((id, patch) => {
    setStore(s => {
      const updated = { ...s, customers: s.customers.map(c => c.id===id ? { ...c, ...patch } : c) };
      persist.save(updated);
      return updated;
    });
  }, []);

  const deleteCustomer = useCallback((id) => {
    setStore(s => {
      const updated = { ...s, customers: s.customers.filter(c => c.id!==id) };
      persist.save(updated);
      return updated;
    });
  }, []);

  const PAGE_TITLES = { home:"TechShop", add:"New Job", customers:"Customers", dashboard:"Dashboard", profile:"Profile" };

  const viewMap = {
    home:      <HomeView setView={setView} customers={store.customers} />,
    add:       <AddCustomerView onAdd={addCustomer} />,
    customers: <CustomerListView customers={store.customers} onUpdate={updateCustomer} onDelete={deleteCustomer} />,
    dashboard: <DashboardView customers={store.customers} />,
    profile:   <ProfileView customers={store.customers} />,
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", minHeight:"100vh", background:NAVY, fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700;900&display=swap" rel="stylesheet" />
      <div style={{ display:"flex", flex:1, overflow:"hidden" }}>
        {/* Desktop sidebar */}
        {!isMobile && (
          <Sidebar view={view} setView={setView} isMobile={false} open={true} setOpen={setSidebarOpen} />
        )}
        {/* Mobile sidebar */}
        {isMobile && (
          <Sidebar view={view} setView={setView} isMobile={true} open={sidebarOpen} setOpen={setSidebarOpen} />
        )}

        {/* Main content */}
        <div style={{ flex:1, overflowY:"auto", display:"flex", flexDirection:"column" }}>
          {/* Mobile top bar */}
          {isMobile && <TopBar title={PAGE_TITLES[view]} setOpen={setSidebarOpen} />}

          <div style={{ flex:1 }}>
            {viewMap[view]}
          </div>

          {/* Mobile bottom nav */}
          {isMobile && <BottomNav view={view} setView={setView} />}
        </div>
      </div>
    </div>
  );
}

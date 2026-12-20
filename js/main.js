"use strict";
/* Ledgerly — expense tracker & budget planner. Vanilla JS, zero dependencies.
   All state lives in localStorage under one versioned key. */
const $ = id => document.getElementById(id);
const LS_KEY = "ledgerly.v1";
const CURRENCIES = { USD:"$", EUR:"€", EGP:"E£", GBP:"£" };
const EXPENSE_CATS = [
  ["Housing","#0f766e"],["Food & Dining","#f59e0b"],["Transport","#3b82f6"],
  ["Shopping","#ec4899"],["Utilities","#8b5cf6"],["Health","#ef4444"],
  ["Entertainment","#06b6d4"],["Education","#84cc16"],["Other","#64748b"]
];
const INCOME_CATS = [
  ["Salary","#15803d"],["Freelance","#14b8a6"],["Business","#0ea5e9"],
  ["Investment","#a855f7"],["Gift","#f97316"],["Other Income","#64748b"]
];
const ALL_CATS = [...EXPENSE_CATS, ...INCOME_CATS];
const catColor = name => (ALL_CATS.find(c=>c[0]===name)||["","#64748b"])[1];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
const esc = s => String(s??"").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad = n => String(n).padStart(2,"0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const monthKey = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}`;
const inMonth = (tx, view) => tx.date.startsWith(monthKey(view));
const round2 = n => Math.round(n*100)/100;

let state = load();
let view = new Date(); view.setDate(1);
let formType = "expense";
let barGeom = [], donutSlices = [];

function seed(){
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const d = (day, off=0) => iso(new Date(y, m+off, Math.min(day, 28)));
  const tx = (type, amount, category, date, note) => ({id:uid()+Math.random(), type, amount, category, date, note});
  return {
    currency:"USD",
    budgets:{ "Housing":900,"Food & Dining":450,"Transport":180,"Shopping":250,"Utilities":220,"Health":150,"Entertainment":120,"Education":100,"Other":100 },
    transactions:[
      tx("income",3200,"Salary",d(1),"Monthly salary"),
      tx("income",450,"Freelance",d(9),"Freelance design project"),
      tx("expense",850,"Housing",d(2),"Rent"),
      tx("expense",96.40,"Food & Dining",d(3),"Weekly groceries"),
      tx("expense",42,"Transport",d(4),"Fuel"),
      tx("expense",128.75,"Utilities",d(5),"Electricity & internet"),
      tx("expense",64.20,"Food & Dining",d(7),"Dinner with friends"),
      tx("expense",89.99,"Shopping",d(8),"New headphones"),
      tx("expense",35,"Health",d(10),"Pharmacy"),
      tx("expense",54.60,"Food & Dining",d(12),"Groceries top-up"),
      tx("expense",28,"Entertainment",d(13),"Cinema tickets"),
      tx("expense",120,"Education",d(14),"Online course"),
      tx("expense",18.50,"Transport",d(15),"Taxi rides"),
      tx("income",3200,"Salary",d(1,-1),"Monthly salary"),
      tx("expense",850,"Housing",d(2,-1),"Rent"),
      tx("expense",210.30,"Food & Dining",d(11,-1),"Groceries (last month)"),
      tx("expense",76,"Utilities",d(6,-1),"Water & electricity")
    ]
  };
}
function load(){
  try{
    const raw = localStorage.getItem(LS_KEY);
    if(raw){ const s = JSON.parse(raw);
      if(s && Array.isArray(s.transactions)) return {currency:s.currency||"USD", budgets:s.budgets||{}, transactions:s.transactions};
    }
  }catch(e){/* corrupted storage falls through to seed */}
  const s = seed();
  try{ localStorage.setItem(LS_KEY, JSON.stringify(s)); }catch(e){}
  return s;
}
function save(){ try{ localStorage.setItem(LS_KEY, JSON.stringify(state)); }catch(e){ toast("Could not save — browser storage is unavailable."); } }
function fmt(n){
  const sym = CURRENCIES[state.currency] || "$";
  const sign = n < 0 ? "-" : "";
  return sign + sym + Math.abs(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
}
let toastTimer;
function toast(msg){
  const t = $("toast"); t.textContent = msg; t.hidden = false;
  requestAnimationFrame(()=>t.classList.add("show"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{ t.classList.remove("show"); setTimeout(()=>t.hidden=true,260); }, 3200);
}

/* ---------- Form ---------- */
function fillCategories(){
  const cats = formType==="income" ? INCOME_CATS : EXPENSE_CATS;
  $("txCategory").innerHTML = cats.map(c=>`<option value="${esc(c[0])}">${esc(c[0])}</option>`).join("");
}
function setType(type){
  formType = type;
  $("typeExpense").classList.toggle("is-active", type==="expense");
  $("typeIncome").classList.toggle("is-active", type==="income");
  const editing = Boolean($("txId").value);
  $("submitBtn").textContent = editing ? "Save changes" : (type==="income" ? "Add income" : "Add expense");
  $("submitBtn").classList.toggle("is-income", type==="income");
  fillCategories();
}
function resetForm(){
  $("txForm").reset(); $("txId").value = "";
  $("txDate").value = iso(new Date());
  $("formTitle").textContent = "Add transaction";
  $("formSub").textContent = "Record income or an expense. It is saved instantly in your browser.";
  $("cancelEditBtn").hidden = true; $("formError").hidden = true;
  setType(formType);
}
function formError(msg){ const e=$("formError"); e.textContent=msg; e.hidden=false; }

$("typeExpense").addEventListener("click",()=>setType("expense"));
$("typeIncome").addEventListener("click",()=>setType("income"));
$("cancelEditBtn").addEventListener("click", resetForm);
$("txForm").addEventListener("submit", e=>{
  e.preventDefault(); $("formError").hidden = true;
  const amount = round2(parseFloat($("txAmount").value));
  const date = $("txDate").value, category = $("txCategory").value;
  const note = $("txNote").value.trim();
  if(!isFinite(amount) || amount <= 0) return formError("Enter an amount greater than zero.");
  if(amount > 999999999) return formError("That amount looks too large — please check it.");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date))) return formError("Pick a valid date.");
  if(!category) return formError("Choose a category.");
  const id = $("txId").value;
  if(id){
    const tx = state.transactions.find(t=>t.id===id);
    if(tx) Object.assign(tx,{type:formType,amount,category,date,note});
    toast("Transaction updated.");
  }else{
    state.transactions.push({id:uid(),type:formType,amount,category,date,note});
    toast(formType==="income" ? "Income added." : "Expense added.");
  }
  save();
  const [y,m] = date.split("-").map(Number); view = new Date(y, m-1, 1);
  resetForm(); render();
});

/* ---------- Month navigation ---------- */
$("prevMonth").addEventListener("click",()=>{ view.setMonth(view.getMonth()-1); render(); });
$("nextMonth").addEventListener("click",()=>{ view.setMonth(view.getMonth()+1); render(); });
$("todayBtn").addEventListener("click",()=>{ view=new Date(); view.setDate(1); render(); });

/* ---------- Currency / export / import / reset ---------- */
$("currencySelect").addEventListener("change", e=>{
  state.currency = e.target.value; save(); render();
  toast("Currency set to " + state.currency + " (amounts are not converted).");
});
const csvCell = v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g,'""') + '"' : String(v);
$("exportBtn").addEventListener("click",()=>{
  if(!state.transactions.length) return toast("Nothing to export yet.");
  const rows = [["date","type","category","amount","note"],
    ...[...state.transactions].sort((a,b)=>a.date.localeCompare(b.date))
      .map(t=>[t.date,t.type,t.category,t.amount.toFixed(2),t.note||""])];
  const blob = new Blob([rows.map(r=>r.map(csvCell).join(",")).join("\r\n")],{type:"text/csv"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "ledgerly-transactions.csv"; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
  toast("CSV exported — " + state.transactions.length + " transactions.");
});
function parseCSV(text){
  const rows=[]; let row=[], cell="", quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){ if(c==='"'){ if(text[i+1]==='"'){cell+='"';i++;} else quoted=false; } else cell+=c; }
    else if(c==='"') quoted=true;
    else if(c===","){ row.push(cell); cell=""; }
    else if(c==="\n"||c==="\r"){ if(c==="\r"&&text[i+1]==="\n")i++; row.push(cell); cell=""; if(row.some(v=>v.trim()))rows.push(row); row=[]; }
    else cell+=c;
  }
  row.push(cell); if(row.some(v=>v.trim())) rows.push(row);
  return rows;
}
$("importFile").addEventListener("change", e=>{
  const file = e.target.files[0]; e.target.value = "";
  if(!file) return;
  file.text().then(text=>{
    const rows = parseCSV(text);
    if(!rows.length) return toast("That CSV looks empty.");
    const head = rows[0].map(h=>h.trim().toLowerCase());
    const idx = n => head.indexOf(n);
    const hasHead = idx("date")>-1 && idx("amount")>-1;
    const cols = hasHead ? {date:idx("date"),type:idx("type"),category:idx("category"),amount:idx("amount"),note:idx("note")}
                         : {date:0,type:1,category:2,amount:3,note:4};
    let added=0, skipped=0;
    for(const r of (hasHead?rows.slice(1):rows)){
      const date=(r[cols.date]||"").trim();
      const amount=round2(Math.abs(parseFloat(r[cols.amount])));
      const type=/income/i.test(r[cols.type]||"") ? "income" : "expense";
      const known = ALL_CATS.map(c=>c[0]);
      let category=(r[cols.category]||"").trim();
      if(!known.includes(category)) category = type==="income" ? "Other Income" : "Other";
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isFinite(amount) || amount<=0){ skipped++; continue; }
      state.transactions.push({id:uid(),type,amount,category,date,note:(r[cols.note]||"").trim().slice(0,90)});
      added++;
    }
    save(); render();
    toast(added ? `Imported ${added} transaction${added===1?"":"s"}${skipped?`, skipped ${skipped} invalid row${skipped===1?"":"s"}`:""}.`
                : "No valid rows found. Expected columns: date,type,category,amount,note.");
  }).catch(()=>toast("Could not read that file."));
});
$("resetBtn").addEventListener("click",()=>{
  if(!confirm("Reset Ledgerly to the demo data? Your current transactions and budgets will be replaced.")) return;
  state = seed(); save(); view = new Date(); view.setDate(1);
  $("currencySelect").value = state.currency; resetForm(); render();
  toast("Demo data restored.");
});

/* ---------- Filters ---------- */
["searchInput","filterCategory","filterType","sortSelect"].forEach(id=>{
  $(id).addEventListener("input", renderList);
  $(id).addEventListener("change", renderList);
});
$("clearFiltersBtn").addEventListener("click",()=>{
  $("searchInput").value=""; $("filterCategory").value=""; $("filterType").value=""; $("sortSelect").value="date-desc";
  renderList();
});

/* ---------- Rendering ---------- */
function monthTxs(){ return state.transactions.filter(t=>inMonth(t,view)); }
function render(){
  const now = new Date();
  const label = view.toLocaleDateString("en-US",{month:"long",year:"numeric"});
  $("monthLabel").textContent = label;
  const diff = (view.getFullYear()-now.getFullYear())*12 + view.getMonth()-now.getMonth();
  $("monthSub").textContent = diff===0 ? "Current month" : diff===-1 ? "Last month" : diff===1 ? "Next month"
    : diff<0 ? `${-diff} months ago` : `In ${diff} months`;
  $("budgetMonthLabel").textContent = label;
  $("amountSymbol").textContent = CURRENCIES[state.currency]||"$";
  renderStats(); renderBudgets(); renderDonut(); renderBars(); renderList();
}
function renderStats(){
  const txs = monthTxs();
  const income = txs.filter(t=>t.type==="income"), expense = txs.filter(t=>t.type==="expense");
  const inc = income.reduce((s,t)=>s+t.amount,0), exp = expense.reduce((s,t)=>s+t.amount,0);
  const balance = state.transactions.reduce((s,t)=>s+(t.type==="income"?t.amount:-t.amount),0);
  $("statBalance").textContent = fmt(balance);
  $("statBalanceNote").textContent = `All time · ${state.transactions.length} transactions`;
  $("statIncome").textContent = fmt(inc);
  $("statIncomeNote").textContent = `${income.length} income entr${income.length===1?"y":"ies"} this month`;
  $("statExpenses").textContent = fmt(exp);
  $("statExpensesNote").textContent = `${expense.length} expense entr${expense.length===1?"y":"ies"} this month`;
  if(inc>0){
    const rate = (inc-exp)/inc*100;
    $("statSavings").textContent = rate.toFixed(1)+"%";
    $("savingsBarFill").style.width = Math.max(0,Math.min(100,rate))+"%";
    $("statSavingsNote").textContent = rate>=20 ? "Healthy — 20%+ of income kept"
      : rate>=0 ? "Share of income kept" : "Spending more than you earn";
  }else{
    $("statSavings").textContent = "—"; $("savingsBarFill").style.width="0";
    $("statSavingsNote").textContent = "Add income to see your rate";
  }
}
function renderBudgets(){
  const spent = {};
  monthTxs().filter(t=>t.type==="expense").forEach(t=>spent[t.category]=(spent[t.category]||0)+t.amount);
  let totalBudget=0, totalSpent=0;
  $("budgetList").innerHTML = EXPENSE_CATS.map(([name,color])=>{
    const budget = Number(state.budgets[name])||0, used = spent[name]||0;
    totalBudget+=budget; totalSpent+=used;
    const pct = budget>0 ? used/budget*100 : (used>0?100:0);
    const over = budget>0 && used>budget, warn = !over && pct>=80 && budget>0;
    const barColor = over ? "#dc2626" : warn ? "#d97706" : color;
    const note = budget<=0 ? (used>0 ? "No budget set for this category" : "Set a monthly limit")
      : over ? `Over by ${fmt(used-budget)}` : `${fmt(budget-used)} left · ${pct.toFixed(0)}% used`;
    return `<div class="budget-row">
      <div class="budget-row-head">
        <span class="cat-dot" style="background:${color}"></span>
        <span class="budget-name">${esc(name)}</span>
        <span class="budget-amounts${over?" over":""}"><b>${fmt(used)}</b> of</span>
        <label class="budget-edit"><span>${esc(CURRENCIES[state.currency]||"$")}</span>
          <input type="number" min="0" step="1" inputmode="decimal" value="${budget||""}" placeholder="0"
            data-budget="${esc(name)}" aria-label="Monthly budget for ${esc(name)}"></label>
      </div>
      <div class="progress" role="progressbar" aria-valuenow="${Math.min(100,Math.round(pct))}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(name)} budget used">
        <span style="width:${Math.min(100,pct)}%;background:${barColor}"></span></div>
      <p class="budget-note${over?" over":warn?" warn":""}">${esc(note)}</p>
    </div>`;
  }).join("");
  $("budgetTotal").innerHTML = totalBudget>0
    ? `Budgeted <b>${fmt(totalBudget)}</b> · spent <b>${fmt(totalSpent)}</b> · <b>${fmt(totalBudget-totalSpent)}</b> remaining across all categories.`
    : `Spent <b>${fmt(totalSpent)}</b> this month. Set category limits above to start planning.`;
  $("budgetList").querySelectorAll("[data-budget]").forEach(input=>{
    input.addEventListener("change",()=>{
      const v = round2(parseFloat(input.value));
      if(isFinite(v) && v>0) state.budgets[input.dataset.budget]=v;
      else delete state.budgets[input.dataset.budget];
      save(); renderBudgets(); toast("Budget updated for " + input.dataset.budget + ".");
    });
  });
}
function setupCanvas(canvas, cssW, cssH){
  const dpr = window.devicePixelRatio||1;
  canvas.width = cssW*dpr; canvas.height = cssH*dpr;
  const ctx = canvas.getContext("2d"); ctx.setTransform(dpr,0,0,dpr,0,0);
  return ctx;
}
function renderDonut(){
  const byCat = {};
  monthTxs().filter(t=>t.type==="expense").forEach(t=>byCat[t.category]=(byCat[t.category]||0)+t.amount);
  const entries = Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
  const total = entries.reduce((s,e)=>s+e[1],0);
  const canvas = $("donutChart"), ctx = setupCanvas(canvas,230,230);
  ctx.clearRect(0,0,230,230); donutSlices=[];
  $("donutEmpty").hidden = total>0;
  $("donutCenter").innerHTML = `<strong>${total>0?fmt(total):"—"}</strong><small>total spent</small>`;
  if(total>0){
    let angle = -Math.PI/2;
    for(const [name,value] of entries){
      const sweep = value/total*Math.PI*2;
      ctx.beginPath();
      ctx.arc(115,115,92,angle,angle+sweep);
      ctx.arc(115,115,60,angle+sweep,angle,true);
      ctx.closePath(); ctx.fillStyle = catColor(name); ctx.fill();
      ctx.strokeStyle="#fff"; ctx.lineWidth=2; ctx.stroke();
      donutSlices.push({name,value,start:angle,end:angle+sweep});
      angle += sweep;
    }
  }else{
    ctx.beginPath(); ctx.arc(115,115,92,0,Math.PI*2); ctx.arc(115,115,60,0,Math.PI*2,true);
    ctx.fillStyle="#e2e8f0"; ctx.fill();
  }
  $("donutLegend").innerHTML = entries.map(([name,value])=>
    `<li><span class="cat-dot" style="background:${catColor(name)}"></span>
     <span class="lg-name">${esc(name)}</span>
     <span class="lg-val"><b>${fmt(value)}</b> · ${(value/total*100).toFixed(0)}%</span></li>`).join("");
}
$("donutChart").addEventListener("mousemove", e=>{
  const r = e.target.getBoundingClientRect();
  const x = (e.clientX-r.left)*(230/r.width)-115, y=(e.clientY-r.top)*(230/r.height)-115;
  const dist = Math.hypot(x,y);
  let a = Math.atan2(y,x); if(a < -Math.PI/2) a += Math.PI*2;
  const slice = dist>=60 && dist<=92 ? donutSlices.find(s=>a>=s.start && a<=s.end) : null;
  const total = donutSlices.reduce((s,v)=>s+v.value,0);
  $("donutCenter").innerHTML = slice
    ? `<strong>${fmt(slice.value)}</strong><small>${esc(slice.name)} · ${(slice.value/total*100).toFixed(0)}%</small>`
    : `<strong>${total>0?fmt(total):"—"}</strong><small>total spent</small>`;
});
$("donutChart").addEventListener("mouseleave", renderDonut);

function renderBars(){
  const canvas = $("barChart");
  const cssW = canvas.clientWidth || canvas.parentElement.clientWidth - 40 || 520;
  const cssH = 260, ctx = setupCanvas(canvas, cssW, cssH);
  ctx.clearRect(0,0,cssW,cssH); barGeom=[];
  const days = new Date(view.getFullYear(), view.getMonth()+1, 0).getDate();
  const perDay = Array(days).fill(0);
  monthTxs().filter(t=>t.type==="expense").forEach(t=>{ perDay[Number(t.date.slice(8,10))-1]+=t.amount; });
  const total = perDay.reduce((s,v)=>s+v,0), max = Math.max(...perDay,0);
  $("barEmpty").hidden = total>0;
  const peakDay = perDay.indexOf(max);
  $("barPeak").innerHTML = total>0 ? `Peak day: <b>${view.toLocaleDateString("en-US",{month:"short"})} ${peakDay+1} · ${fmt(max)}</b>` : "Peak day: —";
  $("barAvg").innerHTML = total>0 ? `Daily average: <b>${fmt(total/days)}</b>` : "Daily average: —";
  if(total<=0) return;
  const padL=8, padR=8, padT=14, padB=24, plotH=cssH-padT-padB, plotW=cssW-padL-padR;
  const slot = plotW/days, barW = Math.max(3, Math.min(20, slot*0.62));
  ctx.strokeStyle="#e2e8f0"; ctx.lineWidth=1;
  [0,0.5,1].forEach(f=>{ const y=padT+plotH*(1-f);
    ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(cssW-padR,y); ctx.stroke();
    ctx.fillStyle="#94a3b8"; ctx.font="10px sans-serif"; ctx.textAlign="left";
    ctx.fillText(fmt(max*f).replace(/\.00$/,""), padL+2, y-3); });
  const today = new Date();
  perDay.forEach((value,i)=>{
    const h = max>0 ? value/max*plotH : 0;
    const x = padL + slot*i + (slot-barW)/2, y = padT+plotH-h;
    const isToday = today.getFullYear()===view.getFullYear() && today.getMonth()===view.getMonth() && today.getDate()===i+1;
    ctx.fillStyle = value===max ? "#dc2626" : isToday ? "#0f766e" : "#14b8a6";
    if(value>0){ ctx.beginPath();
      if(ctx.roundRect) ctx.roundRect(x,y,barW,h,[3,3,0,0]); else ctx.rect(x,y,barW,h);
      ctx.fill(); }
    barGeom.push({x:padL+slot*i, w:slot, day:i+1, value});
    if((i+1)%5===1 || i+1===days){ ctx.fillStyle="#94a3b8"; ctx.font="10px sans-serif"; ctx.textAlign="center";
      ctx.fillText(String(i+1), padL+slot*i+slot/2, cssH-8); }
  });
}
$("barChart").addEventListener("mousemove", e=>{
  const r = e.target.getBoundingClientRect();
  const x = e.clientX-r.left;
  const bar = barGeom.find(b=>x>=b.x && x<b.x+b.w);
  const tip = $("barTooltip");
  if(!bar){ tip.hidden=true; return; }
  tip.textContent = `${view.toLocaleDateString("en-US",{month:"long"})} ${bar.day}: ${fmt(bar.value)}`;
  tip.style.left = (bar.x + bar.w/2) + "px";
  tip.style.top = "70px"; tip.hidden=false;
});
$("barChart").addEventListener("mouseleave",()=>$("barTooltip").hidden=true);

function renderList(){
  const q = $("searchInput").value.trim().toLowerCase();
  const cat = $("filterCategory").value, type = $("filterType").value, sort = $("sortSelect").value;
  let list = monthTxs().filter(t =>
    (!cat || t.category===cat) && (!type || t.type===type) &&
    (!q || (t.note||"").toLowerCase().includes(q) || t.category.toLowerCase().includes(q)));
  const by = {"date-desc":(a,b)=>b.date.localeCompare(a.date)||b.amount-a.amount,
              "date-asc":(a,b)=>a.date.localeCompare(b.date)||b.amount-a.amount,
              "amount-desc":(a,b)=>b.amount-a.amount,
              "amount-asc":(a,b)=>a.amount-b.amount};
  list.sort(by[sort]||by["date-desc"]);
  const monthLabel = view.toLocaleDateString("en-US",{month:"long",year:"numeric"});
  $("listSub").textContent = `Showing ${list.length} of ${monthTxs().length} transactions · ${monthLabel}`;
  $("txEmpty").hidden = list.length>0;
  $("txList").innerHTML = list.map(t=>{
    const color = catColor(t.category);
    const initials = t.category.split(/[\s&]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase();
    const date = new Date(t.date+"T00:00:00").toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"});
    return `<li class="tx-item">
      <span class="tx-badge" style="background:${color}" aria-hidden="true">${esc(initials)}</span>
      <span class="tx-main">
        <span class="tx-note">${esc(t.note||t.category)}</span>
        <span class="tx-meta"><span>${esc(t.category)}</span><span>·</span><span>${date}</span><span>·</span><span>${t.type}</span></span>
      </span>
      <span class="tx-amount ${t.type}">${t.type==="income"?"+":"−"}${fmt(t.amount)}</span>
      <span class="tx-actions">
        <button type="button" data-edit="${esc(t.id)}" aria-label="Edit ${esc(t.note||t.category)}" title="Edit">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.8 2.8 0 114 4L8 20l-5 1 1-5z"/></svg></button>
        <button type="button" class="del" data-del="${esc(t.id)}" aria-label="Delete ${esc(t.note||t.category)}" title="Delete">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M9 7V4h6v3m-8 0l1 13h8l1-13"/></svg></button>
      </span></li>`;
  }).join("");
  $("txList").querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>{
    const tx = state.transactions.find(t=>t.id===b.dataset.edit); if(!tx) return;
    setType(tx.type);
    $("txId").value=tx.id; $("txAmount").value=tx.amount; $("txCategory").value=tx.category;
    $("txDate").value=tx.date; $("txNote").value=tx.note||"";
    $("formTitle").textContent="Edit transaction";
    $("formSub").textContent="Change anything below, then save. The charts and budgets update instantly.";
    $("submitBtn").textContent="Save changes"; $("cancelEditBtn").hidden=false;
    document.querySelector(".col-side .panel").scrollIntoView({behavior:"smooth",block:"start"});
    $("txAmount").focus();
  }));
  $("txList").querySelectorAll("[data-del]").forEach(b=>b.addEventListener("click",()=>{
    const tx = state.transactions.find(t=>t.id===b.dataset.del); if(!tx) return;
    if(!confirm(`Delete "${tx.note||tx.category}" (${fmt(tx.amount)})?`)) return;
    state.transactions = state.transactions.filter(t=>t.id!==tx.id);
    if($("txId").value===tx.id) resetForm();
    save(); render(); toast("Transaction deleted.");
  }));
}

/* ---------- Init ---------- */
$("filterCategory").innerHTML = `<option value="">All categories</option>` +
  ALL_CATS.map(c=>`<option value="${esc(c[0])}">${esc(c[0])}</option>`).join("");
$("currencySelect").value = CURRENCIES[state.currency] ? state.currency : "USD";
state.currency = $("currencySelect").value;
resetForm(); render();
let resizeTimer;
window.addEventListener("resize",()=>{ clearTimeout(resizeTimer); resizeTimer=setTimeout(()=>{renderDonut();renderBars();},150); });

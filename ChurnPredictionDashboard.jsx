import { useState, useEffect, useRef } from "react";

const SAMPLE_DATA = [
  { id:"C001", name:"Priya Sharma",   tenure:2,  charge:85,  tickets:5, usage:12, contract:0, paperless:1, churned:1 },
  { id:"C002", name:"Rahul Verma",    tenure:24, charge:45,  tickets:1, usage:78, contract:1, paperless:0, churned:0 },
  { id:"C003", name:"Anjali Singh",   tenure:1,  charge:110, tickets:8, usage:5,  contract:0, paperless:1, churned:1 },
  { id:"C004", name:"Vikram Nair",    tenure:48, charge:60,  tickets:0, usage:95, contract:2, paperless:1, churned:0 },
  { id:"C005", name:"Sneha Patel",    tenure:3,  charge:95,  tickets:6, usage:20, contract:0, paperless:1, churned:1 },
  { id:"C006", name:"Arjun Mehta",    tenure:36, charge:55,  tickets:2, usage:88, contract:2, paperless:0, churned:0 },
  { id:"C007", name:"Divya Rao",      tenure:6,  charge:100, tickets:4, usage:35, contract:0, paperless:1, churned:1 },
  { id:"C008", name:"Karthik Iyer",   tenure:18, charge:70,  tickets:3, usage:60, contract:1, paperless:1, churned:0 },
  { id:"C009", name:"Meera Krishnan", tenure:5,  charge:90,  tickets:7, usage:18, contract:0, paperless:1, churned:1 },
  { id:"C010", name:"Suresh Babu",    tenure:30, charge:50,  tickets:1, usage:82, contract:2, paperless:0, churned:0 },
  { id:"C011", name:"Lakshmi Devi",   tenure:4,  charge:105, tickets:6, usage:22, contract:0, paperless:1, churned:1 },
  { id:"C012", name:"Nikhil Gupta",   tenure:42, charge:65,  tickets:0, usage:90, contract:2, paperless:0, churned:0 },
  { id:"C013", name:"Pooja Reddy",    tenure:8,  charge:88,  tickets:4, usage:40, contract:0, paperless:1, churned:1 },
  { id:"C014", name:"Aditya Kumar",   tenure:22, charge:72,  tickets:2, usage:65, contract:1, paperless:1, churned:0 },
  { id:"C015", name:"Kavitha Nair",   tenure:2,  charge:115, tickets:9, usage:8,  contract:0, paperless:1, churned:1 },
  { id:"C016", name:"Ravi Shankar",   tenure:60, charge:48,  tickets:0, usage:92, contract:2, paperless:0, churned:0 },
  { id:"C017", name:"Deepa Menon",    tenure:7,  charge:92,  tickets:5, usage:28, contract:0, paperless:1, churned:1 },
  { id:"C018", name:"Sanjay Pillai",  tenure:15, charge:68,  tickets:2, usage:58, contract:1, paperless:0, churned:0 },
  { id:"C019", name:"Asha Thomas",    tenure:3,  charge:98,  tickets:7, usage:15, contract:0, paperless:1, churned:1 },
  { id:"C020", name:"Mohan Das",      tenure:50, charge:52,  tickets:1, usage:88, contract:2, paperless:1, churned:0 },
];

const FEATURES = ["tenure","charge","tickets","usage","contract","paperless"];
const FEATURE_LABELS = { tenure:"Tenure", charge:"Monthly Charge", tickets:"Support Tickets", usage:"Usage Score", contract:"Contract Type", paperless:"Paperless Billing" };

const CONTRACT_MAP = { "month-to-month":0, "monthly":0, "one-year":1, "1-year":1, "two-year":2, "2-year":2 };

function parseCSV(text) {
  const lines = text.trim().split("\n").filter(l => l.trim());
  if (lines.length < 2) throw new Error("CSV must have a header row and at least one data row.");
  const headers = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/\s+/g,"_").replace(/[^a-z0-9_]/g,""));
  const required = ["tenure","churned"];
  const missing = required.filter(r => !headers.some(h => h.includes(r)));
  if (missing.length) throw new Error(`Missing required columns: ${missing.join(", ")}`);

  const find = (keys) => headers.findIndex(h => keys.some(k => h.includes(k)));
  const idIdx       = find(["id","customer_id","cust"]);
  const nameIdx     = find(["name","customer_name"]);
  const tenureIdx   = find(["tenure","months"]);
  const chargeIdx   = find(["charge","monthly","fee","price","amount"]);
  const ticketsIdx  = find(["ticket","support","complaint","issue"]);
  const usageIdx    = find(["usage","score","activity","engagement"]);
  const contractIdx = find(["contract","plan","type"]);
  const paperlessIdx= find(["paperless","billing","email"]);
  const churnedIdx  = find(["churn","churned","label","target"]);

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = lines[i].split(",").map(v => v.trim().replace(/^"|"$/g,""));
    if (vals.length < 2) continue;
    const get = idx => idx >= 0 ? vals[idx] : null;
    const toNum = v => v ? parseFloat(v.replace(/[^0-9.-]/g,"")) || 0 : 0;
    const toBool = v => v ? ["1","true","yes","y","t"].includes(v.toLowerCase()) ? 1 : 0 : 0;
    const contractRaw = get(contractIdx) || "";
    const contractVal = CONTRACT_MAP[contractRaw.toLowerCase()] ?? (toNum(contractRaw) || 0);
    rows.push({
      id:        get(idIdx) || `R${String(i).padStart(3,"0")}`,
      name:      get(nameIdx) || `Customer ${i}`,
      tenure:    toNum(get(tenureIdx)),
      charge:    chargeIdx >= 0 ? toNum(get(chargeIdx)) : 70,
      tickets:   ticketsIdx >= 0 ? toNum(get(ticketsIdx)) : 2,
      usage:     usageIdx >= 0 ? toNum(get(usageIdx)) : 50,
      contract:  contractVal,
      paperless: paperlessIdx >= 0 ? toBool(get(paperlessIdx)) : 0,
      churned:   toBool(get(churnedIdx)),
    });
  }
  if (!rows.length) throw new Error("No valid data rows found.");
  return rows;
}

function normalize(data) {
  const mins = {}, maxs = {};
  FEATURES.forEach(f => { mins[f] = Math.min(...data.map(d=>d[f])); maxs[f] = Math.max(...data.map(d=>d[f])); });
  return data.map(d => { const n={...d}; FEATURES.forEach(f => { n[f] = maxs[f]===mins[f] ? 0 : (d[f]-mins[f])/(maxs[f]-mins[f]); }); return n; });
}
function sigmoid(x) { return 1/(1+Math.exp(-x)); }
function trainLogistic(train, epochs=200, lr=0.1) {
  let w=FEATURES.map(()=>0), b=0;
  for (let e=0;e<epochs;e++) {
    let dw=FEATURES.map(()=>0), db=0;
    train.forEach(d => { const z=FEATURES.reduce((s,f,i)=>s+w[i]*d[f],b); const err=sigmoid(z)-d.churned; FEATURES.forEach((f,i)=>{dw[i]+=err*d[f];}); db+=err; });
    w=w.map((wi,i)=>wi-lr*dw[i]/train.length); b-=lr*db/train.length;
  }
  return { w, b, predict: d=>sigmoid(FEATURES.reduce((s,f,i)=>s+w[i]*d[f],b)) };
}
function gini(labels) { const n=labels.length; if(!n)return 0; const p=labels.filter(l=>l===1).length/n; return 1-p*p-(1-p)*(1-p); }
function buildTree(data,depth=0,maxDepth=4) {
  const labels=data.map(d=>d.churned); const prob=labels.filter(l=>l===1).length/labels.length;
  if(depth>=maxDepth||data.length<3||gini(labels)<0.05) return {leaf:true,prob};
  let bestGain=-1,bestF=null,bestThresh=null,bestLeft=null,bestRight=null;
  FEATURES.forEach(f => { const vals=[...new Set(data.map(d=>d[f]))].sort((a,b)=>a-b); vals.forEach(thresh => { const left=data.filter(d=>d[f]<=thresh),right=data.filter(d=>d[f]>thresh); if(!left.length||!right.length)return; const gain=gini(labels)-(left.length/data.length)*gini(left.map(d=>d.churned))-(right.length/data.length)*gini(right.map(d=>d.churned)); if(gain>bestGain){bestGain=gain;bestF=f;bestThresh=thresh;bestLeft=left;bestRight=right;} }); });
  if(!bestF) return {leaf:true,prob};
  return {leaf:false,feature:bestF,thresh:bestThresh,left:buildTree(bestLeft,depth+1,maxDepth),right:buildTree(bestRight,depth+1,maxDepth)};
}
function predictTree(node,d) { if(node.leaf)return node.prob; return d[node.feature]<=node.thresh?predictTree(node.left,d):predictTree(node.right,d); }
function trainForest(train,nTrees=10) { const trees=[]; for(let i=0;i<nTrees;i++){const s=Array.from({length:train.length},()=>train[Math.floor(Math.random()*train.length)]);trees.push(buildTree(s,0,3));} return {predict:d=>trees.reduce((s,t)=>s+predictTree(t,d),0)/trees.length}; }
function computeMetrics(model,data) {
  const results=data.map(d=>({prob:model.predict(d),actual:d.churned}));
  let tp=0,fp=0,tn=0,fn=0;
  results.forEach(r=>{const pred=r.prob>=0.5?1:0; if(pred===1&&r.actual===1)tp++; else if(pred===1)fp++; else if(pred===0&&r.actual===0)tn++; else fn++;});
  const precision=tp+fp>0?tp/(tp+fp):0,recall=tp+fn>0?tp/(tp+fn):0,f1=precision+recall>0?2*precision*recall/(precision+recall):0,acc=(tp+tn)/data.length;
  const thresholds=[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1];
  const roc=thresholds.map(t=>{let _tp=0,_fp=0,_tn=0,_fn=0;results.forEach(r=>{const p=r.prob>=t?1:0;if(p===1&&r.actual===1)_tp++;else if(p===1)_fp++;else if(p===0&&r.actual===0)_tn++;else _fn++;});return{fpr:_fp/(_fp+_tn||1),tpr:_tp/(_tp+_fn||1)};});
  const auc=roc.slice(0,-1).reduce((s,p,i)=>s+Math.abs(roc[i+1].fpr-p.fpr)*(roc[i+1].tpr+p.tpr)/2,0);
  return {tp,fp,tn,fn,precision,recall,f1,acc,roc,auc};
}
function featureImportance(train) { return FEATURES.map(f=>{const corr=train.reduce((s,d)=>s+(d[f]-0.5)*(d.churned-0.5),0)/train.length;return{f,imp:Math.abs(corr)};}).sort((a,b)=>b.imp-a.imp); }
function shapValues(model,d,baseline) { return FEATURES.map(f=>{const withF={...baseline,[f]:d[f]},withoutF={...d,[f]:baseline[f]};return{f,shap:model.predict(withF)-model.predict(withoutF)};}).sort((a,b)=>Math.abs(b.shap)-Math.abs(a.shap)); }

const TABS = ["Overview","Model Comparison","ROC & Metrics","Feature Importance","Customer Analysis"];
const clr = {high:"#A32D2D",highBg:"#FCEBEB",med:"#633806",medBg:"#FAEEDA",low:"#27500A",lowBg:"#EAF3DE"};
function riskOf(s){return s>=0.65?"high":s>=0.4?"med":"low";}
function riskLabel(s){return s>=0.65?"High risk":s>=0.4?"Medium risk":"Low risk";}

function Bar({value,max,color,height=8}){return(<div style={{height,borderRadius:4,background:"var(--color-border-tertiary)",overflow:"hidden"}}><div style={{height:"100%",width:`${(value/max)*100}%`,background:color,borderRadius:4,transition:"width 0.4s"}}/></div>);}
function MetricCard({label,value,sub,color}){return(<div style={{background:"var(--color-background-secondary)",borderRadius:8,padding:"10px 14px"}}><div style={{fontSize:11,color:"var(--color-text-tertiary)",marginBottom:3}}>{label}</div><div style={{fontSize:22,fontWeight:500,color:color||"var(--color-text-primary)"}}>{value}</div>{sub&&<div style={{fontSize:11,color:"var(--color-text-secondary)",marginTop:2}}>{sub}</div>}</div>);}
function RocChart({roc}){const W=220,H=180,pad=28;const toX=fpr=>pad+fpr*(W-pad*2);const toY=tpr=>H-pad-tpr*(H-pad*2);const pts=roc.map(p=>`${toX(p.fpr)},${toY(p.tpr)}`).join(" ");return(<svg width={W} height={H} style={{overflow:"visible"}}><line x1={pad} y1={pad} x2={pad} y2={H-pad} stroke="var(--color-border-secondary)" strokeWidth={0.5}/><line x1={pad} y1={H-pad} x2={W-pad} y2={H-pad} stroke="var(--color-border-secondary)" strokeWidth={0.5}/><line x1={pad} y1={H-pad} x2={W-pad} y2={pad} stroke="var(--color-border-tertiary)" strokeWidth={0.5} strokeDasharray="3 3"/><polyline points={pts} fill="none" stroke="#534AB7" strokeWidth={2}/>{roc.map((p,i)=><circle key={i} cx={toX(p.fpr)} cy={toY(p.tpr)} r={2.5} fill="#534AB7"/>)}<text x={pad} y={H-10} fontSize={10} fill="var(--color-text-tertiary)">FPR</text><text x={2} y={pad+4} fontSize={10} fill="var(--color-text-tertiary)">TPR</text></svg>);}
function ConfusionMatrix({tp,fp,tn,fn}){const total=tp+fp+tn+fn;const cells=[{label:"TP",val:tp,bg:"#EAF3DE",color:"#27500A",desc:"Correctly predicted churn"},{label:"FP",val:fp,bg:"#FAEEDA",color:"#633806",desc:"Wrongly predicted churn"},{label:"FN",val:fn,bg:"#FAEEDA",color:"#633806",desc:"Missed churners"},{label:"TN",val:tn,bg:"#EAF3DE",color:"#27500A",desc:"Correctly predicted stay"}];return(<div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>{cells.map(c=>(<div key={c.label} style={{background:c.bg,borderRadius:8,padding:"10px 12px",textAlign:"center"}}><div style={{fontSize:22,fontWeight:500,color:c.color}}>{c.val}</div><div style={{fontSize:11,fontWeight:500,color:c.color}}>{c.label}</div><div style={{fontSize:10,color:c.color,opacity:.8,marginTop:2}}>{c.desc}</div></div>))}</div><div style={{fontSize:11,color:"var(--color-text-tertiary)",marginTop:6,textAlign:"center"}}>{total} total predictions</div></div>);}

const SAMPLE_CSV = `id,name,tenure,monthly_charge,support_tickets,usage_score,contract,paperless_billing,churned
C001,Priya Sharma,2,85,5,12,month-to-month,1,1
C002,Rahul Verma,24,45,1,78,one-year,0,0
C003,Anjali Singh,1,110,8,5,month-to-month,1,1
C004,Vikram Nair,48,60,0,95,two-year,1,0
C005,Sneha Patel,3,95,6,20,month-to-month,1,1
C006,Arjun Mehta,36,55,2,88,two-year,0,0
C007,Divya Rao,6,100,4,35,month-to-month,1,1
C008,Karthik Iyer,18,70,3,60,one-year,1,0`;

function UploadScreen({ onData, onSample }) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef();

  function handleFile(file) {
    setError("");
    const reader = new FileReader();
    reader.onload = e => {
      try { onData(parseCSV(e.target.result), file.name); }
      catch (err) { setError(err.message); }
    };
    reader.readAsText(file);
  }

  return (
    <div style={{ padding: "1.5rem 0" }}>
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if(f) handleFile(f); }}
        onClick={() => fileRef.current.click()}
        style={{
          border: `2px dashed ${dragging ? "#7F77DD" : "var(--color-border-secondary)"}`,
          borderRadius: 12, padding: "40px 24px", textAlign: "center", cursor: "pointer",
          background: dragging ? "#EEEDFE" : "var(--color-background-secondary)",
          transition: "all 0.2s", marginBottom: 16
        }}
      >
        <input ref={fileRef} type="file" accept=".csv" style={{ display:"none" }} onChange={e => { if(e.target.files[0]) handleFile(e.target.files[0]); }} />
        <div style={{ fontSize: 32, marginBottom: 10 }}>
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none" style={{ display:"block", margin:"0 auto 10px" }}>
            <rect width="40" height="40" rx="10" fill="#EEEDFE"/>
            <path d="M20 26V14M20 14L15 19M20 14L25 19" stroke="#534AB7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M13 28h14" stroke="#534AB7" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </div>
        <div style={{ fontSize: 14, fontWeight: 500, color: "var(--color-text-primary)", marginBottom: 4 }}>Drop your CSV file here</div>
        <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>or click to browse · .csv files only</div>
      </div>

      {error && (
        <div style={{ padding: "10px 14px", borderRadius: 8, background: "#FCEBEB", color: "#A32D2D", fontSize: 12, marginBottom: 16 }}>
          {error}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 16 }}>
        <div style={{ flex: 1, height: "0.5px", background: "var(--color-border-tertiary)" }} />
        <span style={{ fontSize: 12, color: "var(--color-text-tertiary)" }}>or</span>
        <div style={{ flex: 1, height: "0.5px", background: "var(--color-border-tertiary)" }} />
      </div>

      <button onClick={onSample} style={{
        width: "100%", padding: "10px", borderRadius: 8, fontSize: 13, cursor: "pointer",
        background: "var(--color-background-secondary)", border: "0.5px solid var(--color-border-secondary)",
        color: "var(--color-text-primary)", fontWeight: 500
      }}>Use built-in sample dataset (20 customers)</button>

      <div style={{ marginTop: 24, border: "0.5px solid var(--color-border-tertiary)", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "10px 14px", background: "var(--color-background-secondary)", borderBottom: "0.5px solid var(--color-border-tertiary)", fontSize: 12, fontWeight: 500 }}>
          Expected CSV format
        </div>
        <div style={{ padding: 14 }}>
          <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginBottom: 10, lineHeight: 1.7 }}>
            Required columns: <code style={{ background:"var(--color-background-secondary)", padding:"1px 5px", borderRadius:4, fontSize:11 }}>tenure</code>, <code style={{ background:"var(--color-background-secondary)", padding:"1px 5px", borderRadius:4, fontSize:11 }}>churned</code> (0 or 1)<br/>
            Optional but recommended: <code style={{ background:"var(--color-background-secondary)", padding:"1px 5px", borderRadius:4, fontSize:11 }}>monthly_charge</code>, <code style={{ background:"var(--color-background-secondary)", padding:"1px 5px", borderRadius:4, fontSize:11 }}>support_tickets</code>, <code style={{ background:"var(--color-background-secondary)", padding:"1px 5px", borderRadius:4, fontSize:11 }}>usage_score</code>, <code style={{ background:"var(--color-background-secondary)", padding:"1px 5px", borderRadius:4, fontSize:11 }}>contract</code>, <code style={{ background:"var(--color-background-secondary)", padding:"1px 5px", borderRadius:4, fontSize:11 }}>paperless_billing</code>
          </div>
          <div style={{ overflowX: "auto" }}>
            <pre style={{ fontSize: 10, color: "var(--color-text-secondary)", margin: 0, lineHeight: 1.6, fontFamily: "var(--font-mono)", background: "var(--color-background-secondary)", padding: 10, borderRadius: 6 }}>
{SAMPLE_CSV}
            </pre>
          </div>
          <button
            onClick={() => {
              const blob = new Blob([SAMPLE_CSV], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a"); a.href = url; a.download = "sample_churn_data.csv"; a.click();
              URL.revokeObjectURL(url);
            }}
            style={{ marginTop: 10, fontSize: 12, padding: "5px 12px", borderRadius: 6, cursor: "pointer", background: "transparent", border: "0.5px solid var(--color-border-secondary)", color: "var(--color-text-secondary)" }}
          >
            Download sample CSV
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [dataset, setDataset] = useState(null);
  const [fileName, setFileName] = useState("");
  const [tab, setTab] = useState(0);
  const [modelType, setModelType] = useState("logistic");
  const [selected, setSelected] = useState(null);
  const [aiText, setAiText] = useState({});
  const [aiLoading, setAiLoading] = useState(false);
  const [models, setModels] = useState(null);
  const [splitRatio, setSplitRatio] = useState(75);

  function loadData(data, name = "sample dataset") {
    setDataset(data); setFileName(name); setSelected(null); setAiText({}); setModels(null); setTab(0);
  }

  useEffect(() => {
    if (!dataset) return;
    const norm = normalize(dataset);
    const splitAt = Math.floor(norm.length * splitRatio / 100);
    const train = norm.slice(0, splitAt);
    const evalSet = norm.slice(splitAt).length >= 2 ? norm.slice(splitAt) : norm;
    const lr = trainLogistic(train);
    const dt = { predict: d => predictTree(buildTree(train, 0, 4), d) };
    const rf = trainForest(train);
    const baseline = {};
    FEATURES.forEach(f => { baseline[f] = train.reduce((s, d) => s + d[f], 0) / train.length; });
    setModels({
      logistic: { model: lr, metrics: computeMetrics(lr, evalSet), name: "Logistic Regression" },
      tree:     { model: dt, metrics: computeMetrics(dt, evalSet), name: "Decision Tree" },
      forest:   { model: rf, metrics: computeMetrics(rf, evalSet), name: "Random Forest" },
      norm, train, baseline,
      importance: featureImportance(train),
    });
  }, [dataset, splitRatio]);

  if (!dataset) return (
    <div style={{ fontFamily: "var(--font-sans)", color: "var(--color-text-primary)" }}>
      <UploadScreen onData={loadData} onSample={() => loadData(SAMPLE_DATA, "sample dataset (20 customers)")} />
    </div>
  );

  if (!models) return <div style={{ padding: 32, color: "var(--color-text-secondary)", fontSize: 13 }}>Training models on {dataset.length} rows...</div>;

  const activeModel = models[modelType].model;
  const metrics = models[modelType].metrics;
  const scored = models.norm.map((d, i) => ({ ...dataset[i], prob: activeModel.predict(d), norm: d }));

  async function getAI(c) {
    if (aiText[c.id] || aiLoading) return;
    setAiLoading(true);
    const shap = shapValues(activeModel, c.norm, models.baseline);
    const topFactors = shap.slice(0,3).map(s=>`${FEATURE_LABELS[s.f]}: ${s.shap>0?"increases":"decreases"} churn risk`).join(", ");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1000,
          messages:[{role:"user",content:`You are a senior data scientist. Customer: ${c.name}, Churn probability: ${(c.prob*100).toFixed(0)}% (${riskLabel(c.prob)}). Model: ${models[modelType].name}. Top SHAP factors: ${topFactors}. Tenure: ${c.tenure}mo, Charge: $${c.charge}, Tickets: ${c.tickets}, Usage: ${c.usage}%, Contract: ${["month-to-month","one-year","two-year"][c.contract]||c.contract}. Write 3 short paragraphs: 1) Model reasoning from SHAP values, 2) Business risk if they churn, 3) Specific retention action. Be concise, data-driven, no bullet points.`}]
        })
      });
      const data = await res.json();
      setAiText(prev=>({...prev,[c.id]:data.content?.map(b=>b.text||"").join("")||"No response."}));
    } catch { setAiText(prev=>({...prev,[c.id]:"AI unavailable."})); }
    setAiLoading(false);
  }

  return (
    <div style={{ fontFamily:"var(--font-sans)", color:"var(--color-text-primary)", padding:"1rem 0" }}>
      <h2 style={{ display:"none" }}>Churn prediction ML app</h2>

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
          {TABS.map((t,i)=>(
            <button key={i} onClick={()=>setTab(i)} style={{
              fontSize:12, padding:"5px 12px", borderRadius:20, cursor:"pointer",
              background:tab===i?"#EEEDFE":"transparent", color:tab===i?"#3C3489":"var(--color-text-secondary)",
              border:tab===i?"0.5px solid #AFA9EC":"0.5px solid var(--color-border-tertiary)", fontWeight:tab===i?500:400
            }}>{t}</button>
          ))}
        </div>
        <button onClick={()=>{setDataset(null);setModels(null);}} style={{
          fontSize:11, padding:"4px 10px", borderRadius:20, cursor:"pointer",
          background:"transparent", border:"0.5px solid var(--color-border-tertiary)", color:"var(--color-text-secondary)"
        }}>
          {fileName ? `${fileName.length > 20 ? fileName.slice(0,18)+"…" : fileName}` : "sample"} · change
        </button>
      </div>

      {tab===0&&(
        <div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginBottom:16}}>
            <MetricCard label="Total customers" value={dataset.length}/>
            <MetricCard label="High risk" value={scored.filter(s=>s.prob>=0.65).length} color={clr.high}/>
            <MetricCard label="Model accuracy" value={`${(metrics.acc*100).toFixed(0)}%`} color="#3C3489" sub={models[modelType].name}/>
            <MetricCard label="AUC-ROC" value={metrics.auc.toFixed(2)} color="#0F6E56" sub="Higher = better"/>
          </div>
          <div style={{marginBottom:12,display:"flex",gap:8,alignItems:"center"}}>
            <span style={{fontSize:12,color:"var(--color-text-secondary)"}}>Active model</span>
            {["logistic","tree","forest"].map(m=>(
              <button key={m} onClick={()=>setModelType(m)} style={{fontSize:12,padding:"4px 10px",borderRadius:20,cursor:"pointer",background:modelType===m?"#EEEDFE":"transparent",color:modelType===m?"#3C3489":"var(--color-text-secondary)",border:modelType===m?"0.5px solid #AFA9EC":"0.5px solid var(--color-border-tertiary)"}}>{models[m].name}</button>
            ))}
          </div>
          <div style={{border:"0.5px solid var(--color-border-tertiary)",borderRadius:12,overflow:"hidden"}}>
            <div style={{display:"grid",gridTemplateColumns:"2fr 1.5fr 1fr 1fr",gap:12,padding:"8px 16px",fontSize:11,fontWeight:500,color:"var(--color-text-tertiary)",borderBottom:"0.5px solid var(--color-border-tertiary)"}}>
              <span>Customer</span><span>Churn probability</span><span>Actual</span><span>Risk</span>
            </div>
            {scored.sort((a,b)=>b.prob-a.prob).map(c=>{
              const r=riskOf(c.prob);
              return(
                <div key={c.id} onClick={()=>{setSelected(c);setTab(4);}} style={{display:"grid",gridTemplateColumns:"2fr 1.5fr 1fr 1fr",gap:12,padding:"9px 16px",alignItems:"center",borderBottom:"0.5px solid var(--color-border-tertiary)",cursor:"pointer",transition:"background 0.15s"}}
                  onMouseEnter={e=>e.currentTarget.style.background="var(--color-background-secondary)"}
                  onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <div><div style={{fontSize:13,fontWeight:500}}>{c.name}</div><div style={{fontSize:11,color:"var(--color-text-tertiary)"}}>{c.id}</div></div>
                  <div><div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{fontSize:11,color:clr[r]}}>{(c.prob*100).toFixed(0)}%</span></div><Bar value={c.prob} max={1} color={r==="high"?"#E24B4A":r==="med"?"#EF9F27":"#639922"}/></div>
                  <span style={{fontSize:11,padding:"2px 8px",borderRadius:20,background:c.churned?"#FCEBEB":"#EAF3DE",color:c.churned?"#A32D2D":"#27500A",textAlign:"center"}}>{c.churned?"Churned":"Active"}</span>
                  <span style={{fontSize:11,padding:"2px 8px",borderRadius:20,background:clr[r+"Bg"],color:clr[r],textAlign:"center"}}>{riskLabel(c.prob)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab===1&&(
        <div>
          <div style={{marginBottom:12,display:"flex",gap:8,alignItems:"center"}}>
            <span style={{fontSize:12,color:"var(--color-text-secondary)"}}>Train/test split</span>
            <input type="range" min={60} max={90} step={5} value={splitRatio} onChange={e=>setSplitRatio(+e.target.value)} style={{width:120}}/>
            <span style={{fontSize:12,fontWeight:500}}>{splitRatio}% / {100-splitRatio}%</span>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>
            {["logistic","tree","forest"].map(m=>{
              const mt=models[m].metrics; const isActive=m===modelType;
              return(
                <div key={m} onClick={()=>setModelType(m)} style={{border:isActive?"2px solid #7F77DD":"0.5px solid var(--color-border-tertiary)",borderRadius:12,padding:16,cursor:"pointer",transition:"border 0.2s"}}>
                  <div style={{fontSize:13,fontWeight:500,marginBottom:12,color:isActive?"#3C3489":"var(--color-text-primary)"}}>{models[m].name}</div>
                  {[{label:"Accuracy",val:(mt.acc*100).toFixed(0)+"%",color:"#3C3489"},{label:"Precision",val:(mt.precision*100).toFixed(0)+"%",color:"#0F6E56"},{label:"Recall",val:(mt.recall*100).toFixed(0)+"%",color:"#854F0B"},{label:"F1 Score",val:mt.f1.toFixed(2),color:"#993C1D"},{label:"AUC-ROC",val:mt.auc.toFixed(2),color:"#534AB7"}].map(s=>(
                    <div key={s.label} style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
                      <span style={{fontSize:12,color:"var(--color-text-secondary)"}}>{s.label}</span>
                      <span style={{fontSize:13,fontWeight:500,color:s.color}}>{s.val}</span>
                    </div>
                  ))}
                  {isActive&&<div style={{fontSize:11,marginTop:8,padding:"3px 8px",borderRadius:20,background:"#EEEDFE",color:"#3C3489",textAlign:"center"}}>Active model</div>}
                </div>
              );
            })}
          </div>
          <div style={{marginTop:16,padding:14,borderRadius:10,background:"var(--color-background-secondary)",fontSize:12,color:"var(--color-text-secondary)",lineHeight:1.7}}>
            <strong style={{color:"var(--color-text-primary)"}}>Interview tip:</strong> Accuracy is misleading for imbalanced datasets. Always cite Precision, Recall, F1, and AUC-ROC. Random Forest reduces variance through ensemble averaging. Decision Trees are interpretable but overfit.
          </div>
        </div>
      )}

      {tab===2&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
          <div>
            <div style={{fontSize:13,fontWeight:500,marginBottom:12}}>ROC curve — {models[modelType].name}</div>
            <RocChart roc={metrics.roc}/>
            <div style={{fontSize:12,color:"var(--color-text-secondary)",marginTop:8}}>AUC = {metrics.auc.toFixed(3)} (random = 0.5, perfect = 1.0)</div>
            <div style={{marginTop:12,fontSize:12,color:"var(--color-text-secondary)",lineHeight:1.6}}>The ROC curve plots True Positive Rate vs False Positive Rate at every threshold. A larger AUC means better separation of churners vs non-churners.</div>
          </div>
          <div>
            <div style={{fontSize:13,fontWeight:500,marginBottom:12}}>Confusion matrix</div>
            <ConfusionMatrix {...metrics}/>
            <div style={{marginTop:16}}>
              {[{label:"Precision",val:(metrics.precision*100).toFixed(1)+"%",desc:"Of predicted churners, how many actually churned?"},{label:"Recall",val:(metrics.recall*100).toFixed(1)+"%",desc:"Of actual churners, how many did we catch?"},{label:"F1 Score",val:metrics.f1.toFixed(3),desc:"Harmonic mean of precision and recall"}].map(m=>(
                <div key={m.label} style={{marginBottom:8,padding:"8px 12px",borderRadius:8,background:"var(--color-background-secondary)"}}>
                  <div style={{display:"flex",justifyContent:"space-between"}}><span style={{fontSize:12,fontWeight:500}}>{m.label}</span><span style={{fontSize:13,fontWeight:500,color:"#3C3489"}}>{m.val}</span></div>
                  <div style={{fontSize:11,color:"var(--color-text-tertiary)",marginTop:2}}>{m.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab===3&&(
        <div>
          <div style={{fontSize:13,fontWeight:500,marginBottom:4}}>Feature importance (correlation-based)</div>
          <div style={{fontSize:12,color:"var(--color-text-secondary)",marginBottom:16}}>How strongly each feature correlates with churn in the training set.</div>
          {models.importance.map((fi,i)=>(
            <div key={fi.f} style={{marginBottom:12}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:13,fontWeight:500}}>{FEATURE_LABELS[fi.f]}</span><span style={{fontSize:12,color:"var(--color-text-secondary)"}}>{(fi.imp*100).toFixed(1)}%</span></div>
              <Bar value={fi.imp} max={models.importance[0].imp} color={["#534AB7","#7F77DD","#AFA9EC","#0F6E56","#1D9E75","#5DCAA5"][i]} height={10}/>
            </div>
          ))}
        </div>
      )}

      {tab===4&&(
        <div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:12}}>
            {scored.sort((a,b)=>b.prob-a.prob).map(c=>{
              const r=riskOf(c.prob);
              return(
                <div key={c.id} onClick={()=>setSelected(c)} style={{padding:"10px 14px",borderRadius:10,cursor:"pointer",border:selected?.id===c.id?"2px solid #7F77DD":"0.5px solid var(--color-border-tertiary)",background:selected?.id===c.id?"#EEEDFE":"var(--color-background-secondary)",transition:"border 0.15s"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span style={{fontSize:13,fontWeight:500,color:selected?.id===c.id?"#3C3489":"var(--color-text-primary)"}}>{c.name}</span>
                    <span style={{fontSize:12,fontWeight:500,color:clr[r]}}>{(c.prob*100).toFixed(0)}%</span>
                  </div>
                  <Bar value={c.prob} max={1} color={r==="high"?"#E24B4A":r==="med"?"#EF9F27":"#639922"} height={5}/>
                </div>
              );
            })}
          </div>
          {selected&&(()=>{
            const shap=shapValues(activeModel,selected.norm,models.baseline);
            const r=riskOf(selected.prob);
            return(
              <div style={{border:"0.5px solid var(--color-border-tertiary)",borderRadius:12,padding:16}}>
                <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16}}>
                  <div style={{width:44,height:44,borderRadius:"50%",background:clr[r+"Bg"],display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:500,color:clr[r],flexShrink:0}}>{selected.name.split(" ").map(n=>n[0]).join("")}</div>
                  <div><div style={{fontWeight:500}}>{selected.name}</div><div style={{fontSize:12,color:"var(--color-text-secondary)"}}>{models[modelType].name} · {(selected.prob*100).toFixed(0)}% churn probability</div></div>
                  <div style={{marginLeft:"auto",fontSize:28,fontWeight:500,color:clr[r]}}>{(selected.prob*100).toFixed(0)}%</div>
                </div>
                <div style={{fontSize:12,fontWeight:500,color:"var(--color-text-secondary)",marginBottom:8}}>SHAP values — feature contribution</div>
                {shap.map(s=>(
                  <div key={s.f} style={{marginBottom:8}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{fontSize:12}}>{FEATURE_LABELS[s.f]}</span><span style={{fontSize:12,fontWeight:500,color:s.shap>0?"#A32D2D":"#27500A"}}>{s.shap>0?"+":""}{(s.shap*100).toFixed(1)}%</span></div>
                    <div style={{height:8,borderRadius:4,background:"var(--color-border-tertiary)",position:"relative",overflow:"hidden"}}>
                      <div style={{position:"absolute",height:"100%",background:s.shap>0?"#F09595":"#97C459",borderRadius:4,left:s.shap>0?"50%":`calc(50% - ${Math.abs(s.shap)*50}%)`,width:`${Math.abs(s.shap)*50}%`,transition:"width 0.4s"}}/>
                      <div style={{position:"absolute",left:"50%",top:0,width:1,height:"100%",background:"var(--color-border-secondary)"}}/>
                    </div>
                  </div>
                ))}
                <button onClick={()=>getAI(selected)} disabled={aiLoading||!!aiText[selected.id]} style={{marginTop:12,width:"100%",padding:"9px",borderRadius:8,fontSize:13,cursor:aiLoading||aiText[selected.id]?"not-allowed":"pointer",background:"var(--color-background-secondary)",border:"0.5px solid var(--color-border-secondary)",color:"var(--color-text-primary)",fontWeight:500,opacity:aiLoading?0.6:1}}>
                  {aiLoading?"Generating AI analysis...":aiText[selected.id]?"AI analysis loaded":"Generate AI retention strategy ↗"}
                </button>
                {aiText[selected.id]&&<div style={{marginTop:12,padding:12,borderRadius:8,fontSize:12,lineHeight:1.8,background:"var(--color-background-secondary)",border:"0.5px solid var(--color-border-tertiary)",color:"var(--color-text-primary)",whiteSpace:"pre-wrap"}}>{aiText[selected.id]}</div>}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
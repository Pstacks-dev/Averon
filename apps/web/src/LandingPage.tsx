import { useState } from "react";
import { ArrowRight, ArrowUpRight, Menu, X, Users, CalendarDays, FileText, CreditCard, Package, BriefcaseBusiness, ShieldCheck, Check } from "lucide-react";
import BrandMark from "./BrandMark";
import "./LandingPage.css";

const modules = [
  { id:"overview", name:"Overview", icon:BriefcaseBusiness },
  { id:"customers", name:"Customers", icon:Users },
  { id:"appointments", name:"Appointments", icon:CalendarDays },
  { id:"quotations", name:"Quotations", icon:FileText },
  { id:"payments", name:"Payments", icon:CreditCard },
  { id:"inventory", name:"Inventory", icon:Package },
  { id:"jobs", name:"Jobs", icon:BriefcaseBusiness },
  { id:"approvals", name:"Approvals", icon:ShieldCheck }
];
const samples:Record<string,{title:string;eyebrow:string;description:string;stats:[string,string,string][];rows:[string,string,string][]}> = {
  overview:{title:"Good afternoon, Alex",eyebrow:"YOUR BUSINESS AT A GLANCE",description:"A clear view of the work moving through your business.",stats:[["Open jobs","12",""],["Awaiting payment","₦840k",""],["New enquiries","08",""]],rows:[["Office fit-out","In progress","Today"],["Site inspection","Scheduled","Tomorrow"],["QT-0248","Awaiting response","Quotation"]]},
  customers:{title:"Customer relationships",eyebrow:"PEOPLE & HISTORY",description:"Keep every conversation connected to the work.",stats:[["Customers","248",""],["New this month","18",""],["Returning","64%",""]],rows:[["Adeola Interiors","Active","Customer"],["Northstar Dental","New enquiry","Customer"],["Mira Foods","Returning","Customer"]]},
  appointments:{title:"Upcoming appointments",eyebrow:"YOUR CALENDAR",description:"See the next commitment and who it belongs to.",stats:[["Today","06",""],["This week","21",""],["To confirm","03",""]],rows:[["Site inspection","Confirmed","10:30"],["Initial consultation","To confirm","14:00"],["Installation visit","Confirmed","Tomorrow"]]},
  quotations:{title:"Quotation activity",eyebrow:"SCOPE & AGREEMENT",description:"Keep scope, pricing and customer decisions together.",stats:[["Drafts","04",""],["Awaiting reply","07",""],["Accepted","16",""]],rows:[["QT-0248","Awaiting response","₦485,000"],["QT-0247","Accepted","₦210,000"],["QT-0246","Draft","₦96,500"]]},
  payments:{title:"Payment overview",eyebrow:"MONEY IN MOTION",description:"Know what has arrived and what still needs attention.",stats:[["Received","₦2.4m",""],["Outstanding","₦840k",""],["Part-paid","05",""]],rows:[["INV-0182","Received","₦85,000"],["INV-0181","Part payment","₦120,000"],["INV-0179","Outstanding","₦42,000"]]},
  inventory:{title:"Inventory overview",eyebrow:"STOCK & MATERIALS",description:"Keep material availability visible alongside the work.",stats:[["Items tracked","132",""],["Low stock","06",""],["Movements","28",""]],rows:[["Copper cable · 2.5mm","In stock","42 units"],["LED panel · 24W","Low stock","6 units"],["PVC conduit · 20mm","In stock","118 units"]]},
  jobs:{title:"Work in progress",eyebrow:"DELIVERY & OPERATIONS",description:"Move accepted work through to a clear handover.",stats:[["Active jobs","12",""],["Due this week","04",""],["On hold","02",""]],rows:[["Office fit-out","In progress","04 Jan"],["Generator servicing","Scheduled","05 Jan"],["Shop renovation","Awaiting materials","08 Jan"]]},
  approvals:{title:"Client approvals",eyebrow:"REVIEW & HANDOVER",description:"Keep feedback and sign-off close to the deliverable.",stats:[["Awaiting review","03",""],["Approved","18",""],["Changes asked","02",""]],rows:[["Final layout","Awaiting client","Today"],["Installation photos","Approved","29 Dec"],["Revised estimate","Changes requested","28 Dec"]]}
};
const capabilities = [
  ["01","Customer records","A reliable history of people, requests and previous work."],
  ["02","Appointments","A shared view of visits, meetings and what comes next."],
  ["03","Quotations","Clear scopes, itemised costs and customer decisions."],
  ["04","Payments","Payment records connected to the work they belong to."],
  ["05","Inventory","Stock levels and material movements in context."],
  ["06","Job management","A practical view of active work and next actions."],
  ["07","Client approvals","Deliverables, feedback and sign-off in one thread."]
];
const flow = [
  ["01","A request comes in","A customer and their enquiry start with context.","INCOMING"],
  ["02","The work is agreed","Appointments, quotations and decisions stay connected.","AGREED"],
  ["03","The job moves forward","Payments, materials and progress remain visible.","IN PROGRESS"],
  ["04","The work is handed over","Approvals and customer history are ready for next time.","COMPLETE"]
];
function WorkspacePreview({active,setActive}:{active:string;setActive:(v:string)=>void}){
 const data=samples[active]||samples.overview;
 return <div className="av2-stage" id="product">
  <div className="av2-stagehead"><span>AVERON / WORKSPACE</span><span>PRODUCT VIEW&nbsp; 01</span></div>
  <div className="av2-app">
   <aside className="av2-appside"><div className="av2-appbrand"><BrandMark/>averon</div><div className="av2-appcaption">WORKSPACE</div><nav className="av2-appnav">{modules.map(m=>{const Icon=m.icon;return <button key={m.id} className={active===m.id?"active":""} onClick={()=>setActive(m.id)}><Icon size={12}/>{m.name}</button>})}</nav><div className="av2-appuser"><span className="av2-avatar">AO</span><span>Alex Okafor</span></div></aside>
   <div className="av2-appbody"><div className="av2-apptop"><span>Workspace&nbsp; / &nbsp;{modules.find(m=>m.id===active)?.name}</span><span><Check size={12}/> All changes saved</span></div><div className="av2-appintro"><small>{data.eyebrow}</small><h3>{data.title}</h3><p>{data.description}</p></div><div className="av2-appstats">{data.stats.map(s=><div className="av2-stat" key={s[0]}><small>{s[0]}</small><strong>{s[1]}</strong></div>)}</div><div className="av2-applist"><div className="av2-applisthead"><span>RECORD</span><span>STATUS</span><span>DETAIL</span></div>{data.rows.map((r,i)=><div className="av2-appline" key={r[0]}><b>{r[0]}</b><span className={`av2-status ${i===1?"pending":""}`}>{r[1]}</span><span>{r[2]}</span></div>)}</div></div>
  </div>
  <div className="av2-stagefoot"><span>ILLUSTRATIVE INTERFACE · SAMPLE DATA</span><span>DESIGNED AROUND THE WORK</span></div>
 </div>
}
export default function LandingPage({onGetStarted,onSignIn}:{onGetStarted:()=>void;onSignIn:()=>void}){
 const [active,setActive]=useState("overview");const [menuOpen,setMenuOpen]=useState(false);
 return <main className="av2" id="top">
  <header className="av2-nav"><a className="av2-logo" href="#top"><BrandMark/><strong>averon</strong></a><nav className={menuOpen?"av2-navlinks open":"av2-navlinks"}><a href="#product" onClick={()=>setMenuOpen(false)}>Product</a><a href="#capabilities" onClick={()=>setMenuOpen(false)}>Capabilities</a><a href="#approach" onClick={()=>setMenuOpen(false)}>Approach</a></nav><div className="av2-navright"><button className="av2-login" onClick={onSignIn}>Sign in</button><button className="av2-start" onClick={onGetStarted}>Open workspace <ArrowUpRight size={14}/></button><button className="av2-menu" aria-label="Toggle navigation" onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?<X size={20}/>:<Menu size={20}/>}</button></div></header>
  <section className="av2-hero"><div><div className="av2-eyebrow">A calmer way to run a business</div><h1>Good work,<br/><span>well managed.</span></h1><p className="av2-lead">Averon brings the moving parts of your business into one considered workspace — from the first customer enquiry to the final handover.</p><div className="av2-heroactions"><button className="av2-start" onClick={onGetStarted}>Get started <ArrowUpRight size={15}/></button><a className="av2-textlink" href="#product">Explore the workspace <ArrowRight size={14}/></a></div><div className="av2-meta"><span>BUILT FOR SERVICE BUSINESSES</span><span>ONE CONNECTED WORKSPACE</span></div></div><WorkspacePreview active={active} setActive={setActive}/></section>
  <section className="av2-introband"><div className="av2-introinner"><span className="av2-index">A BETTER OPERATING RHYTHM</span><p>Less time piecing information together. <em>More time doing the work that matters.</em></p></div></section>
  <section className="av2-section" id="capabilities"><div className="av2-sectionhead"><div><div className="av2-eyebrow">The workspace</div><h2>Every detail,<br/>in its right place.</h2></div><p>One connected set of tools for the practical work behind a well-run service business. Move between the details without losing the bigger picture.</p></div><div className="av2-capgrid">{capabilities.map(c=><article className="av2-cap" key={c[0]}><small>{c[0]}</small><h3>{c[1]}</h3><p>{c[2]}</p></article>)}</div></section>
  <section className="av2-flow" id="approach"><div className="av2-flowinner"><div className="av2-flowcopy"><div className="av2-eyebrow">One continuous record</div><h2>From first hello<br/>to work complete.</h2><p>Business activity rarely happens in neat, separate boxes. Averon is designed to keep the customer, the agreement and the delivery connected as work moves forward.</p></div><div className="av2-flowlist">{flow.map(s=><article className="av2-flowrow" key={s[0]}><span>{s[0]}</span><div><h3>{s[1]}</h3><p>{s[2]}</p></div><small>{s[3]}</small></article>)}</div></div></section>
  <section className="av2-final"><div className="av2-eyebrow">A clearer way forward</div><h2>Make space for<br/><em>better work.</em></h2><p>Bring the day-to-day into one place with Averon.</p><button className="av2-start" onClick={onGetStarted}>Enter your workspace <ArrowUpRight size={15}/></button></section>
  <footer className="av2-footer"><a className="av2-logo" href="#top"><BrandMark/><strong>averon</strong></a><span>Business, with fewer loose ends.</span><small>© {new Date().getFullYear()} AVERON</small><button onClick={onSignIn}>Sign in ↗</button></footer>
 </main>
}
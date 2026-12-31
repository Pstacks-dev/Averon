import { useState } from "react";
import { ArrowRight, ArrowUpRight, Menu, X, CalendarDays, FileText, CreditCard, Package, BriefcaseBusiness, ShieldCheck, Users, Search, Bell, Plus, ChevronDown } from "lucide-react";
import BrandMark from "./BrandMark";

const areas = [
  {id:"customers",name:"Customers",icon:Users,kicker:"THE RELATIONSHIP",title:"Know the customer before the next conversation.",copy:"Keep contact details, requests and previous work together, so every interaction starts with context.",sample:"Customer records",rows:[["Adeola Interiors","Repeat customer","Last job · ₦240,000"],["Northstar Dental","New enquiry","Callback requested"],["Mira Foods","Active customer","3 quotations"]]},
  {id:"appointments",name:"Appointments",icon:CalendarDays,kicker:"THE CALENDAR",title:"Make the next commitment visible.",copy:"Bring requests and scheduled visits into a clearer view. See what is coming up and what needs attention.",sample:"Upcoming appointments",rows:[["Site inspection","Today · 10:30","Adeola Interiors"],["Initial consultation","Today · 14:00","Northstar Dental"],["Installation visit","Tomorrow · 09:00","Mira Foods"]]},
  {id:"quotations",name:"Quotations",icon:FileText,kicker:"THE AGREEMENT",title:"Put the scope and price in writing.",copy:"Prepare a clear breakdown of the work, keep the decision attached to the customer and see what is waiting.",sample:"Recent quotations",rows:[["QT-0248","Awaiting response","₦485,000"],["QT-0247","Accepted","₦210,000"],["QT-0246","Draft","₦96,500"]]},
  {id:"payments",name:"Payments",icon:CreditCard,kicker:"THE RECORD",title:"See what has been paid and what remains.",copy:"Keep payment records connected to the work they relate to, rather than scattered across separate notes.",sample:"Payment activity",rows:[["INV-0182","Payment received","₦85,000"],["INV-0181","Part payment","₦120,000"],["INV-0179","Outstanding","₦42,000"]]},
  {id:"inventory",name:"Inventory",icon:Package,kicker:"THE MATERIALS",title:"Keep an eye on what the job needs.",copy:"Track items and stock movements alongside the work, so material availability is part of the same picture.",sample:"Stock overview",rows:[["Copper cable · 2.5mm","In stock","42 units"],["LED panel · 24W","Low stock","6 units"],["PVC conduit · 20mm","In stock","118 units"]]},
  {id:"jobs",name:"Jobs",icon:BriefcaseBusiness,kicker:"THE DELIVERY",title:"Move accepted work towards completion.",copy:"Give each job a place for its status, assigned work and next action, from the first step to delivery.",sample:"Active jobs",rows:[["Office fit-out","In progress","Due 04 Jan"],["Generator servicing","Scheduled","Due 05 Jan"],["Shop renovation","Awaiting materials","Due 08 Jan"]]},
  {id:"approvals",name:"Approvals",icon:ShieldCheck,kicker:"THE HANDOVER",title:"Keep decisions with the deliverable.",copy:"Keep files, client feedback and approval decisions close to the work they belong to.",sample:"Waiting for approval",rows:[["Final layout","Awaiting client","Sent 30 Dec"],["Installation photos","Approved","29 Dec"],["Revised estimate","Changes requested","28 Dec"]]}
];
const stages=[["01","A customer gets in touch","The request and customer record begin together."],["02","You agree what happens next","A visit, a quotation and the decision stay connected."],["03","The work gets done","Payments, materials and job progress have their place."],["04","You close the loop","The handover and customer history are there for next time."]];

function ProductWindow({active,setActive}:{active:string;setActive:(id:string)=>void}){
 const area=areas.find(a=>a.id===active)||areas[0];
 return <div className="avp-window">
  <aside className="avp-sidebar"><div className="avp-brand"><BrandMark/><b>averon</b></div><div className="avp-workspace">WORKSPACE <ChevronDown size={10}/></div>
   <nav>{areas.map(a=>{const I=a.icon;return <button key={a.id} className={active===a.id?"on":""} onClick={()=>setActive(a.id)}><I size={13}/>{a.name}</button>})}</nav>
   <div className="avp-user"><span>AO</span><div><b>Alex Okafor</b><small>Workspace owner</small></div></div>
  </aside>
  <div className="avp-main"><div className="avp-top"><span>Workspace <i>/</i> {area.name}</span><div><Search size={13}/><Bell size={13}/><b>AO</b></div></div>
   <div className="avp-content"><small className="avp-demo">ILLUSTRATIVE PRODUCT PREVIEW · SAMPLE DATA</small><div className="avp-heading"><div><label>{area.kicker}</label><h3>{area.sample}</h3></div><button><Plus size={12}/> New</button></div><p>{area.copy}</p>
    <div className="avp-table"><div className="avp-table-head"><span>NAME / REFERENCE</span><span>STATUS</span><span>DETAIL</span></div>{area.rows.map((r,i)=><div className="avp-row" key={r[0]}><b>{r[0]}</b><span><i className={i===0?"amber":i===1?"green":"grey"}/>{r[1]}</span><span>{r[2]}</span></div>)}</div>
    <div className="avp-foot"><span>● WORKSPACE VIEW</span><span>PREVIEW ONLY</span></div>
   </div>
  </div>
 </div>;
}
export default function LandingPage({onGetStarted,onSignIn}:{onGetStarted:()=>void;onSignIn:()=>void}){
 const [active,setActive]=useState("customers");const [menu,setMenu]=useState(false);
 return <main className="landing avp-site" id="top">
  <header className="avp-nav"><a href="#top" className="avp-wordmark"><BrandMark/><b>averon</b><sup>®</sup></a>
   <nav className={menu?"avp-links open":"avp-links"}><a href="#product" onClick={()=>setMenu(false)}>Product</a><a href="#capabilities" onClick={()=>setMenu(false)}>Capabilities</a><a href="#workflow" onClick={()=>setMenu(false)}>How it works</a><button className="avp-mobile-cta" onClick={onGetStarted}>Open workspace <ArrowUpRight size={14}/></button></nav>
   <div className="avp-actions"><button onClick={onSignIn}>Sign in</button><button className="avp-cta" onClick={onGetStarted}>Open workspace <ArrowUpRight size={14}/></button></div><button className="avp-menu" onClick={()=>setMenu(!menu)} aria-label="Toggle menu">{menu?<X/>:<Menu/>}</button>
  </header>
  <section className="avp-hero">
   <div className="avp-topline"><span>INDEPENDENT BUSINESS SOFTWARE</span><span>01 — 04</span></div>
   <div className="avp-hero-grid"><div className="avp-copy"><div className="avp-kicker"><i/> THE OPERATING DESK FOR SERVICE BUSINESSES</div><h1>Run the work.<br/><em>Not the paperwork.</em></h1><p>Averon brings customer records, appointments, quotations, payments, stock and jobs into one connected workspace.</p><div className="avp-buttons"><button onClick={onGetStarted}>Enter your workspace <ArrowUpRight size={16}/></button><a href="#product">Explore the product <ArrowRight size={15}/></a></div><div className="avp-note"><span>BUILT FOR THE DETAILS THAT KEEP A BUSINESS MOVING</span><span>NG / GLOBAL</span></div></div>
    <div className="avp-showcase" id="product"><div className="avp-showcase-label"><span>AVERON / WORKSPACE PREVIEW</span><span>FIG. 01</span></div><ProductWindow active={active} setActive={setActive}/><div className="avp-caption"><b>01</b> A closer look at the day-to-day.</div></div>
   </div><div className="avp-under-hero"><span>ONE CUSTOMER</span><i/><span>ONE CONTINUOUS RECORD</span><i/><span>EVERY NEXT STEP</span></div>
  </section>
  <section className="avp-manifesto"><span className="avp-index">A / THE PROBLEM</span><div><p>Enquiries in one place. Quotes in another. Payments in a spreadsheet.</p><h2>It shouldn't take five tools<br/><em>to run one job.</em></h2></div><small>THE COST ISN'T JUST TIME.<br/>IT'S THE DETAILS THAT GET LOST.</small></section>
  <section className="avp-capabilities" id="capabilities"><div className="avp-cap-head"><div><span className="avp-index">B / THE WORKSPACE</span><h2>Everything has<br/><em>its proper place.</em></h2></div><p>Seven connected areas. Each handles a practical part of running the business, without losing sight of the customer or the job.</p></div>
   <div className="avp-cap-layout"><div className="avp-cap-list">{areas.map((a,i)=>{const I=a.icon;return <button key={a.id} onClick={()=>setActive(a.id)} className={active===a.id?"active":""}><span>0{i+1}</span><I size={17}/><b>{a.name}</b><ArrowUpRight size={15}/></button>})}</div>
    <div className="avp-cap-detail"><div><span>{areas.find(a=>a.id===active)?.kicker}</span><span>AV / 0{areas.findIndex(a=>a.id===active)+1}</span></div><h3>{areas.find(a=>a.id===active)?.title}</h3><p>{areas.find(a=>a.id===active)?.copy}</p><button onClick={onGetStarted}>Open workspace <ArrowRight size={15}/></button><div className="avp-watermark"><BrandMark/></div></div>
   </div>
  </section>
  <section className="avp-workflow" id="workflow"><div className="avp-work-copy"><span className="avp-index">C / ONE CONTINUOUS THREAD</span><h2>Follow a job<br/><em>from hello to done.</em></h2><p>The customer shouldn't become a new record every time the work changes hands. Averon is designed around the full sequence, not isolated tasks.</p></div><div className="avp-stages">{stages.map((s,i)=><article key={s[0]}><span>{s[0]}</span><div><h3>{s[1]}</h3><p>{s[2]}</p></div><small>{["INCOMING","AGREED","IN PROGRESS","COMPLETE"][i]}</small><ArrowUpRight size={15}/></article>)}</div></section>
  <section className="avp-close"><div className="avp-close-top"><BrandMark/><span>AVERON / BUSINESS OPERATIONS</span></div><div className="avp-close-main"><span className="avp-index">D / YOUR NEXT WORKSPACE</span><h2>Make room for<br/><em>the real work.</em></h2><p>Give the details of your business one place to live.</p><button onClick={onGetStarted}>Open Averon <ArrowUpRight size={16}/></button></div><div className="avp-close-foot"><span>AVERON</span><span>EVERY OPERATION. ONE PLATFORM.</span><span>© {new Date().getFullYear()}</span></div></section>
  <footer className="avp-footer"><a href="#top" className="avp-wordmark"><BrandMark/><b>averon</b><sup>®</sup></a><span>Business, with fewer loose ends.</span><button onClick={onSignIn}>Sign in <ArrowUpRight size={14}/></button></footer>
 </main>;
}
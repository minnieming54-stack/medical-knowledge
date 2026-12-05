const demoResources=[
{title:"Introduction to Human Anatomy",type:"lecture",years:[1],specialties:["Basic Sciences"],topic:"Anatomy",description:"An introductory learning resource for foundational human anatomy.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=human+anatomy+education"},
{title:"Cell Biology and Histology Review",type:"pdf",years:[1,2],specialties:["Basic Sciences"],topic:"Histology",description:"A sample review resource for core preclinical concepts.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=histology+medical+education"},
{title:"Cardiovascular Physiology",type:"textbook",years:[1,2],specialties:["Basic Sciences","Internal Medicine"],topic:"Physiology",description:"A foundational topic connecting physiology with clinical medicine.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=cardiovascular+physiology"},
{title:"Approach to Acute Kidney Injury",type:"guideline",years:[3,4,5],specialties:["Internal Medicine"],topic:"Nephrology",description:"A structured clinical approach to assessment and initial management.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=acute+kidney+injury"},
{title:"ECG Interpretation: A Systematic Approach",type:"pdf",years:[3,4,5,6],specialties:["Internal Medicine","Emergency Medicine"],topic:"Cardiology",description:"A sample resource covering rhythm, rate, axis and waveform interpretation.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=electrocardiogram+interpretation"},
{title:"Neonatal Jaundice",type:"lecture",years:[4,5],specialties:["Pediatrics"],topic:"Neonatology",description:"Core concepts in bilirubin metabolism and neonatal assessment.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=neonatal+jaundice"},
{title:"Approach to Acute Abdominal Pain",type:"case",years:[3,4,5],specialties:["Surgery","Emergency Medicine"],topic:"General Surgery",description:"A clinical reasoning topic for history, examination and differential diagnosis.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=acute+abdominal+pain"},
{title:"Pediatric OSCE: Respiratory Examination",type:"osce",years:[3,4,5],specialties:["Pediatrics"],topic:"Clinical Skills",description:"A practice resource for a structured pediatric respiratory examination.",url:"https://www.youtube.com/results?search_query=pediatric+respiratory+examination"},
{title:"Pre-eclampsia: Clinical Review",type:"textbook",years:[4,5,6],specialties:["Obstetrics & Gynecology"],topic:"Obstetrics",description:"A review topic covering diagnosis, risk assessment and management principles.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=preeclampsia+review"},
{title:"Dengue: Clinical Management",type:"video",years:[3,4,5,6],specialties:["Pediatrics","Internal Medicine","Emergency Medicine"],topic:"Infectious Diseases",description:"Video learning topic for dengue clinical management.",url:"https://www.youtube.com/results?search_query=dengue+clinical+management+lecture"},
{title:"Antibiotic Stewardship: Knowledge Check",type:"mcq",years:[3,4,5,6],specialties:["Internal Medicine"],topic:"Infectious Diseases",description:"Question-bank topic for antimicrobial use and stewardship.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=antibiotic+stewardship"},
{title:"Approach to Chest X-ray",type:"infographic",years:[3,4,5,6],specialties:["Radiology","Internal Medicine"],topic:"Imaging",description:"A visual learning topic for systematic chest radiograph interpretation.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=chest+radiograph+interpretation"}
];
const yearInfo={1:["Foundations","Basic sciences and the foundations of medicine"],2:["Preclinical learning","Building core knowledge for clinical application"],3:["Clinical transition","Connecting foundational knowledge with patient care"],4:["Clinical practice","Developing clinical reasoning and practical skills"],5:["Advanced clinical","Deepening knowledge across clinical specialties"],6:["Preparation for practice","Consolidating skills for internship and practice"]};
const typeNames={pdf:"PDF",video:"Video",guideline:"Guideline",textbook:"Textbook",lecture:"Lecture",case:"Clinical case",osce:"OSCE",mcq:"MCQ",infographic:"Infographic"};
const params=new URLSearchParams(location.search);
const pageKind=document.body.dataset.page||"home";
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function card(r){return `<article class="resource-card"><div class="resource-meta"><span class="resource-type">${esc(typeNames[r.type]||r.type)}</span></div><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p><div class="resource-tags">${r.years.map(y=>`<span>Year ${y}</span>`).join("")}${r.specialties.map(s=>`<span>${esc(s)}</span>`).join("")}</div><div class="resource-footer"><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Explore resource ↗</a></div></article>`;}
function renderHome(){
 const search=document.getElementById("searchInput"),grid=document.getElementById("resourceGrid");let selectedType="all";
 function render(){const q=search.value.trim().toLowerCase();const rows=demoResources.filter(r=>{const hay=[r.title,r.description,r.topic,r.type,...r.years.map(y=>"year "+y),...r.specialties].join(" ").toLowerCase();return (!q||hay.includes(q))&&(selectedType==="all"||r.type===selectedType);});document.getElementById("resultCount").textContent=`${rows.length} resources found`;document.getElementById("emptyState").hidden=rows.length>0;grid.innerHTML=rows.map(card).join("");document.getElementById("activeFilters").innerHTML=[q?"Search: "+q:"",selectedType!=="all"?typeNames[selectedType]:""].filter(Boolean).map(x=>`<span class="active-filter">${esc(x)}</span>`).join("");document.querySelectorAll("[data-type]").forEach(b=>b.classList.toggle("active",b.dataset.type===selectedType));}
 document.getElementById("yearGrid").addEventListener("click",e=>{const b=e.target.closest("[data-year]");if(b)location.href=`browse.html?kind=year&value=${b.dataset.year}`;});
 document.getElementById("specialtyGrid").addEventListener("click",e=>{const b=e.target.closest("[data-specialty]");if(b)location.href=`browse.html?kind=specialty&value=${encodeURIComponent(b.dataset.specialty)}`;});
 document.getElementById("typeFilters").addEventListener("click",e=>{const b=e.target.closest("[data-type]");if(b){selectedType=b.dataset.type;render();}});
 document.getElementById("clearFilters").addEventListener("click",()=>{selectedType="all";search.value="";render();});search.addEventListener("input",render);render();
}
const year4Groups=[
 {id:"med",title:"MED",subtitle:"Internal Medicine",icon:"✚",subjects:["Internal Medicine"]},
 {id:"surgery",title:"General Surgery",subtitle:"Surgical Sciences",icon:"⚕",subjects:["Surgery"]},
 {id:"obgyn",title:"OB-GYN",subtitle:"Obstetrics & Gynecology",icon:"＋",subjects:["Obstetrics & Gynecology"]},
 {id:"pediatrics",title:"Pediatrics",subtitle:"Child Health",icon:"⌂",subjects:["Pediatrics"]},
 {id:"rural",title:"Rural Medicine",subtitle:"Major 1–4 · Minor Topics",icon:"⌖",subjects:[]},
 {id:"family-research",title:"Family Medicine & Research",subtitle:"Two separate subject areas",icon:"▤",subjects:[]}
];
function renderBrowse(){
 const kind=params.get("kind"),value=params.get("value");let title="Resource collection",subtitle="Explore curated learning resources.";let rows=[];
 const isYear4=kind==="year"&&value==="4";
 if(kind==="year"&&/^[1-6]$/.test(value||"")){const [short,long]=yearInfo[value];title=`Year ${value}`;subtitle=`${short} — ${long}`;rows=demoResources.filter(r=>r.years.includes(Number(value)));}
 else if(kind==="specialty"&&value){title=value;subtitle="Specialty collection · resources from across study years";rows=demoResources.filter(r=>r.specialties.includes(value));}
 else if(kind==="subject"&&value){
   const group=year4Groups.find(g=>g.id===value);
   if(group){title=group.title;subtitle=group.subtitle+" · Year 4";rows=demoResources.filter(r=>r.years.includes(4)&&group.subjects.some(x=>r.specialties.includes(x)));}
   else if(value==="family-medicine"||value==="research"){title=value==="family-medicine"?"Family Medicine":"Research";subtitle="Year 4 · Learning resources";rows=[];}
   else if(value.startsWith("rural-")){title=value==="rural-minor"?"Rural Medicine · Minor Topics":`Rural Medicine · ${value.replace("rural-major-","Major ")}`;subtitle="Year 4 · Rural Medicine";rows=[];}
   else {title="Collection not found";subtitle="Please return to the Medical Knowledge home page.";}
 } else {title="Collection not found";subtitle="Please return to the Medical Knowledge home page.";}
 document.title=`${title} | Medical Knowledge`;document.getElementById("browseTitle").textContent=title;document.getElementById("browseSubtitle").textContent=subtitle;
 const grid=document.getElementById("browseGrid"),count=document.getElementById("browseCount"),empty=document.getElementById("browseEmpty"),search=document.getElementById("browseSearch");let type="all";
 const tools=document.querySelector(".browse-tools");
 if(isYear4){
   tools.hidden=true;
   const groupMarkup=year4Groups.map(g=>`<a class="subject-card" href="browse.html?kind=subject&value=${encodeURIComponent(g.id)}"><span class="subject-icon">${g.icon}</span><span class="subject-card-copy"><strong>${g.title}</strong><small>${g.subtitle}</small></span><span class="subject-arrow">↗</span></a>`).join("");
   grid.innerHTML=`<div class="year4-intro"><p>Choose a subject to explore its topics and learning resources.</p></div><div class="subject-grid">${groupMarkup}</div><div class="year4-subsections"><h2>Inside Rural Medicine</h2><div class="subtopic-links">${[1,2,3,4].map(n=>`<a href="browse.html?kind=subject&value=rural-major-${n}">Major ${n} ↗</a>`).join("")}<a href="browse.html?kind=subject&value=rural-minor">Minor Topics ↗</a></div><h2>Family Medicine & Research</h2><div class="subtopic-links"><a href="browse.html?kind=subject&value=family-medicine">Family Medicine ↗</a><a href="browse.html?kind=subject&value=research">Research ↗</a></div></div>`;
   count.textContent="6 subject groups";empty.hidden=true;
   const disclaimer=document.querySelector(".demo-disclaimer");if(disclaimer)disclaimer.textContent="Subject structure is ready. Sample resource records are illustrative placeholders; replace them with reviewed learning materials before publication.";
   return;
 }
 tools.hidden=false;
 if(kind==="subject"&&(value==="rural"||value==="family-research")){
   const links=value==="rural"?[1,2,3,4].map(n=>`<a href="browse.html?kind=subject&value=rural-major-${n}">Major ${n} ↗</a>`).join("")+`<a href="browse.html?kind=subject&value=rural-minor">Minor Topics ↗</a>`:`<a href="browse.html?kind=subject&value=family-medicine">Family Medicine ↗</a><a href="browse.html?kind=subject&value=research">Research ↗</a>`;
   grid.innerHTML=`<div class="subtopic-links subject-detail-links">${links}</div>`;count.textContent=value==="rural"?"5 learning sections":"2 subject areas";empty.hidden=true;tools.hidden=true;return;
 }
 function render(){const q=search.value.trim().toLowerCase();const filtered=rows.filter(r=>(type==="all"||r.type===type)&&[r.title,r.description,r.topic,r.type,...r.specialties].join(" ").toLowerCase().includes(q));grid.innerHTML=filtered.map(card).join("");count.textContent=`${filtered.length} resources`;empty.hidden=filtered.length>0;document.querySelectorAll("[data-browse-type]").forEach(b=>b.classList.toggle("active",b.dataset.browseType===type));}
 document.getElementById("browseTypes").addEventListener("click",e=>{const b=e.target.closest("[data-browse-type]");if(b){type=b.dataset.browseType;render();}});search.addEventListener("input",render);render();
}
const toggle=document.getElementById("navToggle");if(toggle)toggle.addEventListener("click",()=>document.getElementById("navigation").classList.toggle("open"));document.querySelectorAll("#navigation a").forEach(a=>a.addEventListener("click",()=>document.getElementById("navigation").classList.remove("open")));const yearEl=document.getElementById("year");if(yearEl)yearEl.textContent=new Date().getFullYear();if(pageKind==="browse")renderBrowse();else renderHome();

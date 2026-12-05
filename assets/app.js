const demoResources=[
{title:"Introduction to Human Anatomy",type:"lecture",years:[1],levels:["Preclinical"],specialties:["Basic Sciences"],topic:"Anatomy",description:"An introductory learning resource for foundational human anatomy.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=human+anatomy+education"},
{title:"Cell Biology and Histology Review",type:"pdf",years:[1,2],levels:["Preclinical"],specialties:["Basic Sciences"],topic:"Histology",description:"A sample review resource for core preclinical concepts.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=histology+medical+education"},
{title:"Cardiovascular Physiology",type:"textbook",years:[1,2],levels:["Preclinical"],specialties:["Basic Sciences","Internal Medicine"],topic:"Physiology",description:"A foundational topic connecting physiology with clinical medicine.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=cardiovascular+physiology"},
{title:"Approach to Acute Kidney Injury",type:"guideline",years:[3,4,5],levels:["Clinical","Internist"],specialties:["Internal Medicine"],topic:"Nephrology",description:"A structured clinical approach to assessment and initial management.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=acute+kidney+injury"},
{title:"ECG Interpretation: A Systematic Approach",type:"pdf",years:[3,4,5,6],levels:["Clinical","Internist"],specialties:["Internal Medicine","Emergency Medicine"],topic:"Cardiology",description:"A sample resource covering rhythm, rate, axis and waveform interpretation.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=electrocardiogram+interpretation"},
{title:"Neonatal Jaundice",type:"lecture",years:[4,5],levels:["Clinical"],specialties:["Pediatrics"],topic:"Neonatology",description:"Core concepts in bilirubin metabolism and neonatal assessment.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=neonatal+jaundice"},
{title:"Approach to Acute Abdominal Pain",type:"case",years:[3,4,5],levels:["Clinical","Internist"],specialties:["Surgery","Emergency Medicine"],topic:"General Surgery",description:"A clinical reasoning topic for history, examination and differential diagnosis.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=acute+abdominal+pain"},
{title:"Pediatric OSCE: Respiratory Examination",type:"osce",years:[3,4,5],levels:["Clinical"],specialties:["Pediatrics"],topic:"Clinical Skills",description:"A practice resource for a structured pediatric respiratory examination.",url:"https://www.youtube.com/results?search_query=pediatric+respiratory+examination"},
{title:"Pre-eclampsia: Clinical Review",type:"textbook",years:[4,5,6],levels:["Clinical","Internist"],specialties:["Obstetrics & Gynecology"],topic:"Obstetrics",description:"A review topic covering diagnosis, risk assessment and management principles.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=preeclampsia+review"},
{title:"Dengue: Clinical Management",type:"video",years:[3,4,5,6],levels:["Clinical","Internist"],specialties:["Pediatrics","Internal Medicine","Emergency Medicine"],topic:"Infectious Diseases",description:"Video learning topic for dengue clinical management.",url:"https://www.youtube.com/results?search_query=dengue+clinical+management+lecture"},
{title:"Antibiotic Stewardship: Knowledge Check",type:"mcq",years:[3,4,5,6],levels:["Clinical","Internist"],specialties:["Internal Medicine"],topic:"Infectious Diseases",description:"Question-bank topic for antimicrobial use and stewardship.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=antibiotic+stewardship"},
{title:"Approach to Chest X-ray",type:"infographic",years:[3,4,5,6],levels:["Clinical","Internist"],specialties:["Radiology","Internal Medicine"],topic:"Imaging",description:"A visual learning topic for systematic chest radiograph interpretation.",url:"https://pubmed.ncbi.nlm.nih.gov/?term=chest+radiograph+interpretation"}
];
let selectedYear=null,selectedLevel=null,selectedSpecialty=null,selectedType="all";
const search=document.getElementById("searchInput"),grid=document.getElementById("resourceGrid");
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){
 const q=search.value.trim().toLowerCase();
 const rows=demoResources.filter(r=>{
  const hay=[r.title,r.description,r.topic,r.type,...r.years.map(y=>"year "+y),...r.levels,...r.specialties].join(" ").toLowerCase();
  return (!q||hay.includes(q))&&(!selectedYear||r.years.includes(selectedYear))&&(!selectedLevel||r.levels.includes(selectedLevel))&&(!selectedSpecialty||r.specialties.includes(selectedSpecialty))&&(selectedType==="all"||r.type===selectedType);
 });
 document.getElementById("resultCount").textContent=`${rows.length} resources found`;
 document.getElementById("emptyState").hidden=rows.length>0;
 grid.innerHTML=rows.map(r=>`<article class="resource-card"><div class="resource-meta"><span class="resource-type">${esc(r.type)}</span></div><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p><div class="resource-tags">${r.years.map(y=>`<span>Year ${y}</span>`).join("")}${r.levels.map(x=>`<span>${esc(x)}</span>`).join("")}${r.specialties.map(x=>`<span>${esc(x)}</span>`).join("")}</div><div class="resource-footer"><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Explore resource ↗</a></div></article>`).join("");
 const active=[];if(selectedYear)active.push("Year "+selectedYear);if(selectedLevel)active.push(selectedLevel);if(selectedSpecialty)active.push(selectedSpecialty);if(selectedType!=="all")active.push(selectedType.toUpperCase());if(q)active.push("Search: "+q);
 document.getElementById("activeFilters").innerHTML=active.map(x=>`<span class="active-filter">${esc(x)}</span>`).join("");
 document.querySelectorAll("[data-year]").forEach(b=>b.classList.toggle("selected",Number(b.dataset.year)===selectedYear));
 document.querySelectorAll("[data-level]").forEach(b=>b.classList.toggle("selected",b.dataset.level===selectedLevel));
 document.querySelectorAll("[data-specialty]").forEach(b=>b.classList.toggle("selected",b.dataset.specialty===selectedSpecialty));
 document.querySelectorAll("[data-type]").forEach(b=>b.classList.toggle("active",b.dataset.type===selectedType));
}
document.getElementById("yearGrid").addEventListener("click",e=>{const b=e.target.closest("[data-year]");if(!b)return;const v=Number(b.dataset.year);selectedYear=selectedYear===v?null:v;render();document.getElementById("library").scrollIntoView({behavior:"smooth"});});
document.getElementById("levelGrid").addEventListener("click",e=>{const b=e.target.closest("[data-level]");if(!b)return;selectedLevel=selectedLevel===b.dataset.level?null:b.dataset.level;render();document.getElementById("library").scrollIntoView({behavior:"smooth"});});
document.getElementById("specialtyGrid").addEventListener("click",e=>{const b=e.target.closest("[data-specialty]");if(!b)return;selectedSpecialty=selectedSpecialty===b.dataset.specialty?null:b.dataset.specialty;render();document.getElementById("library").scrollIntoView({behavior:"smooth"});});
document.getElementById("typeFilters").addEventListener("click",e=>{const b=e.target.closest("[data-type]");if(!b)return;selectedType=b.dataset.type;render();});
document.getElementById("clearFilters").addEventListener("click",()=>{selectedYear=null;selectedLevel=null;selectedSpecialty=null;selectedType="all";search.value="";render();});
search.addEventListener("input",render);
document.getElementById("navToggle").addEventListener("click",()=>document.getElementById("navigation").classList.toggle("open"));
document.querySelectorAll("#navigation a").forEach(a=>a.addEventListener("click",()=>document.getElementById("navigation").classList.remove("open")));
document.getElementById("year").textContent=new Date().getFullYear();render();
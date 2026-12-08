const yearInfo={1:["Foundations","Basic sciences and the foundations of medicine"],2:["Preclinical learning","Building core knowledge for clinical application"],3:["Clinical transition","Connecting foundational knowledge with patient care"],4:["Clinical practice","Developing clinical reasoning and practical skills"],5:["Advanced clinical","Deepening knowledge across clinical specialties"],6:["Preparation for practice","Consolidating skills for internship and practice"]};
const typeNames={pdf:"PDF",video:"Video",guideline:"Guideline",textbook:"Textbook",lecture:"Lecture",summary:"Summary",case:"Clinical case",osce:"OSCE",mcq:"MCQ",crq:"CRQ",infographic:"Infographic",other:"Resource"};
const params=new URLSearchParams(location.search),pageKind=document.body.dataset.page||"home";
let db={years:[],subjects:[],sections:[],topics:[],resources:[],links:[]},loadError="";
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function getClient(){const c=window.MK_SUPABASE_CONFIG;if(!c?.url||!c?.key||!window.supabase?.createClient)throw new Error("Supabase client/configuration did not load. Refresh the page.");return window.supabase.createClient(c.url,c.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});}
async function loadDatabase(){
 const client=getClient(),specs=[
  ["years",client.from("study_years").select("*").eq("is_active",true).order("sort_order")],
  ["subjects",client.from("subjects").select("*").eq("is_active",true).order("sort_order")],
  ["sections",client.from("sections").select("*").eq("is_active",true).order("sort_order")],
  ["topics",client.from("topics").select("*").eq("is_active",true).order("sort_order")],
  ["resources",client.from("resources").select("*").eq("publication_status","published").order("sort_order").order("created_at",{ascending:false})],
  ["links",client.from("topic_resources").select("*").order("sort_order")]
 ];
 const results=await Promise.all(specs.map(x=>x[1]));
 for(let i=0;i<results.length;i++){if(results[i].error)throw new Error(`Could not load ${specs[i][0]}: ${results[i].error.message}`);db[specs[i][0]]=results[i].data||[];}
}
function normalizeResources(){return db.resources.map(r=>{
 const subject=db.subjects.find(s=>s.id===r.subject_id),year=db.years.find(y=>y.id===subject?.study_year_id);
 const topicIds=db.links.filter(x=>x.resource_id===r.id).map(x=>x.topic_id),linkedTopics=db.topics.filter(t=>topicIds.includes(t.id));
 const linkedSections=linkedTopics.map(t=>db.sections.find(s=>s.id===t.section_id)).filter(Boolean);
 return {...r,type:r.resource_type,years:year?[year.year_number]:[],specialties:subject?[subject.name]:[],topic:linkedTopics.map(t=>t.name).join(", "),topicNames:linkedTopics.map(t=>t.name),sectionNames:[...new Set(linkedSections.map(s=>s.name))],subjectName:subject?.name||"",subjectSlug:subject?.slug||"",yearNumber:year?.year_number||null};
}).filter(r=>r.subjectName);}
function card(r){const tags=[...r.years.map(y=>`Year ${y}`),...r.specialties,...(r.topicNames||[]).map(t=>`Topic: ${t}`)];const action=r.type==="video"?"Watch video":r.type==="pdf"?"Open PDF":r.type==="guideline"?"View guideline":r.type==="textbook"?"Open textbook":"Open resource";const icon=r.type==="video"?"▶":r.type==="pdf"?"PDF":r.type==="guideline"?"GUIDE":r.type==="mcq"?"MCQ":r.type==="osce"?"OSCE":"DOC";return `<article class="resource-card"><div class="resource-meta"><span class="resource-type">${esc(typeNames[r.type]||r.type)}</span><span class="resource-file-icon" aria-hidden="true">${icon}</span></div><h3>${esc(r.title)}</h3><p>${esc(r.description||"")}</p>${r.author_or_source?`<p class="resource-source">${esc(r.author_or_source)}</p>`:""}<div class="resource-tags">${tags.map(t=>`<span>${esc(t)}</span>`).join("")}</div><div class="resource-footer"><a class="resource-action" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${action}<span aria-hidden="true">↗</span></a></div></article>`;}
function sortByOrder(items){return [...items].sort((a,b)=>(Number(a.sort_order)||0)-(Number(b.sort_order)||0)||String(a.name||a.title||"").localeCompare(String(b.name||b.title||"")));}
function hierarchyCard(item,number,href,description,kind){return `<a class="hierarchy-card" href="${href}"><span class="hierarchy-number">${String(number).padStart(2,"0")}</span><span class="hierarchy-copy"><strong>${esc(item.name)}</strong><small>${esc(description||kind)}</small></span><span class="hierarchy-arrow" aria-hidden="true">→</span></a>`;}
function showLoadError(targetId){const target=document.getElementById(targetId);if(target)target.innerHTML=`<p class="empty-state">The library could not load from Supabase. ${esc(loadError)} Check that the public SELECT policies (RLS) are enabled.</p>`;}
function renderHome(){
 const search=document.getElementById("searchInput"),grid=document.getElementById("resourceGrid"),resources=normalizeResources();let selectedType="all";
 function render(){const q=search.value.trim().toLowerCase();const rows=resources.filter(r=>{const hay=[r.title,r.description,r.topic,r.type,r.author_or_source,...r.years.map(y=>"year "+y),...r.specialties,...(r.tags||[])].join(" ").toLowerCase();return(!q||hay.includes(q))&&(selectedType==="all"||r.type===selectedType);});document.getElementById("resultCount").textContent=`${rows.length} published resources`;document.getElementById("emptyState").hidden=rows.length>0;grid.innerHTML=rows.map(card).join("");document.getElementById("activeFilters").innerHTML=[q?"Search: "+q:"",selectedType!=="all"?typeNames[selectedType]:""].filter(Boolean).map(x=>`<span class="active-filter">${esc(x)}</span>`).join("");document.querySelectorAll("[data-type]").forEach(b=>b.classList.toggle("active",b.dataset.type===selectedType));}
 document.getElementById("yearGrid").addEventListener("click",e=>{const b=e.target.closest("[data-year]");if(b)location.href=`browse.html?kind=year&value=${b.dataset.year}`;});
 document.getElementById("specialtyGrid").addEventListener("click",e=>{const b=e.target.closest("[data-specialty]");if(b)location.href=`browse.html?kind=specialty&value=${encodeURIComponent(b.dataset.specialty)}`;});
 document.getElementById("typeFilters").addEventListener("click",e=>{const b=e.target.closest("[data-type]");if(b){selectedType=b.dataset.type;render();}});
 document.getElementById("clearFilters").addEventListener("click",()=>{selectedType="all";search.value="";render();});search.addEventListener("input",render);render();
 const label=document.querySelector("#library .results-heading span");if(label)label.textContent="LIVE SUPABASE COLLECTION";
 const note=document.querySelector(".demo-disclaimer");if(note)note.textContent="Showing published resources from the live Medical Knowledge database.";
}
function renderBrowse(){
 const kind=params.get("kind"),value=params.get("value"),all=normalizeResources();
 const backLink=document.getElementById("pageBackLink");
 if(backLink){
  let backHref="index.html#years",backLabel="Back to study years";
  if(kind==="subject"){const sub=db.subjects.find(s=>s.slug===value||s.id===value);const yr=db.years.find(y=>y.id===sub?.study_year_id);backHref=yr?`browse.html?kind=year&value=${yr.year_number}`:"index.html#years";backLabel=yr?`Back to Year ${yr.year_number}`:"Back to study years";}
  else if(kind==="section"){const sec=db.sections.find(s=>s.id===value),sub=db.subjects.find(s=>s.id===sec?.subject_id);backHref=sub?`browse.html?kind=subject&value=${encodeURIComponent(sub.slug)}`:"index.html#years";backLabel=sub?`Back to ${sub.name}`:"Back to subject";}
  else if(kind==="topic"){const top=db.topics.find(t=>t.id===value),sec=db.sections.find(s=>s.id===top?.section_id),sub=db.subjects.find(s=>s.id===sec?.subject_id);backHref=sec?`browse.html?kind=section&value=${sec.id}`:"index.html#years";backLabel=sec?`Back to ${sec.name}`:"Back to section";}
  else if(kind==="specialty"){backHref="index.html#specialties";backLabel="Back to specialties";}
  else if(kind==="year"){backHref="index.html#years";backLabel="Back to study years";}
  backLink.href=backHref;backLink.textContent=`← ${backLabel}`;
 }let title="Resource collection",subtitle="Explore published learning resources.",rows=[];
 const grid=document.getElementById("browseGrid"),count=document.getElementById("browseCount"),empty=document.getElementById("browseEmpty"),search=document.getElementById("browseSearch"),tools=document.querySelector(".browse-tools");let type="all";
 const year=kind==="year"?db.years.find(y=>String(y.year_number)===value):null;
 const subject=kind==="subject"?db.subjects.find(s=>s.slug===value||s.id===value):null;
 const section=kind==="section"?db.sections.find(s=>s.id===value):null;
 const topic=kind==="topic"?db.topics.find(t=>t.id===value):null;
 let mode="resources",markup="";
 if(year){title=`Year ${value}`;subtitle=`${year.name} · Choose a subject to explore its learning materials.`;const subjects=sortByOrder(db.subjects.filter(s=>s.study_year_id===year.id));mode="cards";markup=`<div class="hierarchy-grid">${subjects.map((s,i)=>hierarchyCard(s,i+1,`browse.html?kind=subject&value=${encodeURIComponent(s.slug)}`,s.description||"Subject collection","Subject")).join("")}</div>`;}
 else if(kind==="year"&&value==="4"){title="Year 4";subtitle="Clinical practice · Choose a subject to explore its learning materials.";const subjects=sortByOrder(db.subjects.filter(s=>db.years.some(y=>y.id===s.study_year_id&&y.year_number===4)));mode="cards";markup=`<div class="hierarchy-grid">${subjects.map((s,i)=>hierarchyCard(s,i+1,`browse.html?kind=subject&value=${encodeURIComponent(s.slug)}`,s.description||"Subject collection","Subject")).join("")}</div>`;}
 else if(subject){title=subject.name;const y=db.years.find(y=>y.id===subject.study_year_id);subtitle=`${y?.name||"Medical school"} · Choose a section to explore.`;const sections=sortByOrder(db.sections.filter(s=>s.subject_id===subject.id));mode="cards";markup=`<div class="hierarchy-intro">${sections.length} learning sections</div><div class="hierarchy-grid">${sections.map((s,i)=>hierarchyCard(s,i+1,`browse.html?kind=section&value=${s.id}`,s.description||"Browse topics and learning resources","Section")).join("")}</div>`;}
 else if(section){const owner=db.subjects.find(s=>s.id===section.subject_id);title=section.name;subtitle=`${owner?.name||"Subject"} · Choose a topic to view its resources.`;const topics=sortByOrder(db.topics.filter(t=>t.section_id===section.id&&!t.parent_topic_id));mode="cards";markup=`<div class="breadcrumb-line"><a href="browse.html?kind=subject&value=${encodeURIComponent(owner?.slug||"")}">← ${esc(owner?.name||"Back to subject")}</a></div><div class="hierarchy-intro">${topics.length} topics</div><div class="hierarchy-grid">${topics.map((t,i)=>hierarchyCard(t,i+1,`browse.html?kind=topic&value=${t.id}`,t.description||"Open topic resources","Topic")).join("")}</div>`;}
 else if(topic){const sec=db.sections.find(s=>s.id===topic.section_id),owner=db.subjects.find(s=>s.id===sec?.subject_id);title=topic.name;subtitle=`${owner?.name||"Subject"} · ${sec?.name||"Topic resources"}`;rows=all.filter(r=>db.links.some(l=>l.topic_id===topic.id&&l.resource_id===r.id));mode="resources";}
 else if(kind==="specialty"&&value){title=value;subtitle="Specialty collection · published resources across study years";rows=all.filter(r=>r.specialties.some(s=>s.toLowerCase()===value.toLowerCase()));}
 else{title="Collection not found";subtitle="Please return to the Medical Knowledge home page.";}
 document.title=`${title} | Medical Knowledge`;document.getElementById("browseTitle").textContent=title;document.getElementById("browseSubtitle").textContent=subtitle;
 if(mode==="cards"){tools.hidden=true;grid.innerHTML=markup||`<p class="empty-state">No sections or topics have been added yet.</p>`;count.textContent=markup?"Explore collection":"0 items";empty.hidden=true;return;}
 tools.hidden=false;
 function render(){const q=search.value.trim().toLowerCase();const filtered=sortByOrder(rows).filter(r=>(type==="all"||r.type===type)&&[r.title,r.description,r.topic,r.type,r.author_or_source,...r.specialties,...(r.tags||[])].join(" ").toLowerCase().includes(q));grid.innerHTML=filtered.map(card).join("");count.textContent=`${filtered.length} published resources`;empty.hidden=filtered.length>0;document.querySelectorAll("[data-browse-type]").forEach(b=>b.classList.toggle("active",b.dataset.browseType===type));}
 document.getElementById("browseTypes").addEventListener("click",e=>{const b=e.target.closest("[data-browse-type]");if(b){type=b.dataset.browseType;render();}});search.addEventListener("input",render);render();const note=document.querySelector(".demo-disclaimer");if(note)note.textContent="Only published resources from the live database are shown.";
}
function setupBackToTop(){
 const button=document.getElementById("backToTop");if(!button)return;
 const update=()=>button.classList.toggle("visible",window.scrollY>420);
 window.addEventListener("scroll",update,{passive:true});
 button.addEventListener("click",()=>window.scrollTo({top:0,behavior:"smooth"}));update();
}
async function start(){setupBackToTop();const toggle=document.getElementById("navToggle");if(toggle)toggle.addEventListener("click",()=>document.getElementById("navigation").classList.toggle("open"));document.querySelectorAll("#navigation a").forEach(a=>a.addEventListener("click",()=>document.getElementById("navigation").classList.remove("open")));const y=document.getElementById("year");if(y)y.textContent=new Date().getFullYear();try{await loadDatabase();if(pageKind==="browse")renderBrowse();else renderHome();}catch(err){loadError=err.message||String(err);console.error("Medical Knowledge data load failed:",err);showLoadError(pageKind==="browse"?"browseGrid":"resourceGrid");}}
start();

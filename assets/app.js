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
function card(r){const tags=[...r.years.map(y=>`Year ${y}`),...r.specialties,...(r.topicNames||[]).map(t=>`Topic: ${t}`)];return `<article class="resource-card"><div class="resource-meta"><span class="resource-type">${esc(typeNames[r.type]||r.type)}</span></div><h3>${esc(r.title)}</h3><p>${esc(r.description||"")}</p>${r.author_or_source?`<p class="resource-source">${esc(r.author_or_source)}</p>`:""}<div class="resource-tags">${tags.map(t=>`<span>${esc(t)}</span>`).join("")}</div><div class="resource-footer"><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Explore resource ↗</a></div></article>`;}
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
 const kind=params.get("kind"),value=params.get("value"),all=normalizeResources();let title="Resource collection",subtitle="Explore published learning resources.",rows=[];
 const isYear4=kind==="year"&&value==="4";
 if(kind==="year"&&/^[1-6]$/.test(value||"")){const [short,long]=yearInfo[value];title=`Year ${value}`;subtitle=`${short} — ${long}`;rows=all.filter(r=>r.years.includes(Number(value)));}
 else if(kind==="specialty"&&value){title=value;subtitle="Specialty collection · published resources across study years";rows=all.filter(r=>r.specialties.some(s=>s.toLowerCase()===value.toLowerCase()));}
 else if(kind==="subject"&&value){const subject=db.subjects.find(s=>s.slug===value||s.id===value);if(subject){title=subject.name;const year=db.years.find(y=>y.id===subject.study_year_id);subtitle=`${year?.name||"Medical school"} · ${subject.description||"Learning resources"}`;rows=all.filter(r=>r.subject_id===subject.id);}else{title="Collection not found";subtitle="This subject is not available or is inactive.";}}
 else{title="Collection not found";subtitle="Please return to the Medical Knowledge home page.";}
 document.title=`${title} | Medical Knowledge`;document.getElementById("browseTitle").textContent=title;document.getElementById("browseSubtitle").textContent=subtitle;
 const grid=document.getElementById("browseGrid"),count=document.getElementById("browseCount"),empty=document.getElementById("browseEmpty"),search=document.getElementById("browseSearch"),tools=document.querySelector(".browse-tools");let type="all";
 if(isYear4){tools.hidden=true;const subjects=db.subjects.filter(s=>db.years.some(y=>y.id===s.study_year_id&&y.year_number===4));const markup=subjects.map(s=>`<a class="subject-card" href="browse.html?kind=subject&value=${encodeURIComponent(s.slug)}"><span class="subject-icon">${esc(s.icon||"✚")}</span><span class="subject-card-copy"><strong>${esc(s.name)}</strong><small>${esc(s.description||"Year 4 subject")}</small></span><span class="subject-arrow">↗</span></a>`).join("");grid.innerHTML=subjects.length?`<div class="year4-intro"><p>Choose a subject to explore its sections, topics and published resources.</p></div><div class="subject-grid">${markup}</div>`:`<p class="empty-state">No active subjects have been added for Year 4 yet.</p>`;count.textContent=`${subjects.length} subjects`;empty.hidden=true;const note=document.querySelector(".demo-disclaimer");if(note)note.textContent="Subject and resource information is loaded from the live Medical Knowledge database.";return;}
 tools.hidden=false;
 function render(){const q=search.value.trim().toLowerCase();const filtered=rows.filter(r=>(type==="all"||r.type===type)&&[r.title,r.description,r.topic,r.type,r.author_or_source,...r.specialties,...(r.tags||[])].join(" ").toLowerCase().includes(q));grid.innerHTML=filtered.map(card).join("");count.textContent=`${filtered.length} published resources`;empty.hidden=filtered.length>0;document.querySelectorAll("[data-browse-type]").forEach(b=>b.classList.toggle("active",b.dataset.browseType===type));}
 document.getElementById("browseTypes").addEventListener("click",e=>{const b=e.target.closest("[data-browse-type]");if(b){type=b.dataset.browseType;render();}});search.addEventListener("input",render);render();const note=document.querySelector(".demo-disclaimer");if(note)note.textContent="Only published resources from the live database are shown.";
}
async function start(){const toggle=document.getElementById("navToggle");if(toggle)toggle.addEventListener("click",()=>document.getElementById("navigation").classList.toggle("open"));document.querySelectorAll("#navigation a").forEach(a=>a.addEventListener("click",()=>document.getElementById("navigation").classList.remove("open")));const y=document.getElementById("year");if(y)y.textContent=new Date().getFullYear();try{await loadDatabase();if(pageKind==="browse")renderBrowse();else renderHome();}catch(err){loadError=err.message||String(err);console.error("Medical Knowledge data load failed:",err);showLoadError(pageKind==="browse"?"browseGrid":"resourceGrid");}}
start();

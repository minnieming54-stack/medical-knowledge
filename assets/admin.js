(() => {
  const $ = (s) => document.querySelector(s);
  const configKey = 'mk_supabase_public_config';
  let supabaseClient = null, currentUser = null, activeTab = 'subjects', editing = null;
  let years = [], subjects = [], sections = [], topics = [], resources = [], topicResourceLinks = [];
  const standardSections = [
    ['topics','Topics'],
    ['guidelines_textbooks','Guidelines & Textbooks'],
    ['question_bank','Question Bank & Exam Preparation']
  ];
  const initialSections = [
    {name:'Topics',slug:'topics',section_kind:'standard',standard_key:'topics',sort_order:1},
    {name:'Case-based Learning',slug:'case-based-learning',section_kind:'custom',standard_key:null,sort_order:2},
    {name:'Clinical Conference',slug:'clinical-conference',section_kind:'custom',standard_key:null,sort_order:3},
    {name:'Guidelines & Textbooks',slug:'guidelines-textbooks',section_kind:'standard',standard_key:'guidelines_textbooks',sort_order:4},
    {name:'Question Bank & Exam Preparation',slug:'question-bank-exam-preparation',section_kind:'standard',standard_key:'question_bank',sort_order:5}
  ];
  const esc = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const slugify = (s='') => s.toLowerCase().trim().replace(/[^a-z0-9ก-๙]+/g,'-').replace(/^-|-$/g,'');
  const msg = (selector, text='', type='') => { const el=$(selector); el.textContent=text; el.className='notice '+type; };
  const show = (id) => $(id).classList.remove('hidden');
  const hide = (id) => $(id).classList.add('hidden');
  const config = () => { try{return JSON.parse(localStorage.getItem(configKey)||'null')}catch{return null} };
  function setupUI(){
    hide('#login-panel'); hide('#app-panel'); show('#setup-panel');
    const c=config(); if(c){$('#project-url').value=c.url;$('#anon-key').value=c.key;}
  }
  function makeClient(url,key){
    if(!window.supabase?.createClient) throw new Error('Supabase library did not load. Refresh this page and try again.');
    return window.supabase.createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  }
  async function connect(e){
    e.preventDefault(); msg('#config-message','Connecting…');
    const url=$('#project-url').value.trim().replace(/\/$/,''); const key=$('#anon-key').value.trim();
    try{
      if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) throw new Error('Please enter the Supabase Project URL, for example https://xxxx.supabase.co');
      if(!key) throw new Error('Enter the publishable key or anon public key.');
      supabaseClient=makeClient(url,key);
      const {error}=await supabaseClient.auth.getSession(); if(error) throw error;
      localStorage.setItem(configKey,JSON.stringify({url,key}));
      hide('#setup-panel'); show('#login-panel'); msg('#login-message','Connection saved. Sign in with your Admin account.','success');
    }catch(err){msg('#config-message',err.message,'error');}
  }
  async function login(e){
    e.preventDefault(); msg('#login-message','Signing in…');
    try{
      const {data,error}=await supabaseClient.auth.signInWithPassword({email:$('#login-email').value.trim(),password:$('#login-password').value});
      if(error) throw error;
      await verifyAdmin(data.user);
    }catch(err){msg('#login-message',err.message,'error');}
  }
  async function verifyAdmin(user){
    const {data,error}=await supabaseClient.from('admins').select('user_id').eq('user_id',user.id).maybeSingle();
    if(error) {await supabaseClient.auth.signOut(); throw error;}
    if(!data){await supabaseClient.auth.signOut(); throw new Error('This account is not authorized as an administrator.');}
    currentUser=user; $('#session-label').textContent=user.email||'Admin'; show('#signout-btn');
    hide('#setup-panel');hide('#login-panel');show('#app-panel');
    await loadAll();
  }
  async function boot(){
    const c=config(); if(!c){setupUI();return;}
    try{
      supabaseClient=makeClient(c.url,c.key);
      const {data:{session},error}=await supabaseClient.auth.getSession(); if(error) throw error;
      if(session?.user){await verifyAdmin(session.user);return;}
      hide('#setup-panel');show('#login-panel');
    }catch(err){setupUI();msg('#config-message',err.message,'error');}
  }
  async function signout(){
    await supabaseClient.auth.signOut();currentUser=null;hide('#app-panel');hide('#signout-btn');$('#session-label').textContent='Not signed in';show('#login-panel');
  }
  async function loadAll(){
    const results=await Promise.all([
      supabaseClient.from('study_years').select('*').order('sort_order'),
      supabaseClient.from('subjects').select('*').order('sort_order'),
      supabaseClient.from('sections').select('*').order('sort_order'),
      supabaseClient.from('topics').select('*').order('sort_order'),
      supabaseClient.from('resources').select('*').order('created_at',{ascending:false}),
      supabaseClient.from('topic_resources').select('*')
    ]);
    const names=['study years','subjects','sections','topics','resources','topic-resource links'];
    results.forEach((r,i)=>{if(r.error) throw new Error(`Could not load ${names[i]}: ${r.error.message}`);});
    [years,subjects,sections,topics,resources,topicResourceLinks]=results.map(r=>r.data||[]);
    fillFilters();renderAll();
  }
  function options(items, valueFn, labelFn, placeholder='Select…'){
    return `<option value="">${esc(placeholder)}</option>`+items.map(x=>`<option value="${esc(valueFn(x))}">${esc(labelFn(x))}</option>`).join('');
  }
  function fillFilters(){
    const yearOpts=options(years,y=>y.id,y=>y.name,'All study years');
    $('#subject-year-filter').innerHTML=yearOpts;
    const subjOpts=options(subjects,s=>s.id,s=>`${s.name} · ${years.find(y=>y.id===s.study_year_id)?.name||'Year'}`,'Select subject');
    ['section-subject-filter','topic-subject-filter','resource-subject-filter'].forEach(id=>$( '#'+id).innerHTML=subjOpts);
    refreshTopicSections();
  }
  function refreshTopicSections(){
    const sid=$('#topic-subject-filter').value;
    $('#topic-section-filter').innerHTML=options(sections.filter(s=>!sid||s.subject_id===sid),s=>s.id,s=>s.name,'Select section');
  }
  function renderRows(target,items,titleFn,detailFn,editFn,deleteFn){
    const el=$(target);
    if(!items.length){el.innerHTML='<div class="empty">No records yet. Use the button above to add your first item.</div>';return;}
    el.innerHTML=items.map(item=>`<article class="data-row"><div><h3>${esc(titleFn(item))}</h3><p>${esc(detailFn(item)||'')}</p></div><div class="row-actions"><button class="small-button" data-edit="${item.id}">Edit</button><button class="small-button delete" data-delete="${item.id}">Delete</button></div></article>`).join('');
    el.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>editFn(items.find(x=>x.id===b.dataset.edit))));
    el.querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',()=>deleteFn(items.find(x=>x.id===b.dataset.delete))));
  }
  function renderAll(){
    const yf=$('#subject-year-filter').value;
    renderRows('#subjects-list',subjects.filter(s=>!yf||s.study_year_id===yf),s=>s.name,s=>`${years.find(y=>y.id===s.study_year_id)?.name||''} · ${s.slug}`,openSubject,deleteSubject);
    const sf=$('#section-subject-filter').value;
    renderRows('#sections-list',sections.filter(s=>!sf||s.subject_id===sf).sort((a,b)=>(Number(a.sort_order)||0)-(Number(b.sort_order)||0)),s=>`${String(s.sort_order??0).padStart(2,'0')} · ${s.name}`, s=>`${subjects.find(x=>x.id===s.subject_id)?.name||''} · ${s.section_kind==='standard'?'Standard':'Custom'} · Display order ${s.sort_order??0}`,openSection,deleteSection);
    const ts=$('#topic-subject-filter').value, sec=$('#topic-section-filter').value;
    renderRows('#topics-list',topics.filter(t=>(!sec||t.section_id===sec)&&(!ts||sections.find(s=>s.id===t.section_id)?.subject_id===ts)).sort((a,b)=>(Number(a.sort_order)||0)-(Number(b.sort_order)||0)),t=>`${String(t.sort_order??0).padStart(2,'0')} · ${t.name}`,t=>`${sections.find(s=>s.id===t.section_id)?.name||''} · Display order ${t.sort_order??0}`,openTopic,deleteTopic);
    const rs=$('#resource-subject-filter').value, status=$('#resource-status-filter').value;
    renderRows('#resources-list',resources.filter(r=>(!rs||r.subject_id===rs)&&(!status||r.publication_status===status)),r=>r.title,r=>{const linked=topicResourceLinks.filter(x=>x.resource_id===r.id).map(x=>topics.find(t=>t.id===x.topic_id)?.name).filter(Boolean);return `${r.resource_type.toUpperCase()} · ${r.publication_status}${linked.length?' · Topics: '+linked.join(', '):' · No topic linked'} · ${r.url}`;},openResource,deleteResource);
  }
  function tab(name){
    activeTab=name;document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));
    document.querySelectorAll('.tab-content').forEach(x=>x.classList.toggle('hidden',x.id!==`tab-${name}`));
  }
  function field(label,name,value='',type='text',required=false,extra=''){
    return `<label>${esc(label)}<input name="${name}" type="${type}" value="${esc(value??'')}" ${required?'required':''} ${extra}></label>`;
  }
  function selectField(label,name,items,value,labelFn,required=true,placeholder='Select…'){
    const opts = `<option value="">${esc(placeholder)}</option>` + items.map(x => `<option value="${esc(x.id)}" ${value===x.id?'selected':''}>${esc(labelFn(x))}</option>`).join('');
    return `<label>${esc(label)}<select name="${name}" ${required?'required':''}>${opts}</select></label>`;
  }
  function textareaField(label,name,value=''){return `<label>${esc(label)}<textarea name="${name}" rows="3">${esc(value||'')}</textarea></label>`;}
  function openEditor(title,fields,item,save){
    editing={item,save};$('#dialog-title').textContent=title;$('#editor-fields').innerHTML=fields;msg('#dialog-message');$('#editor-dialog').showModal();
  }
  function values(){const v=Object.fromEntries(new FormData($('#editor-form')).entries());v.topic_ids=[...$('#editor-fields').querySelectorAll('input[name="topic_ids"]:checked')].map(x=>x.value);return v;}
  function closeEditor(){$('#editor-dialog').close();editing=null;}
  async function saveEditor(e){
    e.preventDefault();if(!editing)return;
    const v=values();try{await editing.save(v,editing.item);closeEditor();await loadAll();msg('#app-message','Saved successfully.','success');}catch(err){msg('#dialog-message',err.message,'error');}
  }
  async function upsert(table,payload,item){const q=item?supabaseClient.from(table).update(payload).eq('id',item.id):supabaseClient.from(table).insert(payload);const {error}=await q;if(error)throw error;}
  async function remove(table,item,label){
    if(!confirm(`Delete "${label}"? This cannot be undone from this dashboard. If linked records exist, the database will prevent deletion. Resources stored on Drive/YouTube are not deleted.`))return;
    const {error}=await supabaseClient.from(table).delete().eq('id',item.id);
    if(error){alert(`Could not delete this item: ${error.message}. Move or delete dependent records first.`);return;}
    await loadAll();
  }
  function openSubject(item){
    const f=selectField('Study year','study_year_id',years,item?.study_year_id,y=>y.name)+field('Subject name','name',item?.name||'', 'text',true)+field('URL slug (letters/numbers/hyphens)','slug',item?.slug||'', 'text',true)+textareaField('Description', 'description',item?.description)+field('Icon (optional)','icon',item?.icon||'');
    openEditor(item?'Edit subject':'Add subject',f,item,async v=>{
      const payload={study_year_id:v.study_year_id,name:v.name.trim(),slug:(v.slug||slugify(v.name)).trim(),description:v.description||null,icon:v.icon||null};
      await upsert('subjects',payload,item);
      if(!item){
        const {data,error}=await supabaseClient.from('subjects').select('id').eq('study_year_id',payload.study_year_id).eq('slug',payload.slug).single();if(error)throw error;
        const rows=initialSections.map(section=>({subject_id:data.id,...section}));
        const ins=await supabaseClient.from('sections').insert(rows);if(ins.error)throw ins.error;
      }
    });
  }
  function openSection(item){
    const subj=selectField('Subject','subject_id',subjects,item?.subject_id,s=>`${s.name} (${years.find(y=>y.id===s.study_year_id)?.name||''})`);
    const kind=`<label>Section type<select name="section_kind"><option value="custom" ${item?.section_kind!=='standard'?'selected':''}>Custom section</option><option value="standard" ${item?.section_kind==='standard'?'selected':''}>Standard section</option></select></label>`;
    const standard=`<label>Standard key<select name="standard_key"><option value="">None (custom)</option>${standardSections.map(([k,n])=>`<option value="${k}" ${item?.standard_key===k?'selected':''}>${n}</option>`).join('')}</select></label>`;
    openEditor(item?'Edit section':'Add section',subj+field('Section name','name',item?.name||'','text',true)+field('URL slug','slug',item?.slug||'','text',true)+textareaField('Description','description',item?.description)+kind+standard+field('Sort order','sort_order',item?.sort_order??0,'number'),item,async v=>{
      const isStandard=v.section_kind==='standard';
      await upsert('sections',{subject_id:v.subject_id,name:v.name.trim(),slug:(v.slug||slugify(v.name)).trim(),description:v.description||null,section_kind:v.section_kind,standard_key:isStandard?v.standard_key||null:null,sort_order:Number(v.sort_order)||0},item);
    });
  }
  function openTopic(item){
    const sec=sections.filter(s=>s.subject_id===$('#topic-subject-filter').value||!$('#topic-subject-filter').value);
    const parentOpts=topics.filter(t=>t.section_id===$('#topic-section-filter').value&&t.id!==item?.id);
    const f=selectField('Section','section_id',sec,item?.section_id,s=>`${subjects.find(x=>x.id===s.subject_id)?.name||''} · ${s.name}`)+`<label>Parent topic (optional)<select name="parent_topic_id"><option value="">No parent</option>${parentOpts.map(t=>`<option value="${t.id}" ${item?.parent_topic_id===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label>`+field('Topic name','name',item?.name||'','text',true)+field('URL slug','slug',item?.slug||'','text',true)+textareaField('Description','description',item?.description)+field('Sort order','sort_order',item?.sort_order??0,'number');
    openEditor(item?'Edit topic':'Add topic',f,item,async v=>upsert('topics',{section_id:v.section_id,parent_topic_id:v.parent_topic_id||null,name:v.name.trim(),slug:(v.slug||slugify(v.name)).trim(),description:v.description||null,sort_order:Number(v.sort_order)||0},item));
  }
  function resourceTopicChoices(sectionId, selectedIds=[]){
    const box=$('#resource-topic-choices');
    if(!sectionId){box.innerHTML='<p class="choice-hint">Choose a section first to see its topics.</p>';return;}
    const available=topics.filter(t=>t.section_id===sectionId);
    if(!available.length){box.innerHTML='<p class="choice-hint">No topics in this section yet. Create a topic in the Topics tab first.</p>';return;}
    box.innerHTML=available.map(t=>`<label class="topic-choice"><input type="checkbox" name="topic_ids" value="${esc(t.id)}" ${selectedIds.includes(t.id)?'checked':''}><span>${esc(t.name)}</span></label>`).join('');
  }
  function openResource(item){
    const selectedSubject=item?.subject_id||$('#resource-subject-filter').value||'';
    const linkedIds=topicResourceLinks.filter(x=>x.resource_id===item?.id).map(x=>x.topic_id);
    const subjectField=`<label>Subject<select id="resource-subject" name="subject_id" required>${options(subjects,s=>s.id,s=>`${s.name} (${years.find(y=>y.id===s.study_year_id)?.name||''})`)}</select></label>`;
    const sectionItems=sections.filter(s=>s.subject_id===selectedSubject);
    const selectedSection=linkedIds.length?topics.find(t=>t.id===linkedIds[0])?.section_id||'':(item?sectionItems[0]?.id||'':'');
    const sectionField=`<label>Section<select id="resource-section" name="resource_section_id" required>${options(sectionItems,s=>s.id,s=>s.name,'Select section')}</select></label>`;
    const topicField=`<fieldset class="topic-picker"><legend>Topic(s)</legend><p class="choice-hint">Select one or more topics to place this resource in the right learning sections.</p><div id="resource-topic-choices"></div></fieldset>`;
    const f=subjectField+sectionField+topicField+field('Resource title','title',item?.title||'','text',true)+`<label>Resource type<select name="resource_type" required>${['pdf','video','guideline','textbook','lecture','summary','mcq','crq','osce','case','infographic','other'].map(t=>`<option value="${t}" ${item?.resource_type===t?'selected':''}>${t.toUpperCase()}</option>`).join('')}</select></label>`+field('Resource URL','url',item?.url||'','url',true,'placeholder="https://"')+textareaField('Description','description',item?.description)+field('Author / source','author_or_source',item?.author_or_source||'')+field('Tags (comma separated)','tags',(item?.tags||[]).join(', '))+`<label>Publication status<select name="publication_status"><option value="draft" ${!item||item.publication_status==='draft'?'selected':''}>Draft</option><option value="published" ${item?.publication_status==='published'?'selected':''}>Published</option><option value="archived" ${item?.publication_status==='archived'?'selected':''}>Archived</option></select></label>`+field('Sort order','sort_order',item?.sort_order??0,'number');
    openEditor(item?'Edit resource':'Add resource',f,item,async v=>{
      if(!v.topic_ids.length)throw new Error('Select at least one topic for this resource.');
      const payload={subject_id:v.subject_id,title:v.title.trim(),resource_type:v.resource_type,url:v.url.trim(),description:v.description||null,author_or_source:v.author_or_source||null,tags:v.tags.split(',').map(x=>x.trim()).filter(Boolean),publication_status:v.publication_status,sort_order:Number(v.sort_order)||0};
      let resourceId;
      if(item){await upsert('resources',payload,item);resourceId=item.id;}
      else {const {data,error}=await supabaseClient.from('resources').insert(payload).select('id').single();if(error)throw error;resourceId=data.id;}
      const existing=topicResourceLinks.filter(x=>x.resource_id===resourceId).map(x=>x.topic_id);
      const addIds=v.topic_ids.filter(id=>!existing.includes(id));
      const removeIds=existing.filter(id=>!v.topic_ids.includes(id));
      if(addIds.length){const {error}=await supabaseClient.from('topic_resources').insert(addIds.map(topic_id=>({topic_id,resource_id:resourceId})));if(error)throw error;}
      if(removeIds.length){const {error}=await supabaseClient.from('topic_resources').delete().eq('resource_id',resourceId).in('topic_id',removeIds);if(error)throw error;}
    });
    $('#resource-subject').value=selectedSubject;
    $('#resource-section').value=selectedSection;
    resourceTopicChoices(selectedSection,linkedIds);
    $('#resource-subject').addEventListener('change',()=>{
      const sid=$('#resource-subject').value;
      $('#resource-section').innerHTML=options(sections.filter(s=>s.subject_id===sid),s=>s.id,s=>s.name,'Select section');
      resourceTopicChoices('',[]);
    });
    $('#resource-section').addEventListener('change',()=>resourceTopicChoices($('#resource-section').value,[]));
  }
  function deleteSubject(x){remove('subjects',x,x.name).then(loadAll);}
  function deleteSection(x){remove('sections',x,x.name).then(loadAll);}
  function deleteTopic(x){remove('topics',x,x.name).then(loadAll);}
  function deleteResource(x){remove('resources',x,x.title).then(loadAll);}
  function bind(){
    $('#config-form').addEventListener('submit',connect);$('#login-form').addEventListener('submit',login);$('#signout-btn').addEventListener('click',signout);
    $('#change-config').addEventListener('click',()=>{localStorage.removeItem(configKey);setupUI();});
    $('#close-dialog').addEventListener('click',closeEditor);$('#cancel-dialog').addEventListener('click',closeEditor);$('#editor-form').addEventListener('submit',saveEditor);
    document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>tab(b.dataset.tab)));
    $('#add-subject').addEventListener('click',()=>openSubject(null));$('#add-section').addEventListener('click',()=>openSection(null));$('#add-topic').addEventListener('click',()=>openTopic(null));$('#add-resource').addEventListener('click',()=>openResource(null));
    ['subject-year-filter','section-subject-filter','resource-subject-filter','resource-status-filter'].forEach(id=>$('#'+id).addEventListener('change',renderAll));
    $('#topic-subject-filter').addEventListener('change',()=>{refreshTopicSections();renderAll();});$('#topic-section-filter').addEventListener('change',renderAll);
  }
  document.addEventListener('DOMContentLoaded',()=>{bind();boot().catch(e=>{hide('#app-panel');show('#login-panel');msg('#login-message',e.message,'error');});});
})();
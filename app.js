(() => {
  'use strict';
  const P=window.Planner, $=id=>document.getElementById(id), form=$('task-form');
  const now=new Date();
  let month=new Date(now.getFullYear(),now.getMonth(),1,12), tasks=[], view='calendar';
  let lastStored=null, storageBlocked=false, storageFailed=false, undoTasks=null, toastTimer, pendingConfirm=null, editingId=null;
  const clone=value=>JSON.parse(JSON.stringify(value));
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const statusClass=status=>({'On track':'on-track','At risk':'at-risk','Off track':'off-track','Done':'done'}[status]);
  const field=name=>form.elements.namedItem(name);
  const initials=name=>name==='Unassigned'?'—':name.split(' ').map(x=>x[0]).join('');
  const dateLabel=value=>P.parseDate(value).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const longDate=value=>P.parseDate(value)?.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) || value;
  const avatar=name=>`<span class="avatar color-${Math.max(0,P.TEAM.indexOf(name))}" aria-hidden="true">${esc(initials(name))}</span>`;
  const badge=task=>`<span class="status-tag ${statusClass(task.status)}"><i class="dot"></i>${task.status}</span>`;
  function warning(message) { $('storage-warning').textContent=message; $('storage-warning').hidden=!message; }
  function saveIndicator() { $('storage-indicator').textContent=storageBlocked?'Saved data needs attention':storageFailed?'Session only · not saved':'Saved in this browser'; }
  function load() {
    try {
      lastStored=localStorage.getItem(P.KEY);
      if(lastStored!==null) tasks=P.decode(lastStored);
      else { tasks=P.seed(now); localStorage.setItem(P.KEY,P.encode(tasks)); lastStored=P.encode(tasks); }
    } catch(error) {
      tasks=P.seed(now);
      if(lastStored!==null) { storageBlocked=true; warning('The saved planner could not be read. Sample tasks are shown without overwriting it. Use “Restore sample tasks” to replace the unreadable data.'); }
      else {storageFailed=true;warning('Browser storage is unavailable. You can try the demo, but changes will be lost when this page closes or reloads.');}
    }
    saveIndicator();
  }
  function commit(next, {force=false}={}) {
    if(storageBlocked && !force) {notify('Saved data needs attention. Restore sample tasks to continue.');return false;}
    try {
      const current=localStorage.getItem(P.KEY);
      if(!force && !storageFailed && current!==lastStored) {
        tasks=current===null?P.seed():P.decode(current); lastStored=current;
        render(); notify('Another tab changed the schedule. Reopen this task to edit the latest version.'); return false;
      }
      const raw=P.encode(next);localStorage.setItem(P.KEY,raw);lastStored=raw;
      storageFailed=false;storageBlocked=false;warning('');
    } catch(error) {
      storageFailed=true;warning('These changes are available for this session only. Browser storage is full or unavailable; reloading may lose them.');
    }
    tasks=next;saveIndicator();render();return true;
  }
  function notify(message,undo=null) {
    clearTimeout(toastTimer);undoTasks=undo;
    $('toast-message').textContent=message;$('toast').hidden=false;$('undo').hidden=!undo;
    if(!undo) toastTimer=setTimeout(()=>$('toast').hidden=true,5500);
  }
  function confirmAction(title,description,label,action) {
    $('confirm-heading').textContent=title;$('confirm-description').textContent=description;$('confirm-accept').textContent=label;
    pendingConfirm=action;$('confirm-dialog').showModal();$('confirm-cancel').focus();
  }
  function filters(){return {year:month.getFullYear(),month:month.getMonth(),search:$('search').value,assignee:$('assignee-filter').value,status:$('status-filter').value,sort:$('sort').value};}
  function render() {
    const all=tasks.filter(t=>P.inMonth(t,month.getFullYear(),month.getMonth())), visible=P.filter(tasks,filters());
    const label=month.toLocaleDateString('en-GB',{month:'long',year:'numeric'}), done=all.filter(t=>t.progress==='Completed').length;
    $('month-label').textContent=label;$('stat-month').textContent=label;$('stat-total').textContent=all.length;
    $('stat-progress').textContent=all.filter(t=>t.progress==='In progress').length;
    $('stat-attention').textContent=all.filter(t=>t.progress!=='Completed' && (t.progress==='Blocked'||t.status==='At risk'||t.status==='Off track')).length;
    $('stat-done').textContent=done;$('stat-completion').textContent=all.length?`${Math.round(done/all.length*100)}% of this month’s tasks`:'Ready for the next step';
    $('nav-count').textContent=tasks.length;$('result-count').textContent=`${visible.length} of ${all.length} tasks in ${label}`;
    $('clear-filters').hidden=!($('search').value||$('assignee-filter').value||$('status-filter').value);
    $('previous-month').disabled=month.getFullYear()===1900 && month.getMonth()===0;
    $('next-month').disabled=month.getFullYear()===9999 && month.getMonth()===11;
    $('calendar-container').hidden=view!=='calendar';$('list-container').hidden=view!=='list';
    $('calendar-view').setAttribute('aria-pressed',String(view==='calendar'));$('list-view').setAttribute('aria-pressed',String(view==='list'));
    $('calendar-hint').hidden=view!=='calendar';$('sort-wrap').hidden=view!=='list';$('empty-state').hidden=visible.length>0;
    $('calendar').innerHTML=P.calendarDays(month.getFullYear(),month.getMonth()).map(date=>{
      const day=P.iso(date), items=visible.filter(t=>t.start<=day&&t.due>=day).sort((a,b)=>a.priority-b.priority), outside=date.getMonth()!==month.getMonth();
      return `<div class="day ${outside?'outside':''} ${date.getDay()===0||date.getDay()===6?'weekend':''} ${day===P.iso(new Date())?'today':''}"><button class="day-number" data-date="${day}" aria-label="Add task on ${longDate(day)}" ${day===P.iso(new Date())?'aria-current="date"':''}>${date.getDate()}</button>${items.slice(0,3).map(t=>`<button class="task-chip ${statusClass(t.status)}" data-edit="${esc(t.id)}" title="${esc(t.title)} · ${t.status} · ${esc(t.assignee)}" aria-label="Edit ${esc(t.title)}, ${t.status}, ${longDate(day)}"><strong>${esc(t.title)}</strong><span class="chip-meta"><span>${esc(t.assignee.split(' ')[0])}</span><span>P${t.priority}${t.due===day?' · Due':''}</span></span></button>`).join('')}${items.length>3?`<button class="more-tasks" data-show-list="true">+${items.length-3} more · view list</button>`:''}</div>`;
    }).join('');
    $('task-list').innerHTML=visible.map(t=>`<tr><td><button class="task-title" data-edit="${esc(t.id)}">${esc(t.title)}</button><span class="project-label">${esc(t.project)}</span></td><td><time datetime="${t.start}">${dateLabel(t.start)}</time> – <time datetime="${t.due}">${dateLabel(t.due)}</time></td><td><div class="assignee-cell">${avatar(t.assignee)}${esc(t.assignee)}</div></td><td><span class="priority ${t.priority<=2?'high':''}">P${t.priority}</span></td><td>${t.progress}</td><td>${badge(t)}</td></tr>`).join('');
    $('team-roster').innerHTML=P.TEAM.map(name=>`<div class="person">${avatar(name)}<span>${name}</span><small>${tasks.filter(t=>t.assignee===name&&t.progress!=='Completed').length}</small></div>`).join('');
    const upcoming=tasks.filter(t=>t.progress!=='Completed' && t.due>=P.iso(new Date())).sort((a,b)=>a.start.localeCompare(b.start)||a.priority-b.priority).slice(0,3);
    $('upcoming').innerHTML=upcoming.length?upcoming.map(t=>{
      const d=P.parseDate(t.start);
      return `<button class="upcoming-card" data-edit="${esc(t.id)}" aria-label="Edit upcoming task ${esc(t.title)}"><span class="date-tile">${d.toLocaleDateString('en-GB',{month:'short'})}<strong>${d.getDate()}</strong></span><span class="upcoming-body"><strong>${esc(t.title)}</strong><small>${esc(t.project)} · Due ${dateLabel(t.due)}</small><span class="upcoming-meta">${badge(t)}<span class="assignee-cell" title="${esc(t.assignee)}">${avatar(t.assignee)}</span></span></span></button>`;
    }).join(''):'<p class="subtitle">All clear for now. Add a task to plan your next build.</p>';
  }
  function openEditor(id=null,date=null) {
    const task=id?tasks.find(t=>t.id===id):null;
    if(date&&!P.parseDate(date)){notify('Choose a date between 1900 and 9999.');return;}
    if(id&&!task){notify('This task no longer exists.');return;}
    editingId=id;
    const defaultDate=date || (month.getFullYear()===now.getFullYear()&&month.getMonth()===now.getMonth()?P.iso(new Date()):P.iso(month));
    const values=task||{id:'',title:'',project:'',assignee:'Unassigned',start:defaultDate,due:defaultDate,priority:5,progress:'Not started',status:'On track',notes:''};
    form.reset();for(const [key,value] of Object.entries(values)) if(field(key)) field(key).value=value;
    $('editor-heading').textContent=task?'Edit task':'Add a task';$('delete-task').hidden=!task;$('form-error').textContent='';
    $('task-dialog').showModal();field('title').focus();
  }
  function closeEditor(){$('task-dialog').close();editingId=null;}
  function syncCompletion(changed) {
    if(changed==='progress') {if(field('progress').value==='Completed')field('status').value='Done';else if(field('status').value==='Done')field('status').value='On track';}
    else {if(field('status').value==='Done')field('progress').value='Completed';else if(field('progress').value==='Completed')field('progress').value='Not started';}
  }
  $('assignee-filter').innerHTML+=[...P.TEAM,'Unassigned'].map(name=>`<option>${name}</option>`).join('');
  field('assignee').innerHTML=['Unassigned',...P.TEAM].map(name=>`<option>${name}</option>`).join('');
  field('priority').innerHTML=Array.from({length:10},(_,i)=>`<option value="${i+1}">${i+1}${i===0?' · Highest':i===9?' · Lowest':''}</option>`).join('');
  for(const id of ['new-task','empty-add']) $(id).addEventListener('click',()=>openEditor());
  for(const id of ['close-editor','cancel-editor']) $(id).addEventListener('click',closeEditor);
  document.addEventListener('click',event=>{
    const edit=event.target.closest('[data-edit]'), date=event.target.closest('[data-date]');
    if(edit)openEditor(edit.dataset.edit);else if(date)openEditor(null,date.dataset.date);else if(event.target.closest('[data-show-list]')) {view='list';render();}
  });
  for(const name of ['progress','status']) field(name).addEventListener('change',()=>syncCompletion(name));
  field('start').addEventListener('change',()=>{if(field('due').value<field('start').value)field('due').value=field('start').value;});
  form.addEventListener('submit',event=>{
    event.preventDefault();
    try {
      if(!editingId&&tasks.length>=2000)throw new Error('This tiny demo supports up to 2,000 tasks. Remove a task before adding another.');
      const value=Object.fromEntries(new FormData(form));value.id=editingId || (crypto.randomUUID?crypto.randomUUID():`task-${Date.now()}-${Math.random().toString(36).slice(2)}`);
      const task=P.normalize(value);
      if(editingId&&!tasks.some(t=>t.id===editingId))throw new Error('This task was removed in another tab. Close the editor and create a new task.');
      const next=editingId?tasks.map(t=>t.id===editingId?task:t):[...tasks,task];
      if(!commit(next))return;
      const savedDate=P.parseDate(task.start);month=new Date(savedDate.getFullYear(),savedDate.getMonth(),1,12);
      $('search').value='';$('assignee-filter').value='';$('status-filter').value='';render();closeEditor();
      notify(storageFailed?'Task updated for this session; browser storage is unavailable.':'Task saved in this browser.');
    } catch(error){$('form-error').textContent=error.message;}
  });
  $('delete-task').addEventListener('click',()=>{
    const id=editingId;
    confirmAction('Delete this task?','This removes the task from this browser only. You can undo it using the notification.','Delete task',()=>{
      const previous=clone(tasks);if(commit(tasks.filter(t=>t.id!==id))){closeEditor();notify('Task deleted.',previous);}
    });
  });
  $('reset-demo').addEventListener('click',()=>confirmAction('Restore sample tasks?','This replaces your local schedule with 12 fictional tasks in the current month. You can undo this while the notification is visible.','Restore samples',()=>{
    const previous=clone(tasks);if(commit(P.seed(),{force:true})){const today=new Date();month=new Date(today.getFullYear(),today.getMonth(),1,12);$('search').value='';$('assignee-filter').value='';$('status-filter').value='';render();notify('Sample tasks restored.',previous);}
  }));
  $('reset-about').addEventListener('click',()=>{$('about-dialog').close();$('reset-demo').click();});
  $('confirm-cancel').addEventListener('click',()=>{$('confirm-dialog').close();pendingConfirm=null;});
  $('confirm-accept').addEventListener('click',()=>{const action=pendingConfirm;pendingConfirm=null;$('confirm-dialog').close();if(action)action();});
  $('confirm-dialog').addEventListener('cancel',()=>pendingConfirm=null);
  $('undo').addEventListener('click',()=>{if(undoTasks){const previous=undoTasks;if(commit(previous))notify('Change undone.');}});
  $('dismiss-toast').addEventListener('click',()=>{$('toast').hidden=true;undoTasks=null;});
  for(const name of ['calendar','list']) $(`${name}-view`).addEventListener('click',()=>{view=name;render();});
  for(const [id,offset] of [['previous-month',-1],['next-month',1]]) $(id).addEventListener('click',()=>{month=new Date(month.getFullYear(),month.getMonth()+offset,1,12);render();});
  $('today').addEventListener('click',()=>{const today=new Date();month=new Date(today.getFullYear(),today.getMonth(),1,12);render();});
  $('search').addEventListener('input',render);
  for(const id of ['assignee-filter','status-filter','sort']) $(id).addEventListener('change',render);
  $('clear-filters').addEventListener('click',()=>{$('search').value='';$('assignee-filter').value='';$('status-filter').value='';render();});
  $('about-demo').addEventListener('click',()=>$('about-dialog').showModal());$('close-about').addEventListener('click',()=>$('about-dialog').close());
  window.addEventListener('storage',event=>{
    if(event.key!==P.KEY && event.key!==null)return;
    // Keep the editor's snapshot until save, so an edit cannot silently overwrite another tab.
    if($('task-dialog').open){notify('The schedule changed in another tab. Close and reopen this editor before saving.');return;}
    try {lastStored=localStorage.getItem(P.KEY);tasks=lastStored===null?P.seed():P.decode(lastStored);storageBlocked=false;storageFailed=false;warning('');render();saveIndicator();notify('Schedule updated from another tab in this browser.');}
    catch(error){storageBlocked=true;warning('Saved data changed and could not be read. Restore sample tasks to continue.');saveIndicator();}
  });
  $('task-dialog').addEventListener('close',()=>{
    if(storageFailed||storageBlocked)return;
    try {const current=localStorage.getItem(P.KEY);if(current!==lastStored){tasks=current===null?P.seed():P.decode(current);lastStored=current;render();}}
    catch(error){storageBlocked=true;warning('Saved data could not be read. Restore sample tasks to continue.');saveIndicator();}
  });
  load();render();
})();

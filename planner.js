(function (root) {
  'use strict';
  const TEAM = ['Alex Morgan', 'Sam Rivera', 'Jamie Park', 'Taylor Reed'];
  const PROGRESS = ['Not started', 'In progress', 'Blocked', 'Completed'];
  const STATUSES = ['On track', 'At risk', 'Off track', 'Done'];
  const KEY = 'npg-fictional-build-planner-v1';
  function iso(date) {
    return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  }
  function parseDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [y,m,d] = value.split('-').map(Number);
    if(y<1900 || y>9999) return null;
    const result = new Date(y,m-1,d,12);
    return iso(result) === value ? result : null;
  }
  function normalize(task) {
    if (!task || typeof task !== 'object') throw new Error('Invalid task data.');
    const clean = {};
    for (const [key,max] of [['id',80],['title',90],['project',40],['notes',1200]]) {
      if(typeof task[key] !== 'string' || task[key].length>max) throw new Error(`Please check the ${key} field.`);
      clean[key] = task[key].trim();
      if(key!=='notes' && !clean[key]) throw new Error(`Please enter a ${key === 'title' ? 'task name' : key}.`);
    }
    if(!parseDate(task.start) || !parseDate(task.due)) throw new Error('Please enter valid start and due dates.');
    if(task.due < task.start) throw new Error('Due date must be on or after the start date.');
    if(!TEAM.includes(task.assignee) && task.assignee!=='Unassigned') throw new Error('Please choose an assignee.');
    const priority = Number(task.priority);
    if(!Number.isInteger(priority) || priority<1 || priority>10) throw new Error('Priority must be between 1 and 10.');
    if(!PROGRESS.includes(task.progress) || !STATUSES.includes(task.status)) throw new Error('Please choose a valid progress and status.');
    return {...clean, start:task.start, due:task.due, assignee:task.assignee, priority, progress:task.progress, status:task.status};
  }
  function decode(raw) {
    const value = JSON.parse(raw);
    if(value.version!==1 || !Array.isArray(value.tasks) || value.tasks.length>2000) throw new Error('Saved data is not a supported planner file.');
    const tasks = value.tasks.map(normalize);
    if(new Set(tasks.map(t=>t.id)).size !== tasks.length) throw new Error('Saved data contains duplicate tasks.');
    return tasks;
  }
  function encode(tasks) {return JSON.stringify({version:1,tasks:tasks.map(normalize)});}
  function seed(now=new Date()) {
    const d = day=>iso(new Date(now.getFullYear(), now.getMonth(), day,12));
    const samples = [
      ['Aurora concept review','Project Aurora',1,1,0,2,'Completed','Done','Review the fictional enclosure concept and note three design goals.'],
      ['Orbit sample kit prep','Project Orbit',2,3,1,3,'In progress','On track','Prepare a mock sample kit with placeholder labels.'],
      ['Aurora enclosure fit check','Project Aurora',4,5,2,1,'In progress','On track','Check a fictional housing against a paper scale model.'],
      ['Lumen fixture mock-up','Project Lumen',7,9,3,2,'Blocked','Off track','Waiting for an imaginary fixture insert. No real supplier or part information.'],
      ['Orbit assembly trial','Project Orbit',9,11,0,4,'Not started','On track','Run a sample assembly exercise and collect fictional observations.'],
      ['Aurora finish samples','Project Aurora',11,12,1,5,'Not started','At risk','Compare three made-up colour and texture options.'],
      ['Lumen first build','Project Lumen',14,16,2,1,'Not started','On track','Assemble the fictional first prototype for a concept demonstration.'],
      ['Orbit bench review','Project Orbit',16,17,3,3,'Not started','On track','Walk through the imaginary test checklist.'],
      ['Aurora pilot assembly','Project Aurora',18,19,0,2,'Not started','At risk','Explore a small fictional pilot run; dates are illustrative.'],
      ['Lumen usability session','Project Lumen',21,22,1,6,'Not started','On track','Capture feedback from fictional participants.'],
      ['Orbit packaging mock-up','Project Orbit',23,24,2,7,'Not started','On track','Try a paper packaging concept with sample-only dimensions.'],
      ['Build retrospective','Studio planning',28,28,3,8,'Not started','On track','Review the sample month and plan the next fictional iteration.']
    ];
    return samples.map((s,i)=>normalize({id:`sample-${i+1}`,title:s[0],project:s[1],start:d(s[2]),due:d(s[3]),assignee:TEAM[s[4]],priority:s[5],progress:s[6],status:s[7],notes:s[8]}));
  }
  function inMonth(task,year,month) {
    const start=iso(new Date(year,month,1,12)), end=iso(new Date(year,month+1,0,12));
    return task.start<=end && task.due>=start;
  }
  function filter(tasks,{year,month,search='',assignee='',status='',sort='start'}) {
    const query=search.trim().toLowerCase();
    const result=tasks.filter(t=>inMonth(t,year,month) && (!assignee || t.assignee===assignee) && (!status || t.status===status) && (!query || [t.title,t.project,t.assignee,t.notes].join(' ').toLowerCase().includes(query)));
    const compare = sort==='priority' ? (a,b)=>a.priority-b.priority : sort==='title' ? (a,b)=>a.title.localeCompare(b.title) : (a,b)=>a[sort==='due'?'due':'start'].localeCompare(b[sort==='due'?'due':'start']);
    return result.sort((a,b)=>compare(a,b) || a.priority-b.priority || a.title.localeCompare(b.title));
  }
  function calendarDays(year,month) {
    const first = new Date(year,month,1,12), offset=(first.getDay()+6)%7;
    const count=Math.ceil((offset+new Date(year,month+1,0,12).getDate())/7)*7;
    return Array.from({length:count},(_,i)=>new Date(year,month,1-offset+i,12));
  }
  const api={TEAM,PROGRESS,STATUSES,KEY,iso,parseDate,normalize,decode,encode,seed,inMonth,filter,calendarDays};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  else root.Planner=api;
})(typeof window==='undefined'?globalThis:window);


const STORAGE_KEY = 'schedulingData_v1';

let data = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || {professionals:[],appointments:[]};

let selectedProId = null;
let selectedSlot = null; 

const proListEl = document.getElementById('proList');
const addProBtn = document.getElementById('addPro');
const bookBtn = document.getElementById('bookBtn');
const slotRow = document.getElementById('slotRow');
const appointmentsEl = document.getElementById('appointments');
const selectedProMeta = document.getElementById('selectedProMeta');
const rightTitle = document.getElementById('rightTitle');
const viewDate = document.getElementById('viewDate');
const dateInput = document.getElementById('date');
const searchInput = document.getElementById('search');
const exportBtn = document.getElementById('exportBtn');
const resetData = document.getElementById('resetData');
const clearBtn = document.getElementById('clearBtn');

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);

function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(data));}

function timeToMinutes(t){const [hh,mm]=t.split(':').map(Number);return hh*60+mm}
function minutesToTime(m){const hh=String(Math.floor(m/60)).padStart(2,'0');const mm=String(m%60).padStart(2,'0');return hh+':'+mm}

function generateSlots(start, end, interval){
  const s = timeToMinutes(start); const e = timeToMinutes(end);
  const arr=[]; for(let t=s;t+interval<=e;t+=interval) arr.push(minutesToTime(t));
  return arr;
}

function renderProList(){
  proListEl.innerHTML='';
  if(data.professionals.length===0){proListEl.innerHTML='<div class="muted">Nenhum profissional cadastrado.</div>';return}
  data.professionals.forEach(p=>{
    const div=document.createElement('div');div.className='pro-item';
    div.innerHTML=`<div><strong>${p.name}</strong><div class="small">${p.specialty}</div></div>`;
    const btns=document.createElement('div');
    const sel=document.createElement('button');sel.textContent='Selecionar';sel.style.background='#e0e7ff';sel.style.color='#1e3a8a';sel.onclick=()=>{selectedProId=p.id;selectedSlot=null;renderSelectedPro();renderSlots();renderAppointments();}
    const del=document.createElement('button');del.textContent='Remover';del.style.background='#fff1f2';del.style.color='#991b1b';del.onclick=()=>{if(confirm('Remover profissional e todos os agendamentos relacionados?')){data.professionals=data.professionals.filter(x=>x.id!==p.id);data.appointments=data.appointments.filter(a=>a.proId!==p.id);save();if(selectedProId===p.id)selectedProId=null;renderAll();}}
    btns.appendChild(sel);btns.appendChild(del);div.appendChild(btns);proListEl.appendChild(div);
  });
}

function renderSelectedPro(){
  const p = data.professionals.find(x=>x.id===selectedProId);
  if(!p){selectedProMeta.textContent='Nenhum profissional selecionado';rightTitle.textContent='Agenda';return}
  selectedProMeta.textContent = `${p.name} — ${p.specialty} • intervalo ${p.interval}min • ${p.workStart}–${p.workEnd}`;
  rightTitle.textContent = `Agenda — ${p.name}`;
}

function renderSlots(){
  slotRow.innerHTML=''; selectedSlot=null;
  const p = data.professionals.find(x=>x.id===selectedProId);
  const date = dateInput.value;
  if(!p){slotRow.innerHTML='<div class="muted">Selecione um profissional à esquerda.</div>';return}
  if(!date){slotRow.innerHTML='<div class="muted">Selecione uma data.</div>';return}
  const slots = generateSlots(p.workStart,p.workEnd,Number(p.interval));
  const takenForDate = data.appointments.filter(a=>a.proId===p.id && a.date===date).map(a=>a.time);
  const container=document.createElement('div');container.className='slots';
  slots.forEach(s=>{
    const btn=document.createElement('button');btn.className='slot';btn.textContent=s;
    if(takenForDate.includes(s)){btn.classList.add('taken');btn.disabled=true}
    btn.onclick=()=>{document.querySelectorAll('.slot').forEach(x=>x.classList.remove('selected'));btn.classList.add('selected');selectedSlot=s}
    container.appendChild(btn);
  });
  slotRow.appendChild(container);
}

function renderAppointments(){
  appointmentsEl.innerHTML='';
  const filterDate = viewDate.value || null;
  const query = searchInput.value.trim().toLowerCase();
  let list = data.appointments.slice().sort((a,b)=> a.date===b.date? a.time.localeCompare(b.time) : a.date.localeCompare(b.date));
  if(selectedProId) list = list.filter(x=>x.proId===selectedProId);
  if(filterDate) list = list.filter(x=>x.date===filterDate);
  if(query){list = list.filter(a=>{const p = data.professionals.find(pr=>pr.id===a.proId); return a.client.toLowerCase().includes(query) || a.note.toLowerCase().includes(query) || (p && p.specialty.toLowerCase().includes(query)) || (p && p.name.toLowerCase().includes(query))})}
  if(list.length===0){appointmentsEl.innerHTML='<div class="muted">Nenhum compromisso encontrado.</div>';return}
  list.forEach(a=>{
    const p = data.professionals.find(pr=>pr.id===a.proId) || {name:'--',specialty:'--'};
    const div=document.createElement('div');div.className='appt';
    div.innerHTML=`<div>
      <strong>${a.client}</strong>
      <div class="small">${a.date} • ${a.time} — ${p.name} (${p.specialty})</div>
      <div class="small">${a.note||''}</div>
    </div>`;
    const actions=document.createElement('div');actions.className='actions';
    const cancel=document.createElement('button');cancel.textContent='Cancelar';cancel.style.background='#fee2e2';cancel.style.color='#991b1b';cancel.onclick=()=>{if(confirm('Cancelar esse agendamento?')){data.appointments=data.appointments.filter(x=>x.id!==a.id);save();renderSlots();renderAppointments();}}
    const edit=document.createElement('button');edit.textContent='Editar';edit.style.background='#fff7ed';edit.style.color='#92400e';edit.onclick=()=>{ // preenche form para edição (simples)
      selectedProId=a.proId;renderSelectedPro();dateInput.value=a.date;document.getElementById('clientName').value=a.client;document.getElementById('note').value=a.note;renderSlots();setTimeout(()=>{document.querySelectorAll('.slot').forEach(s=>{if(s.textContent===a.time){s.click();}})},60);
      data.appointments = data.appointments.filter(x=>x.id!==a.id);save();renderAppointments();
    }
    actions.appendChild(edit);actions.appendChild(cancel);div.appendChild(actions);appointmentsEl.appendChild(div);
  });
}

addProBtn.onclick=()=>{
  const name=document.getElementById('proName').value.trim();
  const specialty=document.getElementById('proSpecialty').value.trim();
  const interval=document.getElementById('slotInterval').value;
  const workStart=document.getElementById('workStart').value;
  const workEnd=document.getElementById('workEnd').value;
  if(!name||!specialty){alert('Preencha nome e especialidade');return}
  if(timeToMinutes(workEnd)<=timeToMinutes(workStart)){alert('Horário final deve ser depois do início');return}
  const pro={id:uid(),name,specialty,interval: Number(interval),workStart,workEnd};
  data.professionals.push(pro);save();renderAll();
  document.getElementById('proName').value='';document.getElementById('proSpecialty').value='';
}

bookBtn.onclick=()=>{
  const client=document.getElementById('clientName').value.trim();
  const date=document.getElementById('date').value;
  const note=document.getElementById('note').value.trim();
  if(!selectedProId){alert('Selecione um profissional');return}
  if(!date){alert('Escolha uma data');return}
  if(!client){alert('Preencha o nome do paciente');return}
  if(!selectedSlot){alert('Escolha um horário clicando em um dos horários disponíveis');return}
  const exists = data.appointments.some(a=>a.proId===selectedProId && a.date===date && a.time===selectedSlot);
  if(exists){alert('Horário já ocupado');renderSlots();return}
  const appt={id:uid(),proId:selectedProId,date,time:selectedSlot,client,note,createdAt:new Date().toISOString()};
  data.appointments.push(appt);save();
  alert('Agendamento realizado: '+date+' '+selectedSlot);
  document.getElementById('clientName').value='';document.getElementById('note').value='';selectedSlot=null;renderAll();
}

exportBtn.onclick=()=>{
  if(data.appointments.length===0){alert('Sem agendamentos para exportar');return}
  const header=['id,profissional,especialidade,data,horario,paciente,nota,criadoEm'];
  const rows = data.appointments.map(a=>{
    const p=data.professionals.find(pr=>pr.id===a.proId) || {name:'--',specialty:'--'};
    return `${a.id},"${p.name}","${p.specialty}",${a.date},${a.time},"${a.client}","${(a.note||'').replace(/\"/g,'"')}",${a.createdAt}`;
  });
  const csv = header.concat(rows).join('\n');
  const blob = new Blob([csv],{type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');a.href=url;a.download='agendamentos.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}

resetData.onclick=()=>{if(confirm('Apagar todos os dados? Isso não pode ser desfeito.')){localStorage.removeItem(STORAGE_KEY);data={professionals:[],appointments:[]};selectedProId=null;renderAll();}}

clearBtn.onclick=()=>{document.getElementById('clientName').value='';document.getElementById('note').value='';dateInput.value='';slotRow.innerHTML='';selectedSlot=null;}

dateInput.onchange = ()=> renderSlots();
viewDate.onchange = ()=> renderAppointments();
searchInput.oninput = ()=> renderAppointments();

function renderAll(){renderProList();renderSelectedPro();renderSlots();renderAppointments();}

if(data.professionals.length===0){
  data.professionals.push({id:uid(),name:'Dra. Ana Pereira',specialty:'Psicologia',workStart:'09:00',workEnd:'17:00',interval:30});
  data.professionals.push({id:uid(),name:'Dr. Carlos Souza',specialty:'Clínico Geral',workStart:'08:00',workEnd:'12:00',interval:20});
  save();
}

renderAll();


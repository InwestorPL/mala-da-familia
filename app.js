import {firebaseConfig} from './config.js';
import {GRUPOS,grupoDe,iconeDe} from './icones.js';

// As listas NÃO ficam no código: vêm do Firebase (protegidas por login) e ficam guardadas no aparelho para uso offline.
// Formato de cada lista: linhas "Nome | regra | contexto | observação", e "# Categoria" para separar grupos.
let LISTAS=null,PERFIS=[],ITENS=[];
function montar(L){
  LISTAS=L;PERFIS=(L?.perfis||[]).map(p=>({id:p.id,nome:p.nome}));ITENS=[];const seen={};
  (L?.perfis||[]).forEach((pf,pi)=>{let cat='';String(pf.txt||'').split('\n').forEach((raw,li)=>{const l=raw.trim();if(!l)return;if(l[0]==='#'){cat=l.slice(1).trim();return}
    const [nome,regra='',ctx='',nota='']=l.split('|').map(s=>s.trim());if(!nome)return;
    let id=(pf.id+'-'+nome).normalize('NFD').replace(/[^\w-]+/g,'').toLowerCase().slice(0,60);while(seen[id])id+='x';seen[id]=1;
    const g=grupoDe(cat,nome);ITENS.push({p:pf.id,cat,nome,regra:regra||'fixo',ctx,nota,id,g,ico:iconeDe(nome,g),pi,li})})});
}
try{montar(JSON.parse(localStorage.getItem('mala-listas')||'null'))}catch(e){}
function guardarListas(){try{localStorage.setItem('mala-listas',JSON.stringify(LISTAS))}catch(e){}}
const CTX=[['praia','Praia / piscina'],['frio','Frio'],['aviao','Avião'],['carro','Carro'],['intl','Internacional'],['lavar','Tem máquina de lavar']];
const REGRA={dia:d=>d,dobro:d=>d*2,margem:d=>Math.ceil(d*1.5),limite:d=>Math.min(3,Math.max(1,Math.ceil(d/2))),fralda:d=>d*8,fixo:()=>1,tarefa:()=>0};
const POR_DIA={dia:1,dobro:2,margem:1.5,fralda:8};
// Regra "xN" = N por dia (ex.: x6, x2.5). Criada quando você ajusta o "por dia" de um item.
const porDia=r=>POR_DIA[r]??(/^x\d+(\.\d+)?$/.test(r)?+r.slice(1):null);
const fmtN=n=>String(n).replace('.',',');
const REGRA_TXT={limite:'1 a cada 2 dias, máx. 3'};
const regraTxt=r=>{const pd=porDia(r);return pd!=null?fmtN(pd)+' por dia':REGRA_TXT[r]};
const ROUPA=new Set(['dia','dobro','margem','limite']);

let S={dias:5,ctx:{},m:{},c:{},o:{},na:{}};
let tab='todos',ed=null,remote=null,fech={},addG=null,delC=null,renC=null,busca='';
const norm=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const CTX_NOME={praia:'praia / piscina',frio:'frio',aviao:'avião',carro:'carro',intl:'internacional'};
try{fech=JSON.parse(localStorage.getItem('mala-fech')||'{}')}catch(e){}
const CORES=['#2f8cff','#d6336c','#f08c00','#7a5cff','#868e96','#0ca678'];
const corP=id=>CORES[Math.max(0,PERFIS.findIndex(p=>p.id===id))%CORES.length];
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
try{const l=JSON.parse(localStorage.getItem('mala')||'null');if(l)S=Object.assign(S,l)}catch(e){}

const metade=it=>!!S.ctx.lavar&&(ROUPA.has(it.regra)||(/^x/.test(it.regra)&&it.g==='roupas'));
// Explica a conta mostrada: "1 por dia × 4 dias = 4", e o efeito da máquina de lavar
const conta=it=>{const pd=porDia(it.regra);if(pd==null&&it.regra!=='limite')return regraTxt(it.regra);
  const base=pd!=null?`${fmtN(pd)} por dia × ${S.dias} dia${S.dias===1?'':'s'}`:regraTxt(it.regra);
  return metade(it)?`${base}, metade por ter máquina de lavar`:base};
const auto=it=>{const pd=porDia(it.regra),f=REGRA[it.regra];let q=pd!=null?Math.ceil(S.dias*pd-1e-9):f?f(S.dias):(+it.regra||1);if(S.ctx.lavar&&(ROUPA.has(it.regra)||(/^x/.test(it.regra)&&it.g==='roupas')))q=Math.max(1,Math.ceil(q/2));return q};
const qtd=it=>{const o=S.o&&S.o[it.id];return typeof o==='number'?o:auto(it)};
const visiveis=()=>ITENS.filter(it=>!it.ctx||S.ctx[it.ctx]);
const ativos=()=>visiveis().filter(it=>!S.na?.[it.id]);
const nomeP=id=>(PERFIS.find(p=>p.id===id)||{nome:id}).nome;

function save(patch){
  guardar();
  if(remote)remote.save(patch);
}
function guardar(){try{localStorage.setItem('mala',JSON.stringify(S))}catch(e){}}

function render(){
  if(tab!=='todos'&&tab!=='compras'&&!PERFIS.some(p=>p.id===tab))tab='todos';
  $('vazio').hidden=ITENS.length>0;
  $('dn').textContent=S.dias;
  $('ctxs').innerHTML=CTX.map(([k,n])=>`<button class="ctx" data-k="${k}" aria-pressed="${!!S.ctx[k]}">${n}</button>`).join('');
  const A=ativos(),n=A.length||1,sep=A.filter(i=>S.m[i.id]===1).length,ok=A.filter(i=>S.m[i.id]===2).length;
  $('pb').style.width=(ok/n*100)+'%';$('pa').style.width=(sep/n*100)+'%';
  $('pt').textContent=`${ok} pronto${ok===1?'':'s'} · ${sep} separado${sep===1?'':'s'} · ${A.length} itens`;
  const h=78*ok/n;$('pct').textContent=Math.round(ok/n*100)+'%';
  $('fill').setAttribute('height',h);$('fill').setAttribute('y',96-h);
  const nC=A.filter(i=>S.c[i.id]).length;
  $('tabs').innerHTML=[['todos','Todos'],...PERFIS.map(p=>[p.id,p.nome]),['compras','Compras']].map(([k,t])=>{
    const its=k==='todos'?A:k==='compras'?null:A.filter(i=>i.p===k);
    const sm=its?`${its.filter(i=>S.m[i.id]===2).length}/${its.length}`:nC;
    return `<button class="tab" role="tab" data-t="${k}" aria-selected="${tab===k}">${t}<small>${sm}</small></button>`}).join('');
  if(tab==='compras')return renderShop(A);
  const q=norm(busca.trim());
  $('bres').textContent='';
  if(q){
    const its=ITENS.filter(i=>norm(i.nome+' '+i.nota+' '+i.cat).includes(q));
    $('bres').textContent=its.length?`${its.length} ite${its.length===1?'m':'ns'} encontrado${its.length===1?'':'s'} em todas as listas`:'Nada encontrado';
    $('list').innerHTML=GRUPOS.map(G=>{const a=its.filter(i=>i.g===G.id);if(!a.length)return '';
      return `<section class="grp" style="--gc:${G.cor}"><div class="gh"><span class="gi">${G.ico}</span><span class="gn">${G.nome}</span><span class="gc">${a.length}</span></div>${a.map(i=>row(i,true)).join('')}</section>`}).join('');
    return;
  }
  const V=visiveis(),its=tab==='todos'?V:V.filter(i=>i.p===tab);
  const html=GRUPOS.map(G=>{
    const todos=its.filter(i=>i.g===G.id);if(!todos.length)return '';
    const a=todos.filter(i=>!S.na?.[i.id]),na=todos.filter(i=>S.na?.[i.id]);
    const ok=a.filter(i=>S.m[i.id]===2).length,k=tab+':'+G.id,f=!!fech[k];
    return `<section class="grp${f?' fechado':''}" style="--gc:${G.cor}"><button class="gh" data-g="${k}" aria-expanded="${!f}"><span class="gi">${G.ico}</span><span class="gn">${G.nome}</span><span class="gc">${ok}/${a.length}</span><span class="gb"><i style="width:${a.length?ok/a.length*100:100}%"></i></span><span class="chev">›</span></button>${f?'':a.map(row).join('')+(na.length?`<p class="nah">Não se aplica nesta viagem (${na.length})</p>`+na.map(row).join(''):'')+addForm(G)}</section>`;
  }).join('');
  $('list').innerHTML=html||'<p class="empty">Nenhum item com os filtros atuais.</p>';
}
function row(it,naBusca){
  const fora=it.ctx&&!S.ctx[it.ctx];
  const naI=!!S.na?.[it.id];
  const s=S.m[it.id]||0,task=it.regra==='tarefa',q=qtd(it),man=typeof S.o?.[it.id]==='number';
  const sub=[it.nota?'📝 '+it.nota:'',man?`quantidade ajustada à mão (automático seria ${auto(it)})`:conta(it),fora?'só com '+(CTX_NOME[it.ctx]||it.ctx)+' ligado':''].filter(Boolean).join(' · ');
  const lbl=task?(s===2?'✓ Feito':'A fazer'):['Pendente','Separado','✓ Na mala'][s];
  const qb=task?'<span></span>':`<button class="qty ${q===1&&!man?'one':''}" data-q="${it.id}" aria-label="Ajustar quantidade">${q}×</button>`;
  const del=delC===it.id?'<button class="btn warn" data-del="1">Confirmar exclusão</button><button class="btn" data-del="0">Cancelar</button>':'<button class="btn warn" data-del="?">🗑 Excluir item</button>';
  let edr='';
  if(ed===it.id){
    const pd=porDia(it.regra),cur=REGRAS_OP.some(([v])=>v===it.regra)?it.regra:'custom';
    const sel=`<select class="rg" data-regra aria-label="Regra de quantidade">${REGRAS_OP.map(([v,t])=>`<option value="${v}"${v===cur?' selected':''}>${t}</option>`).join('')}${cur==='custom'?`<option value="${esc(it.regra)}" selected>${fmtN(pd)} por dia (ajustado)</option>`:''}</select>`;
    const obs=`<div class="el obs"><span>Observações</span><textarea id="obs" rows="2" placeholder="Ex.: levar a azul, comprar no aeroporto…">${esc(it.nota)}</textarea><button class="btn" data-obs="1">Salvar observação</button></div>`;
    const mov=busca.trim()?'':`<div class="el"><span>Posição no grupo</span><button class="btn" data-mv="-1" aria-label="Subir">↑ Subir</button><button class="btn" data-mv="1" aria-label="Descer">↓ Descer</button></div>`;
    const ren=renC===it.id?`<div class="el"><input class="rn" id="rnome" value="${esc(it.nome)}" aria-label="Novo nome"><button class="btn" data-ren="1">Salvar</button><button class="btn" data-ren="0">Cancelar</button></div>`:'';
    edr=`<div class="edit">${ren}<div class="el">${renC===it.id?'':'<button class="btn" data-ren="?">✏️ Renomear</button>'}<button class="btn" data-na="1">${naI?'↩ Voltar a usar nesta viagem':'🚫 Não se aplica nesta viagem'}</button></div>`
      +(pd!=null?`<div class="el"><span>Por dia</span><button class="btn" data-pd="-1" aria-label="Menos por dia">−</button><b>${fmtN(pd)}</b><button class="btn" data-pd="1" aria-label="Mais por dia">+</button></div>`:'')
      +(task?'':`<div class="el"><span>Total da viagem</span><button class="btn" data-o="-1" aria-label="Menos">−</button><b>${q}</b><button class="btn" data-o="1" aria-label="Mais">+</button>${man?'<button class="btn" data-o="0">Automático ('+auto(it)+')</button>':''}</div>`)
      +`<div class="el"><span>Regra</span>${sel}</div>${obs}${mov}${del}</div>`;
  }
  const quem=(tab==='todos'||naBusca)?`<span class="pp" style="--pc:${corP(it.p)}">${esc(nomeP(it.p))}</span>`:'';
  if(naI&&ed!==it.id)return `<div class="row na"><span class="ico" aria-hidden="true">${it.ico}</span><div class="nm" data-q="${it.id}" role="button" tabindex="0">${esc(it.nome)}<small>${quem}não se aplica nesta viagem</small></div><span></span><button class="st" data-na-row="${it.id}">↩ Usar</button></div>`;
  return `<div class="row ${s===2?'done':''}${naI?' na':''}"><span class="ico" aria-hidden="true">${it.ico}</span><div class="nm" data-q="${it.id}" role="button" tabindex="0">${esc(it.nome)}${quem||sub?`<small>${quem}${esc(sub)}</small>`:''}</div>${qb}<button class="st" data-i="${it.id}" data-s="${s}">${lbl}</button>${edr}${task?'':`<button class="buy" data-b="${it.id}" aria-pressed="${!!S.c[it.id]}">${S.c[it.id]?'● Falta comprar':'+ Falta comprar'}</button>`}</div>`;
}
const REGRAS_OP=[['fixo','1 unidade'],['dia','1 por dia'],['dobro','2 por dia'],['margem','1,5 por dia'],['limite','1 a cada 2 dias (máx. 3)'],['fralda','8 por dia'],['tarefa','Tarefa (sem quantidade)']];
const CTX_OP=[['','Sempre'],['praia','Só praia / piscina'],['frio','Só frio'],['aviao','Só avião'],['carro','Só carro'],['intl','Só internacional']];
function addForm(G){
  const k=tab+':'+G.id;
  if(addG!==k)return `<button class="add" data-add="${k}">+ Adicionar item</button>`;
  const pes=tab==='todos'?`<select id="ap" aria-label="Pessoa">${PERFIS.map(p=>`<option value="${esc(p.id)}">${esc(p.nome)}</option>`).join('')}</select>`:'';
  return `<form class="addf" data-g="${G.id}"><input id="an" placeholder="Nome do item" autocomplete="off" required>${pes}<select id="ar" aria-label="Quantidade">${REGRAS_OP.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select><select id="ac" aria-label="Quando levar">${CTX_OP.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select><div class="foot" style="margin:0"><button class="btn" type="submit">Adicionar</button><button class="btn" type="button" data-add="">Cancelar</button></div></form>`;
}
function adicionar(gid,pid,nome,regra,ctx){
  const L=structuredClone(LISTAS),pi=L.perfis.findIndex(p=>p.id===pid);if(pi<0)return;
  const pf=L.perfis[pi],lines=String(pf.txt||'').replace(/\n+$/,'').split('\n');
  const linha=[nome,regra==='fixo'?'':regra,ctx].join('|').replace(/\|+$/,'');
  let fim=-1,cat=null;
  lines.forEach((l,i)=>{const t=l.trim();if(t[0]==='#'){cat=t.slice(1).trim();return}if(cat!==null&&grupoDe(cat,nome)===gid)fim=i;});
  if(fim<0){lines.forEach((l,i)=>{const t=l.trim();if(t[0]==='#'&&grupoDe(t.slice(1),nome)===gid&&fim<0)fim=i})}
  if(fim>=0)lines.splice(fim+1,0,linha);
  else lines.push('','# '+GRUPOS.find(g=>g.id===gid).nome,linha);
  pf.txt=lines.join('\n')+'\n';
  salvarListas(L);
}
function alterarRegra(it,regra){
  const L=structuredClone(LISTAS),pf=L.perfis[it.pi];if(!pf)return;
  const lines=String(pf.txt).split('\n');if(lines[it.li]===undefined)return;
  const f=lines[it.li].split('|');while(f.length<2)f.push('');f[1]=regra==='fixo'?'':regra;
  lines[it.li]=f.join('|').replace(/\|+\s*$/,'');pf.txt=lines.join('\n');
  if(S.o?.[it.id]!=null){S.o[it.id]=null;save({o:{[it.id]:null}})}
  salvarListas(L);
}
function campo(it,idx,valor){
  const L=structuredClone(LISTAS),pf=L.perfis[it.pi];if(!pf)return;
  const lines=String(pf.txt).split('\n');if(lines[it.li]===undefined)return;
  const f=lines[it.li].split('|');while(f.length<=idx)f.push('');f[idx]=valor;
  lines[it.li]=f.join('|').replace(/\|+\s*$/,'');pf.txt=lines.join('\n');salvarListas(L);
}
function mover(it,dir){
  const viz=ITENS.filter(i=>i.pi===it.pi&&i.g===it.g);
  const k=viz.findIndex(i=>i.id===it.id),o=viz[k+dir];if(!o)return false;
  const L=structuredClone(LISTAS),pf=L.perfis[it.pi],lines=String(pf.txt).split('\n');
  [lines[it.li],lines[o.li]]=[lines[o.li],lines[it.li]];pf.txt=lines.join('\n');salvarListas(L);return true;
}
function renomear(it,novo){
  const L=structuredClone(LISTAS),pf=L.perfis[it.pi];if(!pf)return;
  const lines=String(pf.txt).split('\n');if(lines[it.li]===undefined)return;
  const f=lines[it.li].split('|');f[0]=novo;lines[it.li]=f.join('|');pf.txt=lines.join('\n');
  const velho=it.id,pi=it.pi,li=it.li;
  salvarListas(L);
  const n=ITENS.find(i=>i.pi===pi&&i.li===li);if(!n||n.id===velho)return;
  const patch={};
  for(const k of ['m','c','o','na']){S[k]=S[k]||{};if(S[k][velho]!=null){S[k][n.id]=S[k][velho];S[k][velho]=null;patch[k]={[n.id]:S[k][n.id],[velho]:null}}}
  if(Object.keys(patch).length)save(patch);
  ed=n.id;
}
function excluir(it){
  const L=structuredClone(LISTAS),pf=L.perfis[it.pi];if(!pf)return;
  const lines=String(pf.txt).split('\n');if(lines[it.li]===undefined)return;lines.splice(it.li,1);pf.txt=lines.join('\n');
  salvarListas(L);
}
document.addEventListener('submit',e=>{
  const f=e.target.closest('.addf');if(!f)return;e.preventDefault();
  const nome=$('an').value.replace(/[|#]/g,' ').trim();if(!nome)return;
  adicionar(f.dataset.g,tab==='todos'?$('ap').value:tab,nome,$('ar').value,$('ac').value);
  addG=null;render();
});
$('busca').addEventListener('input',e=>{busca=e.target.value;$('blimpa').hidden=!busca;ed=null;render()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.nm[data-q]')){e.preventDefault();e.target.click()}});
function renderShop(A){
  const its=A.filter(i=>S.c[i.id]);
  $('list').innerHTML=its.length?'<div class="shop"><h2>Lista de compras</h2>'+its.map(it=>`<label class="row"><input type="checkbox" data-b="${it.id}" checked><span class="ico" aria-hidden="true">${it.ico}</span><div class="nm">${esc(it.nome)}<small>${esc(nomeP(it.p))} · ${esc((GRUPOS.find(g=>g.id===it.g)||{}).nome||it.cat)}</small></div><div class="qty">${qtd(it)}×</div></label>`).join('')+'</div><p class="note">Desmarque quando comprar.</p>':'<p class="empty">Nada para comprar. Marque "Falta comprar" em qualquer item da lista.</p>';
}

document.addEventListener('click',e=>{
  if(e.target.closest('.addf')&&!e.target.closest('button'))return;
  const t=e.target.closest('button,input,[data-q]');if(!t)return;
  if(t.id==='dm'||t.id==='dp'){S.dias=Math.min(60,Math.max(1,S.dias+(t.id==='dp'?1:-1)));save({dias:S.dias})}
  else if(t.dataset.k){const k=t.dataset.k;S.ctx[k]=!S.ctx[k];save({ctx:{[k]:S.ctx[k]}})}
  else if(t.dataset.t){tab=t.dataset.t;ed=null;try{localStorage.setItem('mala-tab',tab)}catch(e){}}
  else if(t.dataset.g){const k=t.dataset.g;fech[k]=!fech[k];try{localStorage.setItem('mala-fech',JSON.stringify(fech))}catch(e){}}
  else if(t.dataset.add!==undefined){addG=t.dataset.add||null;render();if(addG)$('an')?.focus();return}
  else if(t.dataset.pd){const it=ITENS.find(i=>i.id===ed);if(!it)return;const pd=porDia(it.regra);if(pd==null)return;
    const st=(pd+(+t.dataset.pd>0?0:-0.001))<3?0.5:1;let n=Math.round((pd+(+t.dataset.pd)*st)*2)/2;if(n<0.5)n=0.5;
    alterarRegra(it,n===1?'dia':n===2?'dobro':n===1.5?'margem':'x'+n);return}
  else if(t.dataset.obs){const it=ITENS.find(i=>i.id===ed);if(!it)return;campo(it,3,($('obs').value||'').replace(/[|#\n\r]+/g,' ').trim())}
  else if(t.dataset.mv){const it=ITENS.find(i=>i.id===ed);if(!it)return;mover(it,+t.dataset.mv)}
  else if(t.id==='blimpa'){busca='';$('busca').value='';$('blimpa').hidden=true}
  else if(t.dataset.ren!==undefined){const it=ITENS.find(i=>i.id===ed);if(!it)return;
    if(t.dataset.ren==='?'){renC=ed;render();$('rnome')?.select();return}
    if(t.dataset.ren==='1'){const v=($('rnome')?.value||'').replace(/[|#]/g,' ').trim();if(v&&v!==it.nome)renomear(it,v)}
    renC=null}
  else if(t.dataset.na!==undefined||t.dataset.naRow){const k=t.dataset.naRow||ed;S.na=S.na||{};S.na[k]=S.na[k]?null:true;save({na:{[k]:S.na[k]}});if(S.na[k])ed=null}
  else if(t.dataset.del!==undefined){const it=ITENS.find(i=>i.id===ed);if(!it)return;
    if(t.dataset.del==='?')delC=ed;else if(t.dataset.del==='0')delC=null;else{delC=null;ed=null;excluir(it)}}
  else if(t.dataset.q){ed=ed===t.dataset.q?null:t.dataset.q;delC=null;renC=null}
  else if(t.dataset.o!==undefined){const it=ITENS.find(i=>i.id===ed);if(!it)return;S.o=S.o||{};const d=+t.dataset.o;
    S.o[ed]=d===0?null:Math.max(0,qtd(it)+d);save({o:{[ed]:S.o[ed]}})}
  else if(t.dataset.i){const k=t.dataset.i,it=ITENS.find(i=>i.id===k);S.m[k]=it&&it.regra==='tarefa'?((S.m[k]===2)?0:2):((S.m[k]||0)+1)%3;save({m:{[k]:S.m[k]}})}
  else if(t.dataset.b){const k=t.dataset.b;S.c[k]=!S.c[k];save({c:{[k]:S.c[k]}})}
  else if(t.id==='rz'){$('rzc').hidden=false;t.hidden=true;return}
  else if(t.id==='rzn'){$('rzc').hidden=true;$('rz').hidden=false;return}
  else if(t.id==='rzy'){S.m={};S.c={};S.na={};$('rzc').hidden=true;$('rz').hidden=false;guardar();if(remote)remote.reset({dias:S.dias,ctx:S.ctx,o:S.o||{},m:{},c:{},na:{}})}
  else return;
  render();
});
try{const t=localStorage.getItem('mala-tab');if(t)tab=t}catch(e){}
render();



// ===== Nuvem protegida (Firebase: login + Firestore) =====
const FB='https://www.gstatic.com/firebasejs/10.12.2/';
const status=t=>{$('sync').textContent=t};
let F=null,A=null,auth=null,refListas=null,refFoto=null,subs=[];

// --- Foto da família (guardada na nuvem protegida, nunca no código público) ---
let fotoAtual=null;
try{fotoAtual=localStorage.getItem('mala-foto')}catch(e){}
function mostrarFoto(){
  const ok=typeof fotoAtual==='string'&&fotoAtual.startsWith('data:image/');
  $('hero').hidden=!ok;document.body.classList.toggle('com-foto',ok);
  if(ok)$('foto').src=fotoAtual;else $('foto').removeAttribute('src');
}
function guardarFoto(){try{fotoAtual?localStorage.setItem('mala-foto',fotoAtual):localStorage.removeItem('mala-foto')}catch(e){}}
async function reduzir(file){
  const img=await createImageBitmap(file);
  for(const [max,q] of [[1100,.8],[900,.72],[700,.65]]){
    const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');
    c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    const d=c.toDataURL('image/jpeg',q);if(d.length<700000)return d;
  }
  throw new Error('grande');
}
mostrarFoto();

function painel(){
  const p=$('fam'),u=auth?.currentUser;
  const imp=`<label class="btn" style="display:inline-flex;align-items:center">Importar listas (.json)<input type="file" id="fimp" accept=".json,application/json" hidden></label>`;
  let h='';
  if(!firebaseConfig)h=`<p class="note">A nuvem ainda não foi configurada. Tudo fica salvo só neste aparelho.</p>`;
  else if(u)h=`<p class="note">Conectado como <b id="femail"></b>.</p><div class="foot" style="margin-top:8px"><button class="btn" id="fsair">Sair</button></div>`;
  const foto=`<label class="btn" style="display:inline-flex;align-items:center">${fotoAtual?'Trocar foto da família':'Adicionar foto da família'}<input type="file" id="ffoto" accept="image/*" hidden></label>${fotoAtual?'<button class="btn" id="fsemfoto">Remover foto</button>':''}`;
  h+=`<div class="foot" style="margin-top:8px">${ITENS.length?'<button class="btn" id="fedit">Editar listas</button>':''}${foto}${imp}</div>`;
  if(ITENS.length)h+=`<h2>Exportar</h2><p class="note">Exporta a viagem atual, com os dias e filtros escolhidos acima, com quantidades, situação e observações.</p><div class="foot" style="margin-top:8px"><button class="btn" id="xcsv">📊 Planilha (Excel)</button><button class="btn" id="xtxt">💬 Texto para WhatsApp</button><button class="btn" id="xjson">💾 Backup das listas</button></div><p class="note" id="xmsg"></p>`;
  p.innerHTML=h;
  if(u)$('femail').textContent=u.email||'';
}

// --- Exportar ---
const SIT=['Pendente','Separado','Na mala'];
function linhasExport(){
  const gi=it=>GRUPOS.findIndex(g=>g.id===it.g),pi=it=>PERFIS.findIndex(p=>p.id===it.p);
  return visiveis().map((it,n)=>({it,n})).sort((a,b)=>pi(a.it)-pi(b.it)||gi(a.it)-gi(b.it)||a.n-b.n).map(({it})=>{const task=it.regra==='tarefa';return {
    pessoa:nomeP(it.p),grupo:(GRUPOS.find(g=>g.id===it.g)||{}).nome||it.cat,item:it.nome,
    qtd:task?'':qtd(it),regra:task?'tarefa':(regraTxt(it.regra)||'1 unidade'),
    sit:S.na?.[it.id]?'Não se aplica':task?(S.m[it.id]===2?'Feito':'A fazer'):SIT[S.m[it.id]||0],
    compra:S.c[it.id]?'Sim':'',obs:it.nota||''}});
}
function baixar(nome,tipo,conteudo){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([conteudo],{type:tipo}));a.download=nome;
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
}
const dataHoje=()=>new Date().toISOString().slice(0,10);
function exportarCSV(){
  const cel=v=>{v=String(v);return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const cab=['Pessoa','Grupo','Item','Quantidade','Regra','Situação','Falta comprar','Observações'];
  const rows=linhasExport().map(r=>[r.pessoa,r.grupo,r.item,r.qtd,r.regra,r.sit,r.compra,r.obs].map(cel).join(';'));
  baixar(`mala-${dataHoje()}.csv`,'text/csv;charset=utf-8','\ufeff'+[cab.join(';'),...rows].join('\r\n'));
  return 'Planilha baixada. Ela abre no Excel ou no Google Planilhas.';
}
async function exportarTexto(){
  const R=linhasExport().filter(r=>r.sit!=='Não se aplica');let t=`🧳 Mala de Viagem P&F, ${S.dias} dias\n`;
  for(const p of PERFIS){const its=R.filter(r=>r.pessoa===p.nome);if(!its.length)continue;t+=`\n*${p.nome}*\n`;let g='';
    for(const r of its){if(r.grupo!==g){g=r.grupo;t+=`_${g}_\n`}t+=`${r.sit==='Na mala'||r.sit==='Feito'?'✅':'⬜'} ${r.qtd?r.qtd+'× ':''}${r.item}${r.obs?' ('+r.obs+')':''}\n`}}
  const comp=R.filter(r=>r.compra);if(comp.length)t+=`\n*Falta comprar*\n`+comp.map(r=>`🛒 ${r.qtd?r.qtd+'× ':''}${r.item} (${r.pessoa})`).join('\n')+'\n';
  if(navigator.share){try{await navigator.share({title:'Mala de Viagem P&F',text:t});return 'Lista compartilhada.'}catch(e){if(e.name==='AbortError')return ''}}
  try{await navigator.clipboard.writeText(t);return 'Texto copiado. É só colar no WhatsApp.'}catch(e){baixar(`mala-${dataHoje()}.txt`,'text/plain;charset=utf-8',t);return 'Texto baixado como arquivo.'}
}
function exportarJSON(){
  baixar(`listas-backup-${dataHoje()}.json`,'application/json',JSON.stringify(LISTAS,null,1));
  return 'Backup baixado. Dá para restaurar em "Importar listas". Guarde em lugar seguro: ele tem as listas da família.';
}

// --- Editor de listas ---
function abrirEditor(){
  const P=LISTAS?.perfis||[];
  $('editor').hidden=false;
  $('epf').innerHTML=P.map((p,i)=>`<option value="${i}">${esc(p.nome)}</option>`).join('');
  carregarEditor();
  $('editor').scrollIntoView({behavior:'smooth'});
}
function carregarEditor(){const p=LISTAS.perfis[+$('epf').value];$('enome').value=p.nome;$('etxt').value=p.txt;$('emsg').textContent=''}
async function salvarListas(L){
  montar(L);guardarListas();render();painel();
  if(refListas){try{await F.setDoc(refListas,L)}catch(e){status('Não foi possível salvar as listas agora');return false}}
  return true;
}
document.addEventListener('change',async e=>{
  if(e.target.matches('select[data-regra]')){const it=ITENS.find(i=>i.id===ed);if(it)alterarRegra(it,e.target.value);return}
  if(e.target.id==='epf')carregarEditor();
  if(e.target.id==='ffoto'){
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{fotoAtual=await reduzir(f);guardarFoto();mostrarFoto();painel();
      if(refFoto){await F.setDoc(refFoto,{img:fotoAtual});status('Foto salva na nuvem')}else status('Foto salva neste aparelho')}
    catch(err){status(err?.message==='grande'?'Foto grande demais, tente outra':'Não foi possível salvar a foto')}
  }
  if(e.target.id==='fimp'){
    const f=e.target.files[0];if(!f)return;
    try{const L=JSON.parse(await f.text());if(!Array.isArray(L.perfis)||!L.perfis.every(p=>p.id&&p.nome&&typeof p.txt==='string'))throw 0;
      await salvarListas(L);status(refListas?'Listas importadas e salvas na nuvem':'Listas importadas neste aparelho')}
    catch(err){status('Arquivo de listas inválido')}
    e.target.value='';
  }
});
document.addEventListener('click',async e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.id==='fedit')abrirEditor();
  else if(t.id==='efechar')$('editor').hidden=true;
  else if(t.id==='esalvar'){
    const L=structuredClone(LISTAS),i=+$('epf').value;
    L.perfis[i].nome=$('enome').value.trim()||L.perfis[i].nome;L.perfis[i].txt=$('etxt').value;
    $('emsg').textContent=(await salvarListas(L))?'Salvo ✓':'Não foi possível salvar';
    const sel=$('epf');sel.options[i].textContent=L.perfis[i].nome;
  }
  else if(t.id==='xcsv'||t.id==='xtxt'||t.id==='xjson'){const m=t.id==='xcsv'?exportarCSV():t.id==='xjson'?exportarJSON():await exportarTexto();if(m!==undefined)$('xmsg').textContent=m}
  else if(t.id==='fsemfoto'){fotoAtual=null;guardarFoto();mostrarFoto();painel();if(refFoto)F.setDoc(refFoto,{img:null}).catch(()=>{})}
  else if(t.id==='fsair'){await A.signOut(auth);fotoAtual=null;guardarFoto();subs.forEach(u=>u());subs=[];location.reload()}
});

// --- Login ---
$('login').addEventListener('submit',async e=>{
  e.preventDefault();$('lerro').textContent='';$('lbtn').disabled=true;
  try{await A.signInWithEmailAndPassword(auth,$('lemail').value.trim(),$('lsenha').value);$('login').hidden=true;ouvir()}
  catch(err){$('lerro').textContent=/network/.test(err.code)?'Sem internet. Tente de novo quando conectar.':'E-mail ou senha incorretos.'}
  $('lbtn').disabled=false;
});

function ouvir(){
  painel();
  const db=F.getFirestore();
  refListas=F.doc(db,'familia','listas');
  refFoto=F.doc(db,'familia','foto');
  subs.push(F.onSnapshot(refFoto,snap=>{const d=snap.data();if(d&&(d.img===null||typeof d.img==='string')){fotoAtual=d.img;guardarFoto();mostrarFoto();painel()}},()=>{}));
  const refEstado=F.doc(db,'familia','estado');
  const erro=()=>status('Não foi possível salvar agora');
  remote={save:p=>F.setDoc(refEstado,p,{merge:true}).catch(erro),reset:full=>F.setDoc(refEstado,full).catch(erro)};
  const negado=err=>status(err?.code==='permission-denied'?'Este e-mail não tem acesso à lista':'Nuvem indisponível agora');
  subs.push(F.onSnapshot(refListas,{includeMetadataChanges:true},snap=>{
    const d=snap.data();
    if(d&&Array.isArray(d.perfis)){montar(d);guardarListas();render();painel()}
    else if(!snap.metadata.fromCache&&LISTAS)F.setDoc(refListas,LISTAS).catch(erro);
  },negado));
  subs.push(F.onSnapshot(refEstado,{includeMetadataChanges:true},snap=>{
    const d=snap.data();
    if(d){S={dias:d.dias||5,ctx:d.ctx||{},m:d.m||{},c:d.c||{},o:d.o||{},na:d.na||{}};guardar();render()}
    else if(!snap.metadata.fromCache)F.setDoc(refEstado,S).catch(erro);
    status(snap.metadata.fromCache?(snap.metadata.hasPendingWrites?'Sem internet · as mudanças sobem quando voltar':'Sem internet · mostrando o que já estava salvo'):'Sincronizado com a família');
  },negado));
}

async function conectar(){
  painel();
  if(!firebaseConfig){status('Salvo só neste aparelho');return}
  status('Conectando…');
  try{
    const [{initializeApp},a,f]=await Promise.all([import(FB+'firebase-app.js'),import(FB+'firebase-auth.js'),import(FB+'firebase-firestore.js')]);
    A=a;F=f;
    const app=initializeApp(firebaseConfig);
    F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
    auth=A.getAuth(app);
    await auth.authStateReady();
    if(auth.currentUser)ouvir();
    else{$('login').hidden=false;status('Entre com seu e-mail para ver a lista');painel()}
  }catch(e){status(navigator.onLine?'Nuvem indisponível agora':'Sem internet · salvo neste aparelho')}
}
conectar();

if('serviceWorker' in navigator){
  const tinha=!!navigator.serviceWorker.controller;let recarregou=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(tinha&&!recarregou){recarregou=true;location.reload()}});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{});
}

'use strict';
/* ===== utils ===== */
const $=s=>document.querySelector(s),KEY='meuFinanceiro',VER=1;
const CD=['Moradia','Alimentação','Mercado','Transporte','Combustível','Saúde','Educação','Lazer','Internet','Água','Energia','Condomínio','Veículo','Impostos','Empréstimos','Cartão de crédito','Investimentos','Outros'];
const CR=['Salário','Renda extra','Serviços','Comissões','Investimentos','Outros'];
const uid=()=>Math.random().toString(36).slice(2,10);
let valoresOcultos=false;try{valoresOcultos=localStorage.getItem('mf_valores_ocultos')==='1'}catch(e){}
const brl=v=>valoresOcultos?'R$ ••••':(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function toggleValores(){valoresOcultos=!valoresOcultos;try{localStorage.setItem('mf_valores_ocultos',valoresOcultos?'1':'0')}catch(e){}render()}
function fecharGuia(){try{localStorage.setItem('mf_guia_oculto','1')}catch(e){}render()}
const br=d=>d?d.split('-').reverse().join('/'):'';
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const ym=d=>d.slice(0,7);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function addM(iso,n){const [y,m,d]=iso.split('-').map(Number),t=new Date(y,m-1+n,1),last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(Math.min(d,last)).padStart(2,'0')}`}
const mlabel=m=>{const [y,mm]=m.split('-');return ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][mm-1]+'/'+y};
/* ===== database ===== */
function seed(){const c=uid(),k=uid(),t=today(),m=t.slice(0,7);
return{v:VER,contas:[{id:c,nome:'Conta corrente (exemplo)',ini:2000,demo:1}],cartoes:[{id:k,nome:'Cartão Exemplo',banco:'Banco Exemplo',limite:3000,fecha:10,vence:17,cor:'#3B82F6',demo:1}],
lanc:[{id:uid(),tipo:'receita',desc:'Salário (exemplo)',valor:4500,cat:'Salário',data:m+'-05',status:'ok',conta:c,demo:1},
{id:uid(),tipo:'despesa',desc:'Aluguel (exemplo)',valor:1200,cat:'Moradia',data:m+'-05',venc:m+'-10',status:'ok',conta:c,demo:1},
{id:uid(),tipo:'despesa',desc:'Internet (exemplo)',valor:110,cat:'Internet',data:m+'-08',venc:m+'-28',status:'pendente',conta:c,demo:1},
{id:uid(),tipo:'despesa',desc:'Mercado (exemplo)',valor:380,cat:'Mercado',data:m+'-03',cartao:k,conta:c,status:'ok',demo:1}],
transf:[],pagFat:[],orc:{},meta:{eco:0,limite:0,reserva:0}}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.v)return migrate(d)}catch(e){console.error(e)}return seed()}
function migrate(d){d.orc=d.orc||{};d.meta=d.meta||{eco:0,limite:0,reserva:0};d.transf=d.transf||[];d.pagFat=d.pagFat||[];d.v=VER;return d}
let db=load(),mes=today().slice(0,7),charts=[],filtro={tipo:'',q:''},rel={de:mes.slice(0,4)+'-01',ate:mes};
function save(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Não foi possível salvar: '+e.message)}render()}
/* ===== finance logic ===== */
const cartao=id=>db.cartoes.find(c=>c.id===id),conta=id=>db.contas.find(c=>c.id===id);
function fatMes(l){const c=cartao(l.cartao);if(!c)return null;return +l.data.slice(8)>c.fecha?ym(addM(l.data,1)):ym(l.data)}
const fatPaga=(k,m)=>db.pagFat.some(p=>p.cartao===k&&p.mes===m);
const paga=l=>l.tipo==='receita'?l.status==='ok':(l.cartao?fatPaga(l.cartao,fatMes(l)):l.status==='ok');
const atrasada=l=>l.tipo==='despesa'&&!l.cartao&&l.status!=='ok'&&l.venc&&l.venc<today();
const sum=a=>Math.round(a.reduce((s,x)=>s+x,0)*100)/100;
function saldoConta(c){return sum([c.ini,...db.lanc.filter(l=>l.conta===c.id&&!l.cartao&&l.status==='ok').map(l=>l.tipo==='receita'?l.valor:-l.valor),
...db.transf.filter(t=>t.para===c.id).map(t=>t.valor),...db.transf.filter(t=>t.de===c.id).map(t=>-t.valor),...db.pagFat.filter(p=>p.conta===c.id).map(p=>-p.valor)])}
const faturaTotal=(k,m)=>sum(db.lanc.filter(l=>l.cartao===k&&fatMes(l)===m).map(l=>l.valor));
const usadoCartao=k=>sum(db.lanc.filter(l=>l.cartao===k&&!fatPaga(k,fatMes(l))).map(l=>l.valor));
function resumo(m){const L=db.lanc.filter(l=>ym(l.data)===m),R=L.filter(l=>l.tipo==='receita'),D=L.filter(l=>l.tipo==='despesa');
const faturas=sum(db.cartoes.map(c=>fatPaga(c.id,m)?0:faturaTotal(c.id,m)));
const saldo=sum(db.contas.map(saldoConta));
const rec=sum(R.map(l=>l.valor)),desp=sum(D.map(l=>l.valor));
const pend=sum(D.filter(l=>!l.cartao&&l.status!=='ok').map(l=>l.valor));
return{rec,desp,pagas:sum(D.filter(paga).map(l=>l.valor)),pend:sum(D.filter(l=>!paga(l)).map(l=>l.valor)),invest:sum(D.filter(l=>l.cat==='Investimentos').map(l=>l.valor)),faturas,saldo,
prev:sum([saldo,sum(R.filter(l=>l.status!=='ok').map(l=>l.valor)),-pend,-faturas]),R,D}}
const porCat=(arr)=>{const o={};arr.forEach(l=>o[l.cat]=sum([o[l.cat]||0,l.valor]));return o};
const CAT_CORES=['#1E7A4F','#C75B39','#D99A2B','#277A78','#7A6AAE','#B5546C','#5B7C99','#8A7A4B','#4E7A51','#A66A3F'];
const corCat=c=>CAT_CORES[[...String(c)].reduce((a,x)=>a+x.charCodeAt(0),0)%CAT_CORES.length];
const diasAte=iso=>{const [y,m,d]=iso.split('-').map(Number),a=new Date(y,m-1,d),b=new Date();b.setHours(0,0,0,0);return Math.round((a-b)/86400000)};
const quandoVence=iso=>{const n=diasAte(iso);return n<0?`Venceu em ${br(iso)}`:n===0?'Vence hoje':n===1?'Vence amanhã':`Vence em ${br(iso)}`};
function vencimentos(){const itens=db.lanc.filter(l=>l.tipo==='despesa'&&!l.cartao&&l.status!=='ok'&&l.venc&&diasAte(l.venc)<=7).map(l=>({desc:l.desc,valor:l.valor,venc:l.venc}));
db.cartoes.forEach(c=>[...new Set(db.lanc.filter(l=>l.cartao===c.id).map(fatMes))].forEach(m=>{const total=faturaTotal(c.id,m),venc=addM(m+'-'+String(c.vence).padStart(2,'0'),+c.vence<=+c.fecha?1:0);if(total>0&&!fatPaga(c.id,m)&&diasAte(venc)<=7)itens.push({desc:'Fatura '+c.nome,valor:total,venc})}));
return itens.sort((a,b)=>a.venc.localeCompare(b.venc))}
function guiaHtml(){let oculto=false;try{oculto=localStorage.getItem('mf_guia_oculto')==='1'}catch(e){}
const demo=db.contas.some(c=>c.demo)||db.cartoes.some(c=>c.demo)||db.lanc.some(l=>l.demo);
if(oculto||(!demo&&db.lanc.length))return'';
const contaOk=db.contas.some(c=>c.ini||c.nome!=='Minha conta'),primeira=db.contas[0];
const passos=demo?[
{ok:true,t:'Veja como o app funciona',s:'Os valores que você está vendo são só um exemplo.'},
{ok:false,t:'Comece com os seus dados',s:'Apagamos o exemplo e deixamos tudo pronto para você.',b:'Começar agora',a:'removerDemo()'},
{ok:false,t:'Registre sua primeira movimentação',s:'Pode ser o salário, o aluguel ou a última compra no mercado.',b:'Nova despesa',a:"editLanc('despesa')"}]:[
{ok:contaOk,t:'Sua conta e o saldo de hoje',s:'Assim o saldo da tela inicial já começa certo.',b:primeira?'Ajustar':'Nova conta',a:primeira?`editConta('${primeira.id}')`:'editConta()'},
{ok:db.cartoes.length>0,t:'Seu cartão de crédito',s:'Opcional. Serve para acompanhar limite e fatura sem misturar com a conta.',b:'Cadastrar',a:'editCartao()'},
{ok:db.lanc.length>0,t:'Registre sua primeira movimentação',s:'Pode ser o salário, o aluguel ou a última compra no mercado.',b:'Nova despesa',a:"editLanc('despesa')"}];
return `<section class="card guide"><div class="guide-head"><div><h3>Vamos deixar isso com a sua cara</h3><p>Três passos rápidos e o app já fica útil de verdade.</p></div><button class="s guide-close" onclick="fecharGuia()">Agora não</button></div><div class="steps">${passos.map((x,i)=>`<div class="step ${x.ok?'done':''}"><span class="step-num">${x.ok?'✓':i+1}</span><div class="step-text"><b>${x.t}</b><span>${x.s}</span></div>${x.b&&!x.ok?`<button class="p" onclick="${x.a}">${x.b}</button>`:''}</div>`).join('')}</div></section>`}
function alertasHtml(){const itens=vencimentos();if(!itens.length)return'';
const vencidas=itens.some(x=>diasAte(x.venc)<0),total=sum(itens.map(x=>x.valor));
return `<section class="card alert ${vencidas?'overdue':''}"><div class="section-head"><h3>${vencidas?'Tem conta vencida':'Vencendo nos próximos dias'}</h3><a href="#lancamentos">Ver movimentações</a></div><p class="card-sub">${itens.length===1?'É 1 pagamento':`São ${itens.length} pagamentos`} somando <b>${brl(total)}</b>, contando o que já venceu e o que vence em até 7 dias.</p><div class="alert-list">${itens.slice(0,4).map(x=>`<div class="alert-item"><div><b>${esc(x.desc)}</b><span class="when ${diasAte(x.venc)<0?'overdue':''}">${quandoVence(x.venc)}</span></div><span class="amount">${brl(x.valor)}</span></div>`).join('')}</div>${itens.length>4?`<p class="mut" style="margin-top:10px">E mais ${itens.length-4} na lista de movimentações.</p>`:''}</section>`}
/* ===== UI helpers ===== */
const kpi=(t,v,c='')=>`<div class="card kpi"><small>${t}</small><b class="${c}">${brl(v)}</b></div>`;
const opts=(a,sel)=>a.map(x=>{const[v,t]=Array.isArray(x)?x:[x,x];return `<option value="${esc(v)}" ${v==sel?'selected':''}>${esc(t)}</option>`}).join('');
function form(title,fields,onSave,extra=''){const f=$('#frm');
f.innerHTML=`<h3>${title}</h3>`+fields.map(x=>x.t==='hidden'?`<input name="${x.k}" type="hidden" value="${esc(x.v??'')}">`:`<label>${x.l}${x.t==='select'?`<select name="${x.k}">${opts(x.o,x.v)}</select>`:x.t==='area'?`<textarea name="${x.k}" rows="2">${esc(x.v||'')}</textarea>`:`<input name="${x.k}" type="${x.t||'text'}" ${x.t==='number'?'inputmode="decimal" step="0.01" min="0"':''} ${x.min!=null?`min="${x.min}"`:''} value="${esc(x.v??'')}" autocomplete="off">`}</label>`).join('')+extra+`<div class="row"><button type="button" class="c">Cancelar</button><button class="p">Salvar</button></div>`;
f.querySelector('.c').onclick=()=>$('#dlg').close();
f.onsubmit=e=>{e.preventDefault();const v={};new FormData(f).forEach((x,k)=>v[k]=x);const err=onSave(v);if(err){alert(err);return}$('#dlg').close()};
$('#dlg').showModal()}
const ask=t=>confirm(t);
/* ===== actions ===== */
function editLanc(tipo,id,prefill={}){const l=id&&db.lanc.find(x=>x.id===id),b=l||prefill,d=tipo==='despesa',cs=db.contas.map(c=>[c.id,c.nome]);
const F=[{k:'desc',l:'O que foi?',v:b.desc},{k:'valor',l:'Valor (R$)',t:'number',v:b.valor},{k:'cat',l:'Categoria',t:'select',o:d?CD:CR,v:b.cat},
{k:'data',l:d?'Quando foi?':'Quando entrou?',t:'date',v:b.data||today()}];
if(d)F.push({k:'venc',l:'Vencimento',t:'date',v:b.venc||today()});
F.push({k:'conta',l:d?'Saiu de qual conta?':'Entrou em qual conta?',t:'select',o:cs,v:b.conta});
if(d)F.push({k:'cartao',l:'Foi no cartão?',t:'select',o:[['','Não, foi direto da conta'],...db.cartoes.map(c=>[c.id,c.nome])],v:b.cartao||''});
F.push({k:'status',l:'Situação',t:'select',o:[['ok',d?'Paga':'Recebida'],['pendente','Pendente']],v:b.status||'pendente'});
if(!l)F.push({k:'parc',l:d?'Em quantas parcelas?':'—',t:d?'number':'hidden',v:1,min:1},{k:'rep',l:'Repete todo mês? Por quantos meses?',t:'number',v:1,min:1});
F.push({k:'obs',l:'Quer anotar mais alguma coisa? (opcional)',t:'area',v:b.obs},{k:'codigo',l:'',t:'hidden',v:b.codigo||''});
form((l?'Editar ':'Nova ')+tipo,F,v=>{const val=parseFloat(v.valor);if(!v.desc.trim())return'Informe a descrição.';if(!(val>0))return'Informe um valor maior que zero.';if(!v.data)return'Informe a data.';if(!db.contas.length)return'Crie uma conta antes.';
const base={tipo,desc:v.desc.trim(),cat:v.cat,conta:v.conta,status:v.status,obs:v.obs,codigo:v.codigo||undefined,cartao:d&&v.cartao?v.cartao:undefined,venc:d?v.venc:undefined};
if(!l&&base.codigo&&db.lanc.some(x=>x.codigo===base.codigo))return'Essa conta já está no app. Não cadastrei de novo para não duplicar.';
if(l){Object.assign(l,base,{valor:Math.round(val*100)/100,data:v.data});delete l.demo;save();return}
const np=Math.max(1,parseInt(v.parc)||1),nr=Math.max(1,parseInt(v.rep)||1);if(np>1&&nr>1)return'Use parcelas OU repetição, não os dois.';
const n=Math.max(np,nr),g=uid(),cents=Math.round(val*100),each=np>1?Math.floor(cents/np):cents;
for(let i=0;i<n;i++){const vl=np>1?(i===n-1?cents-each*(n-1):each)/100:val;
db.lanc.push({...base,id:uid(),valor:vl,data:addM(v.data,i),venc:d?addM(v.venc,i):undefined,grupo:n>1?g:undefined,parc:np>1?i+1:undefined,totParc:np>1?np:undefined,rec:nr>1?1:undefined,status:i>0?'pendente':v.status})}
save()})}
function delLanc(id){const l=db.lanc.find(x=>x.id===id);let all=false;if(l.grupo&&l.rec!==undefined||l.grupo){all=ask('Este lançamento faz parte de uma série (parcelas/recorrência). OK = excluir TODA a série; Cancelar = só este.')}
if(!ask('Confirmar exclusão?'))return;db.lanc=db.lanc.filter(x=>all?x.grupo!==l.grupo:x.id!==id);save()}
function pagar(id){const l=db.lanc.find(x=>x.id===id);l.status=l.status==='ok'?'pendente':'ok';save()}
function editConta(id){const c=id&&conta(id);form(c?'Editar conta':'Nova conta',[{k:'nome',l:'Nome (ex.: Conta corrente, Carteira digital)',v:c?.nome},{k:'ini',l:'Saldo inicial (R$)',t:'number',v:c?.ini||0}],v=>{if(!v.nome.trim())return'Informe o nome.';const o={nome:v.nome.trim(),ini:parseFloat(v.ini)||0};if(c){Object.assign(c,o);delete c.demo}else db.contas.push({id:uid(),...o});save()})}
function delConta(id){if(db.lanc.some(l=>l.conta===id)||db.transf.some(t=>t.de===id||t.para===id)||db.pagFat.some(p=>p.conta===id))return alert('Esta conta possui movimentações e não pode ser excluída.');if(ask('Excluir conta?')){db.contas=db.contas.filter(c=>c.id!==id);save()}}
function transferir(){const cs=db.contas.map(c=>[c.id,c.nome]);if(cs.length<2)return alert('Crie ao menos duas contas.');
form('Transferir entre contas',[{k:'de',l:'De',t:'select',o:cs},{k:'para',l:'Para',t:'select',o:cs,v:cs[1][0]},{k:'valor',l:'Valor (R$)',t:'number'},{k:'data',l:'Data',t:'date',v:today()}],v=>{const val=parseFloat(v.valor);if(v.de===v.para)return'Escolha contas diferentes.';if(!(val>0))return'Informe um valor válido.';db.transf.push({id:uid(),de:v.de,para:v.para,valor:val,data:v.data});save()})}
function editCartao(id){const c=id&&cartao(id);form(c?'Editar cartão':'Novo cartão',[{k:'nome',l:'Nome do cartão',v:c?.nome},{k:'banco',l:'Banco',v:c?.banco},{k:'bandeira',l:'Bandeira',v:c?.bandeira},{k:'limite',l:'Limite total (R$)',t:'number',v:c?.limite},{k:'fecha',l:'Dia de fechamento (1-28)',t:'number',v:c?.fecha||10,min:1},{k:'vence',l:'Dia de vencimento (1-28)',t:'number',v:c?.vence||17,min:1},{k:'cor',l:'Cor',t:'color',v:c?.cor||'#3B82F6'}],v=>{const o={nome:v.nome.trim(),banco:v.banco,bandeira:v.bandeira,limite:parseFloat(v.limite)||0,fecha:Math.min(28,+v.fecha||10),vence:Math.min(28,+v.vence||17),cor:v.cor};if(!o.nome)return'Informe o nome.';if(c){Object.assign(c,o);delete c.demo}else db.cartoes.push({id:uid(),...o});save()})}
function delCartao(id){if(db.lanc.some(l=>l.cartao===id))return alert('Este cartão possui compras. Exclua as compras antes.');if(ask('Excluir cartão?')){db.cartoes=db.cartoes.filter(c=>c.id!==id);save()}}
function pagarFatura(k,m){if(!db.contas.length)return alert('Crie uma conta.');const v=faturaTotal(k,m);form('Pagar fatura '+mlabel(m)+' — '+brl(v),[{k:'conta',l:'Pagar com a conta',t:'select',o:db.contas.map(c=>[c.id,c.nome])},{k:'data',l:'Data do pagamento',t:'date',v:today()}],f=>{db.pagFat.push({id:uid(),cartao:k,mes:m,valor:v,conta:f.conta,data:f.data});save()})}
function desfazerFat(k,m){if(ask('Desfazer o pagamento desta fatura?')){db.pagFat=db.pagFat.filter(p=>!(p.cartao===k&&p.mes===m));save()}}
function removerDemo(){if(!ask('Remover todos os dados de exemplo?'))return;db.lanc=db.lanc.filter(l=>!l.demo);db.contas=db.contas.filter(c=>!c.demo);db.cartoes=db.cartoes.filter(c=>!c.demo);if(!db.contas.length)db.contas.push({id:uid(),nome:'Minha conta',ini:0});save()}
/* ===== contas recebidas por e-mail =====
   O app não acessa a caixa de entrada de ninguém: a pessoa cola o texto do
   e-mail, a linha digitável do boleto ou o Pix copia e cola, confere os
   dados preenchidos e só então salva. */
function categoriaEmail(t){t=t.toLowerCase();
if(/condom[ií]nio/.test(t))return'Condomínio';
if(/energia|conta de luz|enel|cpfl|cemig|light/.test(t))return'Energia';
if(/[aá]gua|sabesp|saneamento/.test(t))return'Água';
if(/internet|fibra|telefone|celular|vivo|claro|tim\b/.test(t))return'Internet';
if(/fatura|cart[aã]o/.test(t))return'Cartão de crédito';
if(/aluguel|imobili[aá]ria/.test(t))return'Moradia';
if(/escola|curso|faculdade|mensalidade/.test(t))return'Educação';
if(/sa[uú]de|plano de sa[uú]de/.test(t))return'Saúde';
return'Outros'}
function dataFatorBoleto(f){const dia=86400000,hoje=new Date();hoje.setHours(0,0,0,0);
const opcoes=[new Date(Date.UTC(1997,9,7)+f*dia),new Date(Date.UTC(2025,1,22)+(f-1000)*dia)].filter(d=>f>=1000||d<new Date(Date.UTC(2025,1,22)));
const d=opcoes.sort((a,b)=>Math.abs(a-hoje)-Math.abs(b-hoje))[0];
return d?d.toISOString().slice(0,10):''}
function parseContaEmail(texto){const t=String(texto||'').trim();if(!t)return null;
let valor=0,venc='',desc='',codigo='';
const pix=t.match(/000201[\s\S]{20,}?6304[0-9A-Fa-f]{4}/);
if(pix){codigo=pix[0].replace(/\s/g,'');let i=0;const emv=codigo;
while(i+4<=emv.length){const id=emv.slice(i,i+2),n=parseInt(emv.slice(i+2,i+4),10);if(isNaN(n))break;const v=emv.slice(i+4,i+4+n);
if(id==='54')valor=parseFloat(v)||0;if(id==='59')desc=v.trim();i+=4+n}}
const cand=t.match(/\d[\d.\s]{44,}\d/g)||[];
for(const c of cand){const d=c.replace(/\D/g,'');
if(d.length===47){codigo=d;valor=parseInt(d.slice(37,47),10)/100;venc=dataFatorBoleto(parseInt(d.slice(33,37),10));break}
if(d.length===48){codigo=d;const barras=d.slice(0,11)+d.slice(12,23)+d.slice(24,35)+d.slice(36,47);valor=parseInt(barras.slice(4,15),10)/100;break}}
if(!valor){const m=t.match(/(?:valor|total|pagar)[^\dR$]{0,25}R?\$?\s*([\d.]+,\d{2})/i)||t.match(/R\$\s*([\d.]+,\d{2})/);
if(m)valor=parseFloat(m[1].replace(/\./g,'').replace(',','.'))||0}
if(!venc){const m=t.match(/venc\w*[^\d]{0,25}(\d{2})\/(\d{2})\/(\d{4})/i)||t.match(/(\d{2})\/(\d{2})\/(\d{4})/);
if(m)venc=`${m[3]}-${m[2]}-${m[1]}`}
if(!desc){const linha=t.split(/\n/).map(x=>x.trim()).filter(x=>x.length>3&&!x.startsWith('000201')&&!/[\d.\s]{30,}/.test(x)&&!/^(ol[aá]|prezado|segue|boleto|fatura|vencimento|valor)/i.test(x))[0];
desc=(linha||'Conta recebida por e-mail').slice(0,60)}
return{desc,valor:valor||'',venc:venc||today(),data:today(),cat:categoriaEmail(t+' '+desc),status:'pendente',codigo:codigo||undefined,
obs:'Importada de um e-mail.'+(codigo?'\nCódigo para pagamento: '+codigo:'')}}
function importarEmail(){form('Conta recebida por e-mail',[{k:'texto',l:'Cole aqui o texto do e-mail, a linha digitável do boleto ou o Pix copia e cola',t:'area'}],v=>{
const conta=parseContaEmail(v.texto);if(!conta)return'Cole o texto da conta primeiro.';
setTimeout(()=>editLanc('despesa',null,conta),50)})}
function importarContas(f){if(!f)return;const r=new FileReader();
r.onload=()=>{try{const d=JSON.parse(r.result),itens=Array.isArray(d)?d:d.itens;
if(!Array.isArray(itens)||!itens.length)throw new Error('nenhuma conta no arquivo');
if(db.lanc.some(l=>l.demo)&&ask('Ainda há dados de exemplo no app. Remover o exemplo antes de importar suas contas de verdade?')){db.lanc=db.lanc.filter(l=>!l.demo);db.contas=db.contas.filter(c=>!c.demo);db.cartoes=db.cartoes.filter(c=>!c.demo);if(!db.contas.length)db.contas.push({id:uid(),nome:'Minha conta',ini:0})}
const conta=db.contas.find(c=>!c.demo)||db.contas[0];let novas=0,duplicadas=0;
itens.forEach(x=>{const valor=Math.round((parseFloat(x.valor)||0)*100)/100,venc=x.venc||x.data||today(),desc=String(x.desc||'Conta recebida por e-mail').slice(0,80);
if(!(valor>0))return;
const dup=db.lanc.some(l=>(x.codigo&&l.codigo===x.codigo)||(x.origemId&&l.origemId===x.origemId)||(l.desc===desc&&l.valor===valor&&(l.venc||l.data)===venc));
if(dup){duplicadas++;return}
db.lanc.push({id:uid(),tipo:'despesa',desc,valor,cat:CD.includes(x.cat)?x.cat:categoriaEmail(desc),data:x.data||venc,venc,status:'pendente',conta:conta.id,codigo:x.codigo||undefined,origemId:x.origemId||undefined,obs:x.obs||'Importada de um e-mail.'});novas++});
save();alert(novas?`${novas} conta(s) importada(s) como pendente(s).${duplicadas?` ${duplicadas} já estava(m) no app e foi(foram) ignorada(s).`:''}`:'Nenhuma conta nova: as do arquivo já estavam no app.')}
catch(e){alert('Não consegui importar: '+e.message)}};r.readAsText(f)}
/* ===== views ===== */
const V={};
const mesBar=()=>`<input type="month" aria-label="Mês" value="${mes}" onchange="mes=this.value||mes;render()">`;
V.dashboard=()=>{const r=resumo(mes);setTimeout(()=>{
const ms=[...Array(6)].map((_,i)=>ym(addM(mes+'-01',i-5))),rs=ms.map(resumo);
mk('c1','bar',ms.map(mlabel),[{label:'Entrou',data:rs.map(x=>x.rec),backgroundColor:'#1E7A4F',borderRadius:6},{label:'Saiu',data:rs.map(x=>x.desp),backgroundColor:'#C75B39',borderRadius:6}]);
mk('c2','line',ms.map(mlabel),[{label:'Resultado do mês',data:rs.map(x=>x.rec-x.desp),borderColor:'#277A78',backgroundColor:'#277A7833',fill:true,tension:.35,pointRadius:3,pointBackgroundColor:'#FFFCF5'}]);
const pc=porCat(r.D);mk('c3','doughnut',Object.keys(pc),[{data:Object.values(pc),backgroundColor:Object.keys(pc).map(corCat),borderColor:'#FFFCF5',borderWidth:3}]);
mk('c4','bar',db.cartoes.map(c=>c.nome),[{label:'Gasto no mês',data:db.cartoes.map(c=>sum(r.D.filter(l=>l.cartao===c.id).map(l=>l.valor))),backgroundColor:db.cartoes.map(c=>c.cor)}])},0);
const rec=[...db.lanc].sort((a,b)=>b.data.localeCompare(a.data)).slice(0,6);
return `<div class="bar"><h2>Seu mês em resumo</h2>${mesBar()}</div>${guiaHtml()}
<section class="hero"><div class="hero-top"><span class="hero-label">Saldo disponível hoje</span><button class="eye-btn" aria-pressed="${valoresOcultos}" onclick="toggleValores()"><i data-lucide="${valoresOcultos?'eye':'eye-off'}"></i>${valoresOcultos?'Mostrar valores':'Ocultar valores'}</button></div><span class="hero-value">${brl(r.saldo)}</span><p>Considerando o que ainda falta pagar e as faturas em aberto, a previsão para fechar o mês é <b>${brl(r.prev)}</b>.</p><div class="quick-actions"><button class="expense" onclick="editLanc('despesa')">+ Nova despesa</button><button class="income" onclick="editLanc('receita')">+ Nova receita</button></div></section>${alertasHtml()}
<div class="grid">${kpi('Entrou no mês',r.rec,'g')+kpi('Saiu no mês',r.desp,'r')+kpi('Já pago',r.pagas)+kpi('Ainda falta pagar',r.pend,'y')+kpi('Investimentos',r.invest)+kpi('Faturas em aberto',r.faturas)}</div>
<div class="grid2"><div class="card"><h3>Para onde o dinheiro foi</h3><p class="card-sub">Suas despesas do mês, por categoria.</p><canvas id="c3"></canvas></div><div class="card"><h3>Entrou e saiu</h3><p class="card-sub">Comparando os últimos seis meses.</p><canvas id="c1"></canvas></div><div class="card"><h3>Como o mês costuma fechar</h3><p class="card-sub">Receitas menos despesas, mês a mês.</p><canvas id="c2"></canvas></div><div class="card"><h3>Gastos no cartão</h3><p class="card-sub">Quanto você usou de cada cartão neste mês.</p><canvas id="c4"></canvas></div></div>
<div class="card"><div class="section-head"><h3>Últimas movimentações</h3><a href="#lancamentos">Ver todas</a></div>${tabela(rec,false)}</div>`};
function mk(id,type,labels,datasets){const el=document.getElementById(id);if(!el||!window.Chart)return;Chart.defaults.color='#5F6F66';Chart.defaults.borderColor='#E3DCCB';Chart.defaults.font.family='"Avenir Next",system-ui,sans-serif';charts.push(new Chart(el,{type,data:{labels,datasets},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},scales:type==='doughnut'?{}:{x:{ticks:{autoSkip:true,maxTicksLimit:6,maxRotation:0,font:{size:10}}},y:{ticks:{maxTicksLimit:5,font:{size:10},callback:v=>valoresOcultos?'•••':'R$ '+Number(v).toLocaleString('pt-BR')}}},plugins:{tooltip:{callbacks:{label:c=>` ${c.dataset.label||c.label}: ${brl(c.parsed.y??c.parsed)}`}},legend:{position:'bottom',labels:{boxWidth:12,font:{size:11}},display:type!=='line'&&datasets.length>0&&(datasets.length>1||type==='doughnut')}}}}))}
function tabela(L,acoes=true){if(!L.length)return'<p class="mut">Nada por aqui ainda. Quando você registrar uma receita ou despesa, ela aparece nesta lista.</p>';
return `<div class="tw"><table><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Valor</th><th>Status</th>${acoes?'<th></th>':''}</tr>${L.map(l=>{const st=atrasada(l)?'<span class="tag r">Atrasada</span>':paga(l)?`<span class="tag g">${l.tipo==='receita'?'Recebida':'Paga'}</span>`:'<span class="tag y">Pendente</span>';
const p=l.parc?` <span class="tag">${l.parc}/${l.totParc} · faltam ${l.totParc-l.parc}</span>`:'',k=l.cartao?` <span class="tag" style="color:${cartao(l.cartao)?.cor}">${esc(cartao(l.cartao)?.nome)}</span>`:'';
return `<tr><td data-label="Data">${br(l.data)}</td><td data-label="Descrição">${esc(l.desc)}${p}${k}${l.demo?' <span class="tag y">exemplo</span>':''}</td><td data-label="Categoria"><span class="cat"><i style="background:${corCat(l.cat)}"></i>${esc(l.cat)}</span></td><td data-label="Valor" class="${l.tipo==='receita'?'g':'r'}">${l.tipo==='receita'?'+':'−'} ${brl(l.valor)}</td><td data-label="Status">${st}</td>${acoes?`<td class="actions">${l.cartao?'':`<button class="s" onclick="pagar('${l.id}')">${paga(l)?'Desfazer':l.tipo==='receita'?'Receber':'Pagar'}</button> `}<button class="s" onclick="editLanc('${l.tipo}','${l.id}')">Editar</button> <button class="s d" onclick="delLanc('${l.id}')">Excluir</button></td>`:''}</tr>`}).join('')}</table></div>`}
V.lancamentos=()=>{let L=db.lanc.filter(l=>ym(l.data)===mes&&(!filtro.tipo||l.tipo===filtro.tipo)&&(!filtro.q||l.desc.toLowerCase().includes(filtro.q.toLowerCase())||l.cat.toLowerCase().includes(filtro.q.toLowerCase()))).sort((a,b)=>b.data.localeCompare(a.data));
return `<div class="bar"><h2>Movimentações</h2>${mesBar()}<button class="income" onclick="editLanc('receita')">+ Receita</button><button class="expense" onclick="editLanc('despesa')">+ Despesa</button><button onclick="importarEmail()">Importar do e-mail</button></div>
<div class="bar"><select onchange="filtro.tipo=this.value;render()">${opts([['','Todos'],['receita','Receitas'],['despesa','Despesas']],filtro.tipo)}</select><input type="search" inputmode="search" aria-label="Pesquisar descrição ou categoria" placeholder="Pesquisar descrição ou categoria" value="${esc(filtro.q)}" onchange="filtro.q=this.value;render()"></div><div class="card">${tabela(L)}</div>`};
V.cartoes=()=>`<div class="bar"><h2>Cartões</h2><button class="p" onclick="editCartao()">+ Cartão</button></div>`+(db.cartoes.map(c=>{const us=usadoCartao(c.id),ms=[...new Set(db.lanc.filter(l=>l.cartao===c.id).map(fatMes))].sort();
return `<div class="card" style="border-left:5px solid ${c.cor};margin-bottom:14px"><div class="bar"><h3 style="margin:0;margin-right:auto">${esc(c.nome)} <span class="mut">${esc(c.banco||'')} ${esc(c.bandeira||'')}</span></h3><button class="s" onclick="editCartao('${c.id}')">Editar</button><button class="s d" onclick="delCartao('${c.id}')">Excluir</button></div>
<p>Limite ${brl(c.limite)} · Em uso <b class="r">${brl(us)}</b> · Disponível <b class="g">${brl(c.limite-us)}</b> · Fecha dia ${c.fecha}, vence dia ${c.vence}</p><div class="prog"><i style="width:${Math.min(100,c.limite?us/c.limite*100:0)}%"></i></div>
<div class="tw"><table><tr><th>Fatura</th><th>Vencimento</th><th>Total</th><th>Situação</th><th></th></tr>${ms.map(m=>{const p=fatPaga(c.id,m),vc=addM(m+'-'+String(c.vence).padStart(2,'0'),+c.vence<=+c.fecha?1:0);return `<tr><td data-label="Fatura">${mlabel(m)}</td><td data-label="Vencimento">${br(vc)}</td><td data-label="Total">${brl(faturaTotal(c.id,m))}</td><td data-label="Situação">${p?'<span class="tag g">Paga</span>':'<span class="tag y">Em aberto</span>'}</td><td class="actions">${p?`<button class="s" onclick="desfazerFat('${c.id}','${m}')">Desfazer</button>`:`<button class="s p" onclick="pagarFatura('${c.id}','${m}')">Pagar fatura</button>`}</td></tr>`}).join('')||'<tr><td colspan="5" class="mut">Sem compras. Lance uma despesa escolhendo este cartão.</td></tr>'}</table></div></div>`}).join('')||'<p class="mut">Nenhum cartão cadastrado.</p>')+`<p class="mut">Compras no cartão contam como despesa na data da compra. Pagar a fatura apenas baixa o saldo da conta, sem nova despesa.</p>`;
V.contas=()=>`<div class="bar"><h2>Contas</h2><button onclick="transferir()">Transferir</button><button class="p" onclick="editConta()">+ Conta</button></div><div class="grid">${db.contas.map(c=>`<div class="card kpi"><small>${esc(c.nome)}${c.demo?' (exemplo)':''}</small><b>${brl(saldoConta(c))}</b><div class="row" style="justify-content:flex-start"><button class="s" onclick="editConta('${c.id}')">Editar</button><button class="s d" onclick="delConta('${c.id}')">Excluir</button></div></div>`).join('')}</div>
<div class="card"><h3>Histórico de transferências</h3>${db.transf.length?`<div class="tw"><table><tr><th>Data</th><th>De</th><th>Para</th><th>Valor</th><th></th></tr>${[...db.transf].reverse().map(t=>`<tr><td data-label="Data">${br(t.data)}</td><td data-label="De">${esc(conta(t.de)?.nome)}</td><td data-label="Para">${esc(conta(t.para)?.nome)}</td><td data-label="Valor">${brl(t.valor)}</td><td class="actions"><button class="s d" onclick="if(ask('Excluir transferência?')){db.transf=db.transf.filter(x=>x.id!=='${t.id}');save()}">Excluir</button></td></tr>`).join('')}</table></div>`:'<p class="mut">Nenhuma transferência. Transferências não entram como receita nem despesa.</p>'}</div>`;
V.planejamento=()=>{const r=resumo(mes),pc=porCat(r.D),al=p=>p>=100?'r':p>=90?'y':p>=75?'y':p>=50?'b':'g';
const tot=db.meta.limite,pt=tot?r.desp/tot*100:0;
return `<div class="bar"><h2>Metas e limites</h2>${mesBar()}<button class="p" onclick="metas()">Definir metas</button></div>
<div class="grid">${kpi('Meta de economia',db.meta.eco)+kpi('Economizado no mês',r.rec-r.desp,r.rec-r.desp>=db.meta.eco?'g':'y')+kpi('Reserva desejada',db.meta.reserva)}</div>
${tot?`<div class="card" style="margin-bottom:14px"><b>Limite de gastos: ${brl(r.desp)} de ${brl(tot)} (${pt.toFixed(0)}%)</b><div class="prog"><i style="width:${Math.min(100,pt)}%;background:var(--${al(pt)==='r'?'red':al(pt)==='y'?'yellow':'blue'})"></i></div></div>`:''}
<div class="card"><h3>Orçamento por categoria</h3><div class="tw"><table><tr><th>Categoria</th><th>Gasto</th><th>Orçamento</th><th>Uso</th><th></th></tr>${CD.map(c=>{const g=pc[c]||0,o=db.orc[c]||0,p=o?g/o*100:0;return `<tr><td data-label="Categoria">${c}</td><td data-label="Gasto">${brl(g)}</td><td data-label="Orçamento">${o?brl(o):'—'}</td><td data-label="Uso" style="min-width:120px">${o?`<span class="${al(p)}">${p.toFixed(0)}%${p>=100?' · estourado':p>=90?' · 90%':p>=75?' · 75%':p>=50?' · 50%':''}</span><div class="prog"><i style="width:${Math.min(100,p)}%"></i></div>`:''}</td><td class="actions"><button class="s" onclick="orc('${c}')">Definir orçamento</button></td></tr>`}).join('')}</table></div></div>`};
function orc(c){form('Orçamento: '+c,[{k:'v',l:'Valor mensal (R$, 0 remove)',t:'number',v:db.orc[c]||0}],v=>{const n=parseFloat(v.v)||0;if(n>0)db.orc[c]=n;else delete db.orc[c];save()})}
function metas(){form('Metas do mês',[{k:'eco',l:'Meta de economia mensal (R$)',t:'number',v:db.meta.eco},{k:'limite',l:'Limite total de gastos (R$)',t:'number',v:db.meta.limite},{k:'reserva',l:'Reserva financeira desejada (R$)',t:'number',v:db.meta.reserva}],v=>{db.meta={eco:+v.eco||0,limite:+v.limite||0,reserva:+v.reserva||0};save()})}
V.relatorios=()=>{const L=db.lanc.filter(l=>ym(l.data)>=rel.de&&ym(l.data)<=rel.ate),R=L.filter(l=>l.tipo==='receita'),D=L.filter(l=>l.tipo==='despesa'),pr=porCat(R),pd=porCat(D);
const t=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<tr><td data-label="Categoria">${esc(k)}</td><td data-label="Total">${brl(v)}</td></tr>`).join('')||'<tr><td class="mut">Sem dados</td></tr>';
return `<div class="bar"><h2>Resumo por período</h2><input type="month" aria-label="Mês inicial" value="${rel.de}" onchange="rel.de=this.value;render()"><input type="month" aria-label="Mês final" value="${rel.ate}" onchange="rel.ate=this.value;render()"><button class="p" onclick="csv()">Exportar CSV</button></div>
<div class="grid">${kpi('Receitas',sum(R.map(l=>l.valor)),'g')+kpi('Despesas',sum(D.map(l=>l.valor)),'r')+kpi('Resultado',sum(R.map(l=>l.valor))-sum(D.map(l=>l.valor)),'b')+kpi('Despesas pagas',sum(D.filter(paga).map(l=>l.valor)))+kpi('Despesas pendentes',sum(D.filter(l=>!paga(l)).map(l=>l.valor)),'y')}</div>
<div class="grid2"><div class="card"><h3>Receitas por categoria</h3><table>${t(pr)}</table></div><div class="card"><h3>Despesas por categoria</h3><table>${t(pd)}</table></div></div>`};
function baixar(nome,txt,mime){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:mime}));a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function csv(){const L=db.lanc.filter(l=>ym(l.data)>=rel.de&&ym(l.data)<=rel.ate).sort((a,b)=>a.data.localeCompare(b.data));
baixar(`relatorio_${rel.de}_${rel.ate}.csv`,'\uFEFFData;Tipo;Descrição;Categoria;Valor;Status;Cartão\n'+L.map(l=>[br(l.data),l.tipo,'"'+l.desc.replace(/"/g,'""')+'"',l.cat,l.valor.toFixed(2).replace('.',','),paga(l)?'paga/recebida':'pendente',cartao(l.cartao)?.nome||''].join(';')).join('\n'),'text/csv')}
V.backup=()=>`<h2>Seus dados</h2><div class="card" style="display:grid;gap:12px;max-width:520px"><p class="mut">Tudo fica salvo neste aparelho, sem conta e sem nuvem. Baixe uma cópia de vez em quando para não perder seu histórico se trocar de celular.</p>
<button class="p" onclick="baixar('meu-financeiro-backup-'+today()+'.json',JSON.stringify(db,null,2),'application/json')">Baixar uma cópia dos meus dados</button>
<button onclick="importarEmail()">Colar uma conta recebida por e-mail</button><label>Importar contas encontradas no e-mail (arquivo)<input type="file" accept=".json" onchange="importarContas(this.files[0])"></label><label>Trazer uma cópia de volta<input type="file" accept=".json" onchange="importar(this.files[0])"></label>
<button onclick="removerDemo()">Apagar os dados de exemplo</button><button class="d" onclick="if(ask('Apagar TODOS os dados? Baixe um backup antes.')&&ask('Tem certeza? Isso não pode ser desfeito.')){db={v:VER,contas:[{id:uid(),nome:'Minha conta',ini:0}],cartoes:[],lanc:[],transf:[],pagFat:[],orc:{},meta:{eco:0,limite:0,reserva:0}};save()}">Apagar tudo</button></div>`;
function importar(f){if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d||typeof d.v!=='number'||!Array.isArray(d.lanc)||!Array.isArray(d.contas)||!Array.isArray(d.cartoes))throw Error('arquivo não é um backup do Meu Financeiro');
if(d.lanc.some(l=>!l.id||!(l.valor>0)||!l.data))throw Error('há lançamentos inválidos');
if(!ask(`Restaurar backup com ${d.lanc.length} lançamentos? Os dados atuais serão substituídos.`))return;localStorage.setItem(KEY+'_antes',JSON.stringify(db));db=migrate(d);save()}catch(e){alert('Backup inválido: '+e.message)}};r.readAsText(f)}
/* ===== shell ===== */
const MENU=[['dashboard','Início','home'],['lancamentos','Movimentos','arrow-left-right'],['cartoes','Cartões','credit-card'],['contas','Contas','wallet'],['planejamento','Metas','target'],['relatorios','Relatórios','bar-chart-3'],['backup','Dados','database']];
function render(){charts.forEach(c=>c.destroy());charts=[];const p=(location.hash.slice(1)||'dashboard');const v=V[p]?p:'dashboard';
$('#nav').innerHTML='<h1><i data-lucide="piggy-bank"></i><span>Meu<br>Financeiro</span></h1>'+MENU.map(m=>`<a href="#${m[0]}" class="${m[0]===v?'on':''}" ${m[0]===v?'aria-current="page"':''}><i data-lucide="${m[2]}"></i>${m[1]}</a>`).join('');
$('#demo').innerHTML=db.lanc.some(l=>l.demo)||db.contas.some(c=>c.demo)?'<div class="ban"><span>Você está vendo dados de exemplo, só para conhecer o app.</span> <button class="s" onclick="removerDemo()">Começar com meus dados</button></div>':'';
$('#view').innerHTML=V[v]();window.lucide&&lucide.createIcons()}
addEventListener('hashchange',render);render();

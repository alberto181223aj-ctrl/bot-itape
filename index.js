const express = require('express');
const app = express();
app.use(express.json());
const U = process.env.EVOLUTION_API_URL;
const K = process.env.EVOLUTION_API_KEY;
const I = process.env.INSTANCE_NAME;
const PORT = process.env.PORT || 3000;
let vendidos = {'11':'*9781','15':'*1739','16':'*1739','44':'*7865','78':'*7865'};
let reservas = {};
function fmt(n){let s=String(n); if(s.length===1)s='0'+s; return s;}
function nums(t){let m=t.match(/\d+/g); if(!m)return[]; let a=[]; for(let x of m){let n=parseInt(x); if(n>=1&&n<=100&&a.indexOf(n)===-1)a.push(n);} return a;}
function disp(){let l=[]; for(let i=1;i<=100;i++){if(!vendidos[i]&&!reservas[i])l.push(i);} return l.join(', ');}
function pagos(){let l=[]; for(let n in vendidos)l.push(fmt(n)+' - '+vendidos[n]); if(!l.length)return 'Nenhum numero pago ainda'; return l.join('\n');}
async function env(tel,txt){try{let r=await fetch(U+'/message/sendText/'+I,{method:'POST',headers:{'Content-Type':'application/json','apikey':K},body:JSON.stringify({number:tel,text:txt})}); console.log('Resp: '+r.status+' '+(await r.text()));}catch(e){console.log('Erro: '+e.message);}}
async function listas(tel){await env(tel,'ITAPE DA SORTE - VENDIDOS\n\n'+pagos()+'\n\nVendidos: '+Object.keys(vendidos).length+' / 100\nPagos: '+Object.keys(vendidos).length+'\n\nDISPONIVEIS:\n'+disp());}
app.post('/webhook',async(req,res)=>{
res.send('ok');
try{
let d=req.body?(req.body.data||req.body):{};
let msg='';
if(d.message&&d.message.conversation)msg=d.message.conversation;
else if(d.message&&d.message.extendedTextMessage)msg=d.message.extendedTextMessage.text;
if(!msg)return;
let tel='';
if(d.key&&d.key.remoteJidAlt)tel=d.key.remoteJidAlt.replace('@s.whatsapp.net','').replace('@lid','');
else if(d.key&&d.key.remoteJid)tel=d.key.remoteJid.replace('@s.whatsapp.net','').replace('@lid','');
let nome=d.pushName||'Amigo';
let eu=d.key&&d.key.fromMe?true:false;
let baixo=msg.toLowerCase();
console.log('Chegou: '+nome+' '+tel+' '+msg);
if(eu&&baixo.indexOf('pago')!==-1){
let arr=[];
for(let n in reservas){if(reservas[n].telefone===tel)arr.push(n);}
if(!arr.length)return;
for(let n of arr){vendidos[n]=reservas[n].nome; delete reservas[n];}
let f=arr.map(fmt).join(', ');
await env(tel,'Pagamento confirmado, '+nome+'! Seus numeros sao: '+f+' Boa sorte!');
await listas(tel);
return;
}
if(eu)return;
if(baixo.indexOf('lista')!==-1||baixo.indexOf('disponivel')!==-1||baixo.indexOf('pagos')!==-1||baixo.indexOf('vendidos')!==-1){await listas(tel); return;}
if(baixo.indexOf('quero')!==-1||baixo.indexOf('numero')!==-1||baixo.indexOf('número')!==-1){
let ns=nums(msg);
if(!ns.length){await env(tel,'Oi '+nome+'! Me fala os numeros, ex: Quero numero 1, 2, 3'); return;}
let ja=ns.filter(n=>vendidos[n]);
if(ja.length){await env(tel,'Ops! Esses ja foram vendidos: '+ja.join(', ')); await listas(tel); return;}
let liv=ns.filter(n=>!vendidos[n]&&!reservas[n]);
for(let n of liv)reservas[n]={nome:nome,telefone:tel};
let f=liv.map(fmt).join(', ');
await env(tel,'Reservei pra voce: '+f+' Faz o Pix de R$'+(liv.length*5)+',00 para 15 99871-3782 e manda o comprovante aqui!');
await listas(tel);
}
}catch(e){console.log('Erro: '+e.message);}
});
app.get('/',(req,res)=>res.send('Bot ON'));
app.listen(PORT,()=>console.log('Bot ligado '+PORT));

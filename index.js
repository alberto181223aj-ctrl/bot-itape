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
function pagos(){let l=[]; for(let n in vendidos)l.push(fmt(n)+' - '+vendidos[n]); if(!l.length)return 'Nenhum numero pago ainda'; return l.join('  ');}
async function sendImg(tel,b64,titulo){await fetch(U+'/message/sendMedia/'+I,{method:'POST',headers:{'Content-Type':'application/json','apikey':K},body:JSON.stringify({number:tel,mediatype:'image',mimetype:'image/png',caption:titulo,media:b64})});}
async function envImg(tel,titulo,linhas,corHex){
try{
const Jimp = require('jimp');
let img = new Jimp(1000,700,corHex);
let fontBig = await Jimp.loadFont(Jimp.FONT_SANS_64_WHITE);
let font = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
img.print(fontBig,0,30,{text:'ITAPE DA SORTE',alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,80);
img.print(font,0,140,{text:titulo,alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,60);
let y=230;
for(let lin of linhas){img.print(font,0,y,{text:lin,alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,50); y+=55;}
let b64 = await img.getBase64Async(Jimp.MIME_PNG);
b64 = b64.split(',')[1];
await sendImg(tel,b64,titulo);
}catch(e){console.log('Erro img: '+e.message);}
}
async function envCartela(tel){
try{
const Jimp = require('jimp');
let img = new Jimp(1000,1150,0x0f5132ff);
let fontBig = await Jimp.loadFont(Jimp.FONT_SANS_64_WHITE);
let font = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
img.print(fontBig,0,20,{text:'ITAPE DA SORTE',alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,70);
img.print(font,0,90,{text:'Vendidos: '+Object.keys(vendidos).length+' / 100',alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,40);
for(let i=1;i<=100;i++){
let col=(i-1)%10; let lin=Math.floor((i-1)/10);
let px=20+col*96; let py=140+lin*96;
let cor = vendidos[i] ? 0xdc3545ff : (reservas[i] ? 0xffc107ff : 0x198754ff);
let quad = new Jimp(88,88,cor);
img.composite(quad,px,py);
img.print(font,px,py+25,{text:fmt(i),alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},88,40);
}
let b64 = await img.getBase64Async(Jimp.MIME_PNG);
b64 = b64.split(',')[1];
await sendImg(tel,b64,'Lista atualizada');
}catch(e){console.log('Erro cartela: '+e.message);}
}
async function listas(tel){await envImg(tel,'NUMEROS PAGOS',['Vendidos: '+Object.keys(vendidos).length+' / 100','',pagos()],0x0f5132ff); await envCartela(tel);}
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
if(eu&&baixo.indexOf('pago')!==-1){
let arr=[];
for(let n in reservas){if(reservas[n].telefone===tel)arr.push(n);}
if(!arr.length)return;
for(let n of arr){vendidos[n]=reservas[n].nome; delete reservas[n];}
let f=arr.map(fmt).join(', ');
await envImg(tel,'PAGAMENTO CONFIRMADO',['Parabens, '+nome+'!','Seus numeros: '+f,'Boa sorte!'],0x198754ff);
await listas(tel);
return;
}
if(eu)return;
if(baixo.indexOf('lista')!==-1||baixo.indexOf('disponivel')!==-1||baixo.indexOf('pagos')!==-1||baixo.indexOf('vendidos')!==-1){await listas(tel); return;}
if(baixo.indexOf('quero')!==-1||baixo.indexOf('numero')!==-1||baixo.indexOf('número')!==-1){
let ns=nums(msg);
if(!ns.length){await envImg(tel,'OI, '+nome+'!',['Me fala os numeros que voce quer','Ex: Quero numero 1, 2, 3'],0x0f5132ff); return;}
let ja=ns.filter(n=>vendidos[n]);
if(ja.length){await envImg(tel,'OPS! JA VENDIDO',['Esses ja foram vendidos: '+ja.join(', '),'Escolha outros numeros'],0xdc3545ff); await listas(tel); return;}
let liv=ns.filter(n=>!vendidos[n]&&!reservas[n]);
for(let n of liv)reservas[n]={nome:nome,telefone:tel};
let f=liv.map(fmt).join(', ');
await envImg(tel,'RESERVADO!',['Numeros: '+f,'Pix: R$'+(liv.length*5)+',00','Para: 15 99871-3782','Manda o comprovante aqui!'],0xffc107ff);
await listas(tel);
}
}catch(e){console.log('Erro: '+e.message);}
});
app.get('/',(req,res)=>res.send('Bot ON'));
app.listen(PORT,()=>console.log('Bot ligado '+PORT));

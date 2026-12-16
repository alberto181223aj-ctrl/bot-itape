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
function pagosArr(){let l=[]; for(let n in vendidos)l.push(fmt(n)+' - '+vendidos[n]); if(!l.length)l.push('Nenhum numero pago ainda'); return l;}
async function sendImg(tel,b64,titulo){await fetch(U+'/message/sendMedia/'+I,{method:'POST',headers:{'Content-Type':'application/json','apikey':K},body:JSON.stringify({number:tel,mediatype:'image',mimetype:'image/png',caption:titulo,media:b64})});}
async function envImg(tel,titulo,linhas,corHex){
try{
const Jimp = require('jimp');
let altura = 280 + linhas.length*60;
let img = new Jimp(1000,altura,corHex);
let fontBig = await Jimp.loadFont(Jimp.FONT_SANS_64_WHITE);
let fontMed = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
img.print(fontBig,0,40,{text:'ITAPE DA SORTE',alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,80);
img.print(fontMed,0,140,{text:titulo,alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,50);
let y=220;
for(let lin of linhas){img.print(fontMed,0,y,{text:lin,alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,50); y+=55;}
let b64 = await img.getBase64Async(Jimp.MIME_PNG);
await sendImg(tel,b64.split(',')[1],titulo);
}catch(e){console.log('Erro img: '+e.message);}
}
async function envCartela(tel){
try{
const Jimp = require('jimp');
let img = new Jimp(1000,1280,0x0f5132ff);
let fontBig = await Jimp.loadFont(Jimp.FONT_SANS_64_WHITE);
let font = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
let fontSmall = await Jimp.loadFont(Jimp.FONT_SANS_16_WHITE);
img.print(fontBig,0,30,{text:'ITAPE DA SORTE',alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,70);
img.print(font,0,110,{text:'Vendidos: '+Object.keys(vendidos).length+' / 100',alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,40);
for(let i=1;i<=100;i++){
let col=(i-1)%10; let lin=Math.floor((i-1)/10);
let px=20+col*96; let py=170+lin*96;
let cor = vendidos[i] ? 0xdc3545ff : (reservas[i] ? 0xffc107ff : 0x198754ff);
let quad = new Jimp(88,88,cor);
img.composite(quad,px,py);
img.print(font,px,py+25,{text:fmt(i),alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},88,40);
}
img.print(font,0,1150,{text:'Verde = Disponivel   Vermelho = Pago',alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,40);
img.print(font,0,1195,{text:'Amarelo = Reservado',alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,40);
let b64 = await img.getBase64Async(Jimp.MIME_PNG);
await sendImg(tel,b64.split(',')[1],'Lista atualizada');
}catch(e){console.log('Erro cartela: '+e.message);}
}
async function listas(tel){
let arr = ['Vendidos: '+Object.keys(vendidos).length+' / 100',''];
for(let p of pagosArr()) arr.push(p);
await envImg(tel,'NUMEROS PAGOS',arr,0x0f5132ff);
await envCartela(tel);
}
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
else if(d.key&&d.key.remoteJid)tel=d.key.remoteJid.replace('@s.what

const express = require('express');
const app = express();
app.use(express.json());
const U = process.env.EVOLUTION_API_URL;
const K = process.env.EVOLUTION_API_KEY;
const I = process.env.INSTANCE_NAME;
const PORT = process.env.PORT || 3000;
let vendidos = {};
vendidos['11'] = '*9781';
vendidos['15'] = '*1739';
vendidos['16'] = '*1739';
vendidos['44'] = '*7865';
vendidos['78'] = '*7865';
let reservas = {};
function fmt(n){
let s = String(n);
if(s.length===1) s = '0'+s;
return s;
}
function nums(t){
let m = t.match(/\d+/g);
if(!m) return [];
let a = [];
for(let x of m){
let n = parseInt(x);
if(n>=1 && n<=100 && a.indexOf(n)===-1) a.push(n);
}
return a;
}
function pagosArr(){
let l = [];
for(let n in vendidos) l.push(fmt(n)+' - '+vendidos[n]);
if(!l.length) l.push('Nenhum pago ainda');
return l;
}
function limpaTel(s){
if(!s) return '';
let c = String.fromCharCode(64);
let p = s.split(c);
return p[0];
}
async function sendImg(tel,b64,titulo){
let url = U + '/message/sendMedia/' + I;
let body = {};
body.number = tel;
body.mediatype = 'image';
body.mimetype = 'image/png';
body.caption = titulo;
body.media = b64;
await fetch(url,{
method:'POST',
headers:{'Content-Type':'application/json','apikey':K},
body:JSON.stringify(body)
});
}
function trevo(img,cx,cy){
let verde = 0x22c55eff;
let pts = [[-22,-22],[22,-22],[-22,22],[22,22]];
for(let p of pts){
for(let y=-22;y<=22;y++){
for(let x=-22;x<=22;x++){
if(x*x+y*y<=484){
img.setPixelColor(verde,cx+p[0]+x,cy+p[1]+y);
}
}
}
}
for(let y=0;y<30;y++){
img.setPixelColor(verde,cx,cy+20+y);
}
}
async function envImg(tel,titulo,linhas,corHex){
try{
const Jimp = require('jimp');
let altura = 280 + linhas.length*60;
let img = new Jimp(1000,altura,corHex);
let f1 = await Jimp.loadFont(Jimp.FONT_SANS_64_WHITE);
let f2 = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
trevo(img,80,70);
trevo(img,920,70);
img.print(f1,0,40,{text:'ITAPE DA SORTE',alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,80);
img.print(f2,0,140,{text:titulo,alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,50);
let y = 220;
for(let lin of linhas){
img.print(f2,0,y,{text:lin,alignmentX:Jimp.HORIZONTAL_ALIGN_CENTER},1000,50);
y = y + 55;
}
let mime = Jimp.MIME_PNG;
let full = await img.getBase64Async(mime);
let partes

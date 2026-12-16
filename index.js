const express = require('express');
const app = express();
app.use(express.json());

const EVOLUTION_URL = process.env.EVOLUTION_API_URL;
const API_KEY = process.env.EVOLUTION_API_KEY;
const INSTANCE = process.env.INSTANCE_NAME;
const PORT = process.env.PORT || 3000;

let vendidos = {};
let reservas = {};

function extrairNumeros(texto) {
  const m = texto.match(/\d+/g);
  if (!m) return [];
  const unicos = [];
  for (let i = 0; i < m.length; i++) {
    const n = parseInt(m[i]);
    if (n >= 0 && n <= 99 && unicos.indexOf(n) === -1) unicos.push(n);
  }
  return unicos;
}

function fmt(n) {
  let s = String(n);
  if (s.length === 1) s = '0' + s;
  return s;
}

function listaDisponiveis() {
  let lista = [];
  for (let i = 0; i <= 99; i++) {
    if (!vendidos[i] && !reservas[i]) lista.push(fmt(i));
  }
  return lista.join(' ');
}

function listaPagos() {
  let lista = [];
  for (let n in vendidos) {
    lista.push(fmt(n) + ' - ' + vendidos[n]);
  }
  if (lista.length === 0) return 'Nenhum numero pago ainda';
  return lista.join('\n');
}

async function enviar(telefone, texto) {
  try {
    const url = EVOLUTION_URL + '/message/sendText/' + INSTANCE;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': API_KEY },
      body: JSON.stringify({ number: telefone, text: texto })
    });
    const txt = await r.text();
    console.log('Resposta Evolution: ' + r.status + ' ' + txt);
  } catch (e) { console.log('Erro enviar: ' + e.message); }
}

async function enviarListas(telefone) {
  await enviar(telefone, 'Numeros DISPONIVEIS: ' + listaDisponiveis());
  await enviar(telefone, 'Numeros PAGOS:\n' + listaPagos());
}

app.post('/webhook', async (req, res) => {
  res.send('ok');
  try {
    const data = req.body ? (req.body.data || req.body) : {};
    let msg = '';
    if (data.message && data.message.conversation) msg = data.message.conversation;
    else if (data.message && data.message.extendedTextMessage && data.message.extendedTextMessage.text) msg = data.message.extendedTextMessage.text;
    if (!msg) return;

    let telefone = '';
    if (data.key && data.key.remoteJidAlt) telefone = data.key.remoteJidAlt.replace('@s.whatsapp.net', '').replace('@lid', '');
    else if (data.key && data.key.remoteJid) telefone = data.key.remoteJid.replace('@s.whatsapp.net', '').replace('@lid', '');

    const nome = data.pushName || 'Amigo';
    const souEu = data.key && data.key.fromMe ? true : false;
    const texto = msg;
    const textoBaixo = texto.toLowerCase();

    console.log('Chegou: ' + nome + ' ' + telefone + ' ' + texto);

    if (souEu && textoBaixo.indexOf('pago') !== -1) {
      let numerosDaPessoa = [];
      for (let n in reservas) {
        if (reservas[n].telefone === telefone) numerosDaPessoa.push(n);
      }
      if (numerosDaPessoa.length === 0) return;
      for (let i = 0; i < numerosDaPessoa.length; i++) {
        const n = numerosDaPessoa[i];
        vendidos[n] = reservas[n].

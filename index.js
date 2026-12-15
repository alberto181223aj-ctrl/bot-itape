const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());

const EVOLUTION_URL = process.env.EVOLUTION_API_URL;
const EVOLUTION_KEY = process.env.EVOLUTION_API_KEY;
const INSTANCE = process.env.INSTANCE_NAME || 'ItapeDaSorte';

let vendas = [];

async function enviar(numero, texto) {
  try {
    await axios.post(`${EVOLUTION_URL}/message/sendText/${INSTANCE}`, {
      number: numero,
      text: texto
    }, { headers: { apikey: EVOLUTION_KEY } });
  } catch(e){ console.log('erro enviar', e.message) }
}

app.post('/webhook', async (req, res) => {
  try {
    const data = req.body?.data;
    const msg = data?.message?.conversation || data?.message?.extendedTextMessage?.text || '';
    const numero = data?.key?.remoteJid?.replace('@s.whatsapp.net','');
    if(!msg || !numero || data?.key?.fromMe) return res.sendStatus(200);
    const texto = msg.toLowerCase().trim();
    console.log('Recebido:', numero, msg);

    if(texto === '!quero' || texto === 'quero') {
      await enviar(numero, `🎰 *ITAPE DA SORTE* 🎰\n\nOlá! Quer comprar número da sorte?\n\nDigite *!numeros* para ver os números disponíveis\nDigite *!pago* para confirmar pagamento`);
    }
    else if(texto === '!numeros') {
      let livres = [];
      for(let i=1;i<=100;i++) if(!vendas.find(v=>v.numero===i)) livres.push(i);
      await enviar(numero, `🎲 *NÚMEROS DISPONÍVEIS:* \n\n${livres.join(', ')}\n\nDigite *!quero + número* ex: !quero 15`);
    }
    else if(texto.startsWith('!quero')) {
      const n = parseInt(texto.replace('!quero','').trim());
      if(!n || n<1 || n>100) return await enviar(numero, `Digite um número de 1 a 100. Ex: !quero 15`);
      if(vendas.find(v=>v.numero===n)) return await enviar(numero, `❌ Número ${n} já vendido! Digite !numeros para ver outros.`);
      vendas.push

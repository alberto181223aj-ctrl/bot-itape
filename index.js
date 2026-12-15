const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());
const URL = process.env.EVOLUTION_API_URL;
const KEY = process.env.EVOLUTION_API_KEY;
const INST = process.env.INSTANCE_NAME || 'ItapeDaSorte';
let vendas = [];
async function enviar(n, t) {
  try {
    await axios.post(${URL}/message/sendText/${INST}, { number: n, text: t }, { headers: { apikey: KEY } });
  } catch (e) { console.log(e.message) }
}
app.post('/webhook', async (req, res) => {
  const d = req.body?.data;
  const msg = d?.message?.conversation || d?.message?.extendedTextMessage?.text || '';
  const num = d?.key?.remoteJid?.replace('@s.whatsapp.net', '');
  if (!msg || !num || d?.key?.fromMe) return res.sendStatus(200);
  const t = msg.toLowerCase().trim();
  if (t === '!quero') await enviar(num, '🎰 ITAPE DA SORTE 🎰\nDigite !numeros para ver os números');
  else if (t === '!numeros') {
    let livres = [];
    for (let i = 1; i <= 100; i++) if (!vendas.find(v => v.numero === i)) livres.push(i);
    await enviar(num, '🎲 DISPONÍVEIS:\n' + livres.join(', ') + '\n\nDigite !quero 15 por exemplo');
  }
  else if (t.startsWith('!quero')) {
    const n = parseInt(t.replace('!quero', ''));
    if (!n) return await enviar(num, 'Digite ex: !quero 15');
    if (vendas.find(v => v.numero === n)) return await enviar(num, '❌ Número ' + n + ' já vendido!');
    vendas.push({ numero: n, comprador: num, pago: false });
    await enviar(num, '✅ RESERVADO! Número ' + n + '\nPix: SUA CHAVE PIX\nValor: R$ 5,00\nDepois digite !pago ' + n + '');
  }
  else if (t.startsWith('!pago')) {
    const n = parseInt(t.replace('!pago', ''));
    const v = vendas.find(v => v.numero === n && v.comprador === num);
    if (!v) return await enviar(num, 'Não achei sua reserva');
    v.pago = true;
    await enviar(num, '🎉 PAGO! Número ' + n + ' confirmado! Boa sorte! 🍀');
  }
  else if (t === '!lista') {
    let l = vendas.map(v => v.numero + ' - ' + v.pago ? 'Pago' : 'Aguardando').join('\n') || 'Nenhuma venda';
    await enviar(num, '📋 VENDAS:\n' + l);
  }
  res.sendStatus(200);
});
app.get('/', (req, res) => res.send('Bot Online!'));
app.listen(process.env.PORT || 3000, () => console.log('Rodando'));

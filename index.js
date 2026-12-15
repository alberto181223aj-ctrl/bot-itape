const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());
const URL = process.env.EVOLUTION_API_URL;
const KEY = process.env.EVOLUTION_API_KEY;
const INST = process.env.INSTANCE_NAME || 'itape-da-sorte';
let vendas = [];
async function enviar(n, t) {
  try {
    const link = URL + '/message/sendText/' + INST;
    await axios.post(link, { number: n, text: t }, { headers: { apikey: KEY } });
  } catch (e) { console.log(e.message) }
}
app.post('/webhook', async (req, res) => {
  const d = req.body && req.body.data;
  const msg = (d && d.message && (d.message.conversation || (d.message.extendedTextMessage && d.message.extendedTextMessage.text))) || '';
  const num = (d && d.key && d.key.remoteJid ? d.key.remoteJid.replace('@s.whatsapp.net', '') : '');
  if (!msg || !num || (d.key && d.key.fromMe)) return res.sendStatus(200);
  const t = msg.toLowerCase().trim();
  if (t === '!quero') {
    await enviar(num, '🎰 ITAPE DA SORTE 🎰\nDigite !numeros para ver os números');
  } else if (t === '!numeros') {
    let livres = [];
    for (let i = 1; i <= 100; i++) {
      let achou = false;
      for (let v of vendas) if (v.numero === i) achou = true;
      if (!achou) livres.push(i);
    }
    await enviar(num, '🎲 DISPONIVEIS:\n' + livres.join(', ') + '\n\nDigite !quero 15 por exemplo');
  } else if (t.indexOf('!quero') === 0) {
    const n = parseInt(t.replace('!quero', ''));
    if (!n) return await enviar(num, 'Digite ex: !quero 15');
    let existe = false;
    for (let v of vendas) if (v.numero === n) existe = true;
    if (existe) return await enviar(num, 'Numero ' + n + ' ja vendido!');
    vendas.push({ numero: n, comprador: num, pago: false });
    await enviar(num, '✅ RESERVADO! Numero ' + n + '\nPix: 15 99871-3782\nNome: Alberto Apo Oliveira\nValor: R$ 5,00\nDepois digite !pago ' + n);
  } else if (t.indexOf('!pago') === 0) {
    const n = parseInt(t.replace('!pago', ''));
    let v = null;
    for (let x of vendas) if (x.numero === n && x.comprador === num) v = x;
    if (!v) return await enviar(num, 'Nao achei sua reserva');
    v.pago = true;
    await enviar(num, '🎉 PAGO! Numero ' + n + ' confirmado! Boa sorte!');
  } else if (t === '!lista') {
    let l = 'Nenhuma venda';
    if (vendas.length > 0) {
      l = '';
      for (let v of vendas) l = l + v.numero + ' - ' + (v.pago ? 'Pago' : 'Aguardando') + '\n';
    }
    await enviar(num, '📋 VENDAS:\n' + l);
  }
  res.sendStatus(200);
});
app.get('/', function (req, res) { res.send('Bot Online!'); });
app.listen(process.env.PORT || 3000, function () { console.log('Rodando'); });

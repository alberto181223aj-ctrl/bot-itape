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
    await enviar(num, '🎰 ITAPE DA SORTE 🎰\nDigite !numeros para ver os números\nDigite !meus para ver seus números');
  } else if (t === '!numeros') {
    let livres = [];
    for (let i = 1; i <= 100; i++) {
      let achou = false;
      for (let v of vendas) if (v.numero === i) achou = true;
      if (!achou) livres.push(i);
    }
    await enviar(num, '🎲 DISPONIVEIS:\n' + livres.join(', ') + '\n\nDigite !quero 15 por exemplo\nDigite !meus para ver os seus');
  } else if (t === '!meus') {
    let meus = [];
    for (let v of vendas) if (v.comprador === num) meus.push(v.numero + ' - ' + (v.pago ? 'Pago ✅' : 'Aguardando pagamento ⏳'));
    if (meus.length === 0) return await enviar(num, 'Você ainda não reservou nenhum número.\nDigite !numeros para ver os disponíveis');
    await enviar(num, '🎟️ SEUS NUMEROS:\n' + meus.join('\n') + '\n\nPix: 15 99871-3782\nValor: R$ 5,00 cada');
  } else if (t.indexOf('!quero') === 0) {
    let parte = t.replace('!quero', '').trim();
    let lista = parte.split(',').map(function (s) { return parseInt(s.trim()); }).filter(function (n) { return n && n >= 1 && n <= 100; });
    if (lista.length === 0) return await enviar(num, 'Digite ex: !quero 15 ou !quero 15,2,3,4');
    let ja = [];
    let novos = [];
    for (let n of lista) {
      let existe = false;
      for (let v of vendas) if (v.numero === n) existe = true;
      if (existe) ja.push(n); else novos.push(n);
    }
    for (let n of novos) vendas.push({ numero: n, comprador: num, pago: false });
    let texto = '';
    if (novos.length > 0) texto += '✅ RESERVADO! Numeros: ' + novos.join(', ') + '\nSeu numero: ' + num + '\nPix: 15 99871-3782\nNome: Alberto Apo Oliveira\nValor total: R$ ' + (novos.length * 5) + ',00\nDepois digite !pago ' + novos.join(',');
    if (ja.length > 0) texto += '\n\n⚠️ Ja vendidos: ' + ja.join(', ');
    await enviar(num, texto);
  } else if (t.indexOf('!pago') === 0) {
    let parte = t.replace('!pago', '').trim();
    let lista = parte.split(',').map(function (s) { return parseInt(s.trim()); }).filter(function (n) { return n; });
    let ok = [];
    for (let n of lista) {
      for (let v of vendas) if (v.numero === n && v.comprador === num) { v.pago = true; ok.push(n); }
    }
    if (ok.length === 0) return await enviar(num, 'Nao achei sua reserva');
    await enviar(num, '🎉 PAGO! Numeros ' + ok.join(', ') + ' confirmados! Boa sorte!');
  } else if (t === '!lista') {
    if (vendas.length === 0) return await enviar(num, 'Nenhuma venda ainda');
    let l = '🎰 ITAPE DA SORTE - VENDIDOS 🎰\n\n';
    let pagos = 0;
    for (let v of vendas) {
      let fim = v.comprador.slice(-4);
      let icone = v.pago ? '✅' : '⏳';
      let status = v.pago ? 'Pago' : 'Aguardando';
      if (v.pago) pagos++;
      l = l + icone + ' ' + v.numero + ' - *' + fim + ' - ' + status + '\n';
    }
    l = l + '\n📊 Vendidos: ' + vendas.length + ' / 100\n✅ Pagos: ' + pagos + '\n\nQuer comprar? Chama no privado 15 99871-3782 e digite !numeros';
    await enviar(num, l);
  }
  res.sendStatus(200);
});
app.get('/', function (req, res) { res.send('Bot Online!'); });
app.listen(process.env.PORT || 3000, function () { console.log('Rodando'); });

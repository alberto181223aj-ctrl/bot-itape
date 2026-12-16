const express = require('express');
const app = express();
app.use(express.json());

const EVOLUTION_URL = process.env.EVOLUTION_API_URL;
const API_KEY = process.env.EVOLUTION_API_KEY;
const INSTANCE = process.env.INSTANCE_NAME;
const PORT = process.env.PORT || 3000;

// Memoria - vendidos e reservas
let vendidos = {}; // numero -> nome
let reservas = {}; // numero -> { nome, telefone }

function extrairNumeros(texto) {
  const m = texto.match(/\d+/g);
  if (!m) return [];
  return [...new Set(m.map(n => parseInt(n)).filter(n => n >= 0 && n <= 99))];
}

function listaDisponiveis() {
  let lista = [];
  for (let i = 0; i <= 99; i++) {
    if (!vendidos[i] && !reservas[i]) lista.push(String(i).padStart(2, '0'));
  }
  return lista.join(' ');
}

async function enviar(telefone, texto) {
  try {
    await fetch(${EVOLUTION_URL}/message/sendText/${INSTANCE}, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': API_KEY },
      body: JSON.stringify({ number: telefone, text: texto })
    });
  } catch (e) { console.log('Erro enviar:', e.message); }
}

// Recebe mensagem do Evolution
app.post('/webhook', async (req, res) => {
  res.send('ok');
  try {
    const data = req.body?.data || req.body;
    const msg = data?.message?.conversation || data?.message?.extendedTextMessage?.text || '';
    if (!msg) return;

    const telefone = (data?.key?.remoteJid || '').replace('@s.whatsapp.net', '');
    const nome = data?.pushName || 'Amigo';
    const souEu = !!data?.key?.fromMe;
    const texto = msg;
    const textoBaixo = texto.toLowerCase();

    console.log('Chegou:', nome, telefone, texto);

    // 1. VOCE ESCREVEU "pago ok" NO CHAT DA PESSOA
    if (souEu && textoBaixo.includes('pago')) {
      let numerosDaPessoa = [];
      for (let n in reservas) {
        if (reservas[n].telefone === telefone) numerosDaPessoa.push(n);
      }
      if (numerosDaPessoa.length === 0) return;
      numerosDaPessoa.forEach(n => {
        vendidos[n] = reservas[n].nome;
        delete reservas[n];
      });
      const numsFmt = numerosDaPessoa.map(n => String(n).padStart(2,'0')).join(', ');
      await enviar(telefone, ✅ Pagamento confirmado, ${nome}! Seus números são: ${numsFmt} 🍀 Boa sorte!);
      return;
    }

    // Ignora mensagem sua que nao e pago
    if (souEu) return;

    // 2. PESSOA FALA "Quero numero 1,2,3"
    if (textoBaixo.includes('quero') || textoBaixo.includes('numero') || textoBaixo.includes('número')) {
      const nums = extrairNumeros(texto);
      if (nums.length === 0) {
        await enviar(telefone, Oi ${nome}! Me fala os números que você quer, ex: Quero número 1, 2, 3);
        return;
      }
      const jaVendidos = nums.filter(n => vendidos[n]);
      if (jaVendidos.length > 0) {
        await enviar(telefone, Ops! Esses já foram vendidos: ${jaVendidos.join(', ')}. Disponíveis: ${listaDisponiveis()});
        return;
      }
      const livres = nums.filter(n => !vendidos[n] && !reservas[n]);
      livres.forEach(n => reservas[n] = { nome, telefone });
      const total = livres.length * 5;
      const numsFmt = livres.map(n => String(n).padStart(2,'0')).join(', ');
      await enviar(telefone, ✅ Reservei pra você: ${numsFmt}\nFaz o Pix de R$${total},00 para 15 99871-3782 e manda o comprovante aqui!);
    }
  } catch (e) { console.log('Erro webhook:', e.message); }
});

app.get('/', (req, res) => res.send('Bot Itape da Sorte ON'));
app.listen(PORT, () => console.log('Bot ligado na porta ' + PORT));

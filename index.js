// BOT ITAPE DA SORTE - MODO SIMPLES
// Pessoa fala: Quero número 1,2,3
// Você fala: pago ok

const vendidos = {}; // numero -> nome
const reservas = {}; // numero -> { nome, telefone }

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

function textoListaParaGrupo() {
  let vendidosTxt = '';
  for (let n in vendidos) {
    vendidosTxt += \n${String(n).padStart(2,'0')} - ${vendidos[n]};
  }
  if (!vendidosTxt) vendidosTxt = '\nNenhum ainda';
  return 🎰 LISTA ATUALIZADA - ITAPE DA SORTE 🍀\nPrêmio: R$300,00 - Só R$5,00\n\n✅ VENDIDOS:${vendidosTxt}\n\n🟢 DISPONÍVEIS:\n${listaDisponiveis()}\n\nPra comprar, chama no privado: 15 99871-3782;
}

// ESSA FUNÇÃO É CHAMADA QUANDO CHEGA MENSAGEM
async function aoReceberMensagem({ nome, telefone, texto, enviar, souEu }) {

  const textoBaixo = texto.toLowerCase();

  // 1. VOCÊ ESCREVEU "pago ok" NO CHAT DA PESSOA
  if (souEu && textoBaixo.includes('pago')) {
    // Pega a reserva dessa pessoa
    let numerosDaPessoa = [];
    for (let n in reservas) {
      if (reservas[n].telefone === telefone) numerosDaPessoa.push(n);
    }
    if (numerosDaPessoa.length === 0) return;

    numerosDaPessoa.forEach(n => {
      vendidos[n] = reservas[n].nome;
      delete reservas[n];
    });

    const numsFormatados = numerosDaPessoa.map(n => String(n).padStart(2,'0')).join(', ');

    // Manda só pra ela os números dela
    await enviar(✅ Pagamento confirmado, ${nome}! Seus números são: ${numsFormatados} 🍀 Boa sorte!);

    // Manda pra VOCÊ a lista nova pronta pra colar no grupo
    // Aqui você vai receber a lista atualizada
    console.log('LISTA NOVA PARA O GRUPO:\n' + textoListaParaGrupo());
    return;
  }

  // 2. PESSOA FALA "Quero número 1,2,3"
  if (textoBaixo.includes('quero') || textoBaixo.includes('numero') || textoBaixo.includes('número')) {
    const nums = extrairNumeros(texto);
    if (nums.length === 0) {
      await enviar(Oi ${nome}! Me fala os números que você quer, ex: Quero número 1, 2, 3);
      return;
    }

    const jaVendidos = nums.filter(n => vendidos[n]);
    const jaReservados = nums.filter(n => reservas[n] && reservas[n].telefone !== telefone);
    const livres = nums.filter(n => !vendidos[n] && !reservas[n]);

    if (jaVendidos.length > 0) {
      await enviar(Ops! Esses já foram vendidos: ${jaVendidos.join(', ')}. Disponíveis: ${listaDisponiveis()});
      return;
    }
    if (jaReservados.length > 0) {
      await enviar(Esses já estão reservados: ${jaReservados.join(', ')}. Escolhe outros!);
      return;
    }

    livres.forEach(n => reservas[n] = { nome, telefone });
    const total = livres.length * 5;
    const numsFmt = livres.map(n => String(n).padStart(2,'0')).join(', ');

    await enviar(✅ Reservei pra você: ${numsFmt}\nFaz o Pix de R$${total},00 para 15 99871-3782 e manda o comprovante aqui!);
  }
}

module.exports = { aoReceberMensagem };

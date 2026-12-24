/**
 * Wiki de classes do Tormenta RPG 1.3.
 * Guarda nesta planilha as classes criadas no site e devolve para ele.
 * @OnlyCurrentDoc
 */

var CLASSES = 'Classes';
var HISTORICO = 'Histórico';
var COLUNAS_CLASSES = ['ID', 'Nome', 'Família', 'Tipo', 'Criada por', 'Frase', 'BBA', 'Versão', 'Atualizada em', 'Última edição por', 'Situação', 'Dados 1', 'Dados 2', 'Dados 3', 'Dados 4'];
var COLUNAS_HISTORICO = ['Data', 'ID', 'Nome', 'Versão', 'Editada por', 'O que mudou', 'Dados 1', 'Dados 2', 'Dados 3', 'Dados 4'];
var PARTES = 4;
var TAMANHO_PARTE = 45000; // Uma célula aceita até 50 mil caracteres.
var LIMITE_POR_HORA = 60;

/* ---------- na planilha ---------- */

/** Execute uma vez, para criar as abas. Rodar de novo não apaga nada. */
function configurar() {
  var planilha = SpreadsheetApp.getActiveSpreadsheet();
  prepararAba(planilha, CLASSES, COLUNAS_CLASSES);
  prepararAba(planilha, HISTORICO, COLUNAS_HISTORICO);
  var regra = SpreadsheetApp.newDataValidation().requireValueInList(['Ativa', 'Oculta'], true).build();
  var aba = planilha.getSheetByName(CLASSES);
  aba.getRange(2, COLUNAS_CLASSES.indexOf('Situação') + 1, aba.getMaxRows() - 1, 1).setDataValidation(regra);
}

function prepararAba(planilha, nome, colunas) {
  var aba = planilha.getSheetByName(nome) || planilha.insertSheet(nome);
  if (aba.getLastRow() > 0) return;
  // Texto puro: impede que um nome vire data, número ou fórmula.
  colunas.forEach(function (coluna, i) {
    if (coluna !== 'Data' && coluna !== 'Atualizada em') aba.getRange(1, i + 1, aba.getMaxRows(), 1).setNumberFormat('@');
  });
  aba.getRange(1, 1, 1, colunas.length).setValues([colunas]).setFontWeight('bold');
  aba.setFrozenRows(1);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Wiki')
    .addItem('Voltar para a versão selecionada', 'voltarVersao')
    .addToUi();
}

/** Na aba Histórico, selecione uma linha e use o menu Wiki. Também recupera uma classe apagada. */
function voltarVersao() {
  var ui = SpreadsheetApp.getUi();
  var aba = SpreadsheetApp.getActiveSheet();
  var linha = aba.getActiveCell().getRow();
  if (aba.getName() !== HISTORICO || linha < 2 || linha > aba.getLastRow()) {
    ui.alert('Abra a aba Histórico e selecione a linha da versão que você quer de volta.');
    return;
  }
  var antiga = lerLinhas(aba, COLUNAS_HISTORICO)[linha - 2];
  var resposta = ui.alert('Voltar "' + antiga['Nome'] + '" para a versão ' + antiga['Versão'] + '?', ui.ButtonSet.YES_NO);
  if (resposta !== ui.Button.YES) return;
  comTrava(function () {
    gravar(antiga['ID'], juntar(antiga), 'Planilha', 'Voltou para a versão ' + antiga['Versão']);
  });
  ui.alert('Pronto. O site mostra a versão recuperada em até um minuto.');
}

/* ---------- pedidos do site ---------- */

function doGet(e) {
  return responder(function () {
    var pedido = (e && e.parameter) || {};
    if (pedido.acao === 'classe') return abrirClasse(pedido.id);
    if (pedido.acao === 'historico') return { historico: listarHistorico(pedido.id) };
    return { classes: listarClasses() };
  });
}

function doPost(e) {
  return responder(function () {
    var texto = (e && e.postData && e.postData.contents) || '';
    if (texto.length > PARTES * TAMANHO_PARTE) throw erro('grande', 'A classe ficou grande demais para publicar.');
    var pedido;
    try { pedido = JSON.parse(texto); } catch (falha) { throw erro('invalido', 'O pedido chegou incompleto. Tente de novo.'); }
    var rascunho = conferir(pedido && pedido.rascunho);
    return comTrava(function () {
      limitar();
      return publicar(pedido, rascunho);
    });
  });
}

function publicar(pedido, rascunho) {
  var classes = lerClasses();
  var chave = simplificar(rascunho.name);
  var id = pedido.id ? String(pedido.id) : '';
  var repetida = classes.some(function (classe) { return classe['ID'] !== id && simplificar(classe['Nome']) === chave; });
  if (repetida) throw erro('repetida', 'Já existe uma classe com esse nome. Escolha outro ou edite a que existe.');

  if (id) {
    var atual = classes.filter(function (classe) { return classe['ID'] === id; })[0];
    if (!atual || atual['Situação'] === 'Oculta') throw erro('sumiu', 'Esta classe não está mais no site.');
    if (Number(pedido.versao) !== Number(atual['Versão'])) {
      throw erro('conflito', 'Alguém editou esta classe enquanto você escrevia. Baixe uma cópia do seu texto e abra a versão nova.');
    }
  } else {
    var usados = classes.concat(lerLinhas(aba(HISTORICO), COLUNAS_HISTORICO)).map(function (linha) { return linha['ID']; });
    id = chave;
    for (var n = 2; usados.indexOf(id) >= 0; n += 1) id = chave + '-' + n;
  }
  var versao = gravar(id, JSON.stringify(rascunho), pedido.editor || rascunho.author, pedido.mudanca || (pedido.id ? '' : 'Classe criada'));
  return { id: id, versao: versao };
}

/** Grava a versão nova em Classes e no Histórico. O Histórico vem primeiro: se algo falhar, nada se perde. */
function gravar(id, dados, editor, mudanca) {
  var rascunho = JSON.parse(dados);
  var folha = aba(CLASSES);
  var linha = lerClasses().map(function (classe) { return classe['ID']; }).indexOf(id) + 2;
  var versoes = lerLinhas(aba(HISTORICO), COLUNAS_HISTORICO)
    .filter(function (item) { return item['ID'] === id; })
    .map(function (item) { return Number(item['Versão']) || 0; });
  var versao = Math.max.apply(null, [0].concat(versoes)) + 1;
  var agora = new Date();
  var nome = limpar(rascunho.name, 60);
  var partes = separar(dados);
  aba(HISTORICO).appendRow([agora, id, nome, String(versao), limpar(editor, 60), limpar(mudanca, 200)].concat(partes));
  var valores = [
    id, nome, limpar(rascunho.kind === 'prestige' ? rascunho.prestigeFamily : rascunho.family, 60),
    rascunho.kind === 'prestige' ? 'Prestígio' : 'Básica', limpar(rascunho.author, 60), limpar(rascunho.pitch, 80),
    limpar(rascunho.bba, 20), String(versao), agora, limpar(editor, 60), 'Ativa'
  ].concat(partes);
  if (linha > 1) folha.getRange(linha, 1, 1, valores.length).setValues([valores]);
  else folha.appendRow(valores);
  CacheService.getScriptCache().remove('lista');
  return versao;
}

function listarClasses() {
  var memoria = CacheService.getScriptCache();
  var pronta = memoria.get('lista');
  if (pronta) return JSON.parse(pronta);
  var lista = lerClasses()
    .filter(function (classe) { return classe['ID'] && classe['Situação'] !== 'Oculta'; })
    .map(function (classe) {
      return {
        id: classe['ID'], nome: classe['Nome'], familia: classe['Família'], tipo: classe['Tipo'], autor: classe['Criada por'],
        frase: classe['Frase'], bba: classe['BBA'], versao: Number(classe['Versão'])
      };
    });
  try { memoria.put('lista', JSON.stringify(lista), 60); } catch (falha) { /* Lista grande demais para a memória: lê da planilha. */ }
  return lista;
}

function abrirClasse(id) {
  var classe = lerClasses().filter(function (item) { return item['ID'] === String(id) && item['Situação'] !== 'Oculta'; })[0];
  if (!classe) throw erro('sumiu', 'Esta classe não está mais no site.');
  return { id: classe['ID'], versao: Number(classe['Versão']), rascunho: JSON.parse(juntar(classe)) };
}

function listarHistorico(id) {
  var visivel = listarClasses().some(function (classe) { return classe.id === String(id); });
  if (!visivel) throw erro('sumiu', 'Esta classe não está mais no site.');
  return lerLinhas(aba(HISTORICO), COLUNAS_HISTORICO)
    .filter(function (item) { return item['ID'] === String(id); })
    .map(function (item) { return { versao: Number(item['Versão']), data: item['Data'], editor: item['Editada por'], mudanca: item['O que mudou'] }; })
    .reverse();
}

/* ---------- ajudantes ---------- */

function conferir(rascunho) {
  if (!rascunho || typeof rascunho !== 'object' || Array.isArray(rascunho)) throw erro('invalido', 'O pedido chegou sem a classe.');
  if (!simplificar(rascunho.name)) throw erro('invalido', 'A classe precisa de um nome.');
  if (!limpar(rascunho.author, 60)) throw erro('invalido', 'Diga quem criou a classe.');
  ['abilities', 'columns', 'lists', 'talents', 'skills'].forEach(function (campo) {
    if (!Array.isArray(rascunho[campo])) throw erro('invalido', 'O pedido chegou incompleto. Tente de novo.');
  });
  if (!rascunho.abilities.length) throw erro('invalido', 'A classe precisa de pelo menos uma habilidade.');
  return rascunho;
}

/** Freio contra robôs: vale para o site inteiro. */
function limitar() {
  var memoria = CacheService.getScriptCache();
  var hora = 'envios-' + Math.floor(Date.now() / 3600000);
  var total = Number(memoria.get(hora)) || 0;
  if (total >= LIMITE_POR_HORA) throw erro('limite', 'Muitas publicações agora há pouco. Tente de novo em uma hora.');
  memoria.put(hora, String(total + 1), 3600);
}

function comTrava(acao) {
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(15000)) throw erro('ocupado', 'Outra pessoa está publicando agora. Tente de novo em instantes.');
  try {
    var resultado = acao();
    SpreadsheetApp.flush();
    return resultado;
  } finally { trava.releaseLock(); }
}

function aba(nome) {
  var folha = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nome);
  if (!folha) throw erro('configurar', 'A planilha ainda não foi preparada.');
  return folha;
}

function lerClasses() { return lerLinhas(aba(CLASSES), COLUNAS_CLASSES); }

function lerLinhas(folha, colunas) {
  var total = folha.getLastRow() - 1;
  if (total < 1) return [];
  return folha.getRange(2, 1, total, colunas.length).getValues().map(function (valores) {
    var linha = {};
    colunas.forEach(function (coluna, i) {
      linha[coluna] = valores[i] instanceof Date ? valores[i].toISOString() : String(valores[i]);
    });
    return linha;
  });
}

/** Cada parte começa com "|", para a planilha nunca ler o texto como fórmula. */
function separar(dados) {
  if (dados.length > PARTES * TAMANHO_PARTE) throw erro('grande', 'A classe ficou grande demais para publicar.');
  var partes = [];
  for (var i = 0; i < PARTES; i += 1) {
    var parte = dados.substr(i * TAMANHO_PARTE, TAMANHO_PARTE);
    partes.push(parte ? '|' + parte : '');
  }
  return partes;
}

function juntar(linha) {
  var dados = '';
  for (var i = 1; i <= PARTES; i += 1) dados += linha['Dados ' + i].slice(1);
  return dados;
}

function limpar(texto, limite) {
  return String(texto === undefined || texto === null ? '' : texto)
    .replace(/[\u0000-\u001f]+/g, ' ').trim().replace(/^[=+\-@'\s]+/, '').slice(0, limite);
}

function simplificar(texto) {
  return limpar(texto, 60).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function erro(codigo, mensagem) {
  var falha = new Error(mensagem);
  falha.codigo = codigo;
  return falha;
}

function responder(acao) {
  var resposta;
  try {
    resposta = acao();
    resposta.ok = true;
  } catch (falha) {
    if (!falha.codigo) console.error(falha);
    resposta = { ok: false, codigo: falha.codigo || 'falha', mensagem: falha.codigo ? falha.message : 'A planilha não respondeu direito. Tente de novo.' };
  }
  return ContentService.createTextOutput(JSON.stringify(resposta)).setMimeType(ContentService.MimeType.JSON);
}

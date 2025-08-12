"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.inserirOuBuscarIndice = inserirOuBuscarIndice;
exports.inserirOuAtualizarValor = inserirOuAtualizarValor;
exports.salvarDados = salvarDados;
exports.obterIndicePorNome = obterIndicePorNome;
exports.obterHistoricoValores = obterHistoricoValores;
exports.obterTodosIndices = obterTodosIndices;
exports.obterIndicesPorTipo = obterIndicesPorTipo;
exports.obterIndiceComValores = obterIndiceComValores;
exports.gerarInsertFirebird = gerarInsertFirebird;
exports.gerarInsertsParaIndices = gerarInsertsParaIndices;
const db_js_1 = __importDefault(require("../config/db.js"));
async function inserirOuBuscarIndice(nome, tipo) {
    const { rows } = await db_js_1.default.query(`SELECT id FROM indices_scrap WHERE nome = $1`, [nome]);
    if (rows.length > 0) {
        return rows[0].id;
    }
    const insertResult = await db_js_1.default.query(`INSERT INTO indices_scrap (nome, tipo, data_atualizacao) VALUES ($1, $2, NOW()) RETURNING id`, [nome, tipo]);
    return insertResult.rows[0].id;
}
async function inserirOuAtualizarValor(indiceId, mes, valor) {
    const { rows } = await db_js_1.default.query(`SELECT valor FROM valores_scrap WHERE indice_id = $1 AND mes = $2`, [indiceId, mes]);
    if (rows.length > 0) {
        const valorExistente = rows[0].valor;
        if (valorExistente === 0) {
            await db_js_1.default.query(`UPDATE valores_scrap SET valor = $1 WHERE indice_id = $2 AND mes = $3`, [valor, indiceId, mes]);
            await db_js_1.default.query(`UPDATE indices_scrap SET data_atualizacao = NOW() WHERE id = $1`, [indiceId]);
        }
    }
    else {
        await db_js_1.default.query(`INSERT INTO valores_scrap (indice_id, mes, valor) VALUES ($1, $2, $3)`, [indiceId, mes, valor]);
        await db_js_1.default.query(`UPDATE indices_scrap SET data_atualizacao = NOW() WHERE id = $1`, [indiceId]);
    }
}
async function salvarDados(indicadores) {
    for (const indicador of indicadores) {
        const indiceId = await inserirOuBuscarIndice(indicador.indice, indicador.tipo);
        const dia = '01';
        for (const valorObj of indicador.valores) {
            const [mes, ano] = valorObj.mes.split('/');
            //const dataMes = new Date(`${ano}-${mes}-${dia}`);
            const dataMes = `${ano}-${mes}-${dia}`;
            const valor = parseFloat(valorObj.valor.replace(',', '.'));
            await inserirOuAtualizarValor(indiceId, dataMes, valor);
        }
    }
}
async function obterIndicePorNome(nome) {
    const { rows } = await db_js_1.default.query(`SELECT id FROM indices_scrap WHERE nome = $1`, [nome]);
    return rows[0] || null;
}
async function obterHistoricoValores(indiceId) {
    const { rows } = await db_js_1.default.query(`SELECT TO_CHAR(mes, 'MM/YYYY') AS mes, valor FROM valores_scrap WHERE indice_id = $1 ORDER BY mes DESC`, [indiceId]);
    return rows.map((row) => ({
        mes: row.mes,
        valor: row.valor
    }));
}
async function obterTodosIndices() {
    const { rows } = await db_js_1.default.query('SELECT * FROM indices_scrap ORDER BY id ASC');
    return rows;
}
async function obterIndicesPorTipo(tipo) {
    const query = `SELECT nome, tipo, data_atualizacao FROM indices_scrap WHERE tipo = $1 ORDER BY nome`;
    const { rows } = await db_js_1.default.query(query, [tipo]);
    return rows || [];
}
async function obterIndiceComValores(nome, dataINI, dataFIM) {
    try {
        const indiceQuery = `
      SELECT * FROM indices_scrap
      WHERE nome = $1
    `;
        const valoresQuery = `
      SELECT * FROM valores_scrap
      WHERE indice_id = $1
      and mes BETWEEN $2 and $3
      ORDER BY mes ASC
    `;
        // Obtendo o índice pelo nome
        const indiceResult = await db_js_1.default.query(indiceQuery, [nome]);
        if (indiceResult.rows.length === 0) {
            return []; // Índice não encontrado
        }
        const indice = indiceResult.rows[0];
        // Usando o ID do índice para obter os valores
        const valoresResult = await db_js_1.default.query(valoresQuery, [indice.id, dataINI, dataFIM]);
        return {
            indice,
            valores: valoresResult.rows
        };
    }
    catch (error) {
        throw new Error('Erro ao acessar o banco de dados.');
    }
}
async function gerarInsertFirebird(dataMesAno, percentual, descricaoIndice) {
    // Formatação da data para o formato YYYY-MM-DD
    const [mes, ano] = dataMesAno.split('/');
    const dataFormatada = `${ano}-${mes}-01`; // Assume que o dia é o primeiro do mês
    // Substituição de vírgula por ponto para o valor decimal
    const percentualFormatado = parseFloat(percentual.replace(',', '.')).toFixed(2);
    // Gera a query de inserção
    const query = `
        INSERT INTO INDICES_VALORES (ID, DATA, PERCENTUAL, DESCRICAO) VALUES
        (NULL, '${dataFormatada}', ${percentualFormatado}, '${descricaoIndice}');
    `;
    return query;
}
// Função que processa uma lista de índices e gera os INSERTs para cada um
async function gerarInsertsParaIndices(indices) {
    return indices.map(indice => gerarInsertFirebird(indice.data, indice.percentual, indice.descricao));
}

"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.obterIndicesRecentes = obterIndicesRecentes;
exports.obterHistoricoIndice = obterHistoricoIndice;
const axios_1 = __importDefault(require("axios"));
const cheerio = __importStar(require("cheerio"));
const fs_1 = __importDefault(require("fs"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config({ path: './.env' });
const TARGET_URL = process.env.TARGET_URL;
async function obterIndicesRecentes() {
    try {
        // Faz a requisição HTTP para a página
        const { data } = await axios_1.default.get(TARGET_URL);
        if (!data) {
            throw new Error('Data is undefined or null.');
        }
        const $ = cheerio.load(data);
        const indicadores = [];
        // Captura os meses mais recentes no cabeçalho da tabela
        const meses = [];
        $('table.mtabela thead th[data-v-50efbfdb]').each((index, element) => {
            const mes = $(element).text().trim();
            if (mes)
                meses.push(mes);
        });
        // Garante que sempre temos três meses para evitar inconsistências
        while (meses.length < 3) {
            meses.push('Mês não especificado');
        }
        $('div.card.border-0').each((_, cardElement) => {
            // Captura o tipo do índice (ex.: "Indicadores de inflação")
            const tipo = $(cardElement).find('h2.h5ms-2.mh5').text().trim();
            // Processa cada linha da tabela para capturar os índices e seus valores    
            // Captura cada índice e seus valores mais recentes
            $(cardElement).find('table.mtabela tbody tr').each((_, element) => {
                const indice = $(element).find('a.links2').text().trim(); // Nome do índice
                if (indice) {
                    const valores = [];
                    // Começa a captura dos valores a partir do segundo <td> (ignorando o primeiro, que é o nome do índice)
                    $(element).find('td[data-v-50efbfdb]').slice(1).each((i, td) => {
                        const valor = $(td).text().trim();
                        valores.push(valor || '0'); // Se não houver valor, preenche com zero
                    });
                    // Garante que sempre teremos três valores, preenchendo com zero, se necessário
                    while (valores.length < 3) {
                        valores.push('0');
                    }
                    // Combina os valores com os meses correspondentes
                    const valoresComMeses = valores.map((valor, i) => ({
                        mes: meses[i] || 'Mês não especificado',
                        valor,
                    }));
                    indicadores.push({
                        indice,
                        tipo,
                        valores: valoresComMeses,
                    });
                }
            });
        });
        return indicadores;
    }
    catch (error) {
        console.error('Erro ao obter índices mais recentes:', error);
        throw error;
    }
}
async function obterHistoricoIndice(indice) {
    try {
        const data = fs_1.default.readFileSync('../data/pagina.html', 'utf-8');
        const $ = cheerio.load(data);
        const historico = [];
        $('table tr').each((_, element) => {
            const nomeIndice = $(element).find('a').text().trim();
            if (nomeIndice === indice) {
                const datas = [];
                $('thead th').each((_, th) => {
                    const data = $(th).text().trim();
                    if (data)
                        datas.push(data);
                });
                $(element).find('td').each((i, td) => {
                    const valor = $(td).text().trim();
                    if (valor) {
                        historico.push({
                            data: datas[i] || 'Data não especificada',
                            valor,
                        });
                    }
                });
            }
        });
        return historico;
    }
    catch (error) {
        console.error(`Erro ao obter histórico do índice ${indice}:`, error);
        throw error;
    }
}

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listaStatus = listaStatus;
exports.buscaVersao = buscaVersao;
exports.buscaDataHoraServidor = buscaDataHoraServidor;
exports.retornaIP = retornaIP;
const db_1 = __importDefault(require("../config/db"));
/**
 * Lista status do servidor
 */
async function listaStatus() {
    const result = await db_1.default.query(`
    SELECT status_servidor, status_descricao, status_generico, status_data
    FROM calcfacil_status
  `);
    return result.rows;
}
/**
 * Retorna a versão mais recente
 */
async function buscaVersao() {
    const result = await db_1.default.query(`
    SELECT data, versao, versao_valor
    FROM calcfacil_versao
    WHERE id = (SELECT MAX(id) FROM calcfacil_versao)
  `);
    return result.rows;
}
/**
 * Retorna data e hora do servidor
 */
async function buscaDataHoraServidor() {
    const result = await db_1.default.query(`
    SELECT
      TO_CHAR(MAX(current_date), 'DD/MM/YYYY') AS "dataServidor",
      TO_CHAR(MAX(current_timestamp), 'HH24:MI:SS') AS "horaServidor"
    FROM indices
  `);
    return result.rows[0];
}
/**
 * Retorna o IP do cliente
 */
function retornaIP(req) {
    const forwarded = req.headers['x-forwarded-for'];
    return forwarded?.split(',')[0] || req.socket.remoteAddress || 'IP não encontrado';
}

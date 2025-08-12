"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.salvarDocumento = salvarDocumento;
const db_1 = __importDefault(require("../config/db"));
const uuid_1 = require("uuid");
/**
 * Salva um registro na tabela calc_documento.
 * @param {string} filePath Caminho do arquivo importado.
 * @param {number} userId ID do usuário que realizou o upload.
 * @param {PoolClient} client Conexão transacional opcional.
 * @returns {Promise<string>} UUID do documento inserido.
 */
async function salvarDocumento(filePath, userId, client) {
    const query = `
    INSERT INTO calc_documento (
      id, user_id, file_path, upload_date, updated_at
    )
    VALUES ($1, $2, $3, NOW(), NOW())
    RETURNING id
  `;
    const documentId = (0, uuid_1.v4)(); // Gera um UUID único
    const values = [documentId, userId, filePath];
    console.log('💾 Salvando documento:', { documentId, userId, filePath });
    const result = client
        ? await client.query(query, values)
        : await db_1.default.query(query, values);
    return result.rows[0].id;
}
// import pool from '../config/db';
// import { PoolClient } from 'pg';
// /**
//  * Salva um registro na tabela calc_documento.
//  * @param {string} filePath Caminho do arquivo importado.
//  * @param {number} userId ID do usuário que realizou o upload.
//  * @param {PoolClient} client Conexão transacional opcional.
//  * @returns {Promise<number>} ID do documento inserido.
//  */
// export async function salvarDocumento(
//   filePath: string,
//   userId: number,
//   client?: PoolClient
// ): Promise<number> {
//   const query = `
//     INSERT INTO calc_documento (file_path, id_user, upload_date)
//     VALUES ($1, $2, NOW())
//     RETURNING id
//   `;
//   const values = [filePath, userId];
//   const result = client
//     ? await client.query(query, values)
//     : await pool.query(query, values);
//   return result.rows[0].id;
// }

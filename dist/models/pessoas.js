"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.salvarDadosPessoais = salvarDadosPessoais;
const db_1 = __importDefault(require("../config/db"));
/**
 * Salva ou atualiza os dados de um segurado na tabela calc_segurado.
 * @param {DadosPessoais} dadosPessoais Dados pessoais do segurado.
 * @param {number} documentoId ID do documento associado.
 * @param {PoolClient} client Conexão transacional opcional.
 * @returns {Promise<number>} ID do segurado salvo ou atualizado.
 */
async function salvarDadosPessoais(dadosPessoais, documentoId, client) {
    // Consulta para verificar se o segurado já existe
    const selectQuery = `
    SELECT id FROM calc_segurado
    WHERE cpf = $1 OR nit = $2
  `;
    console.log('Dados Pessoais =>>', dadosPessoais);
    const selectValues = [dadosPessoais.cpf, dadosPessoais.nit];
    const result = client
        ? await client.query(selectQuery, selectValues)
        : await db_1.default.query(selectQuery, selectValues);
    //console.log('Resultado da Pesquisa:', result);
    if (result.rows.length > 0) {
        // Atualiza os dados do segurado existente
        const updateQuery = `
      UPDATE calc_segurado
      SET nome = $1,
          data_nascimento = $2,
          nome_mae = $3,
          documento_id = $4
      WHERE id = $5
    `;
        const updateValues = [
            dadosPessoais.name,
            dadosPessoais.birthDate,
            dadosPessoais.motherName || null,
            documentoId,
            result.rows[0].id, // ID do segurado existente
        ];
        if (client) {
            await client.query(updateQuery, updateValues);
        }
        else {
            await db_1.default.query(updateQuery, updateValues);
        }
        return result.rows[0].id;
    }
    else {
        // Insere um novo segurado
        //console.log('Inserir Novo Segurado:', dadosPessoais.nit, dadosPessoais.cpf, dadosPessoais.name, dadosPessoais.birthDate, dadosPessoais.motherName);
        const insertQuery = `
      INSERT INTO calc_segurado (nit, cpf, nome, data_nascimento, nome_mae, documento_id)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
    `;
        const insertValues = [
            dadosPessoais.nit,
            dadosPessoais.cpf,
            dadosPessoais.name,
            dadosPessoais.birthDate,
            dadosPessoais.motherName || null,
            documentoId,
        ];
        const insertResult = client
            ? await client.query(insertQuery, insertValues)
            : await db_1.default.query(insertQuery, insertValues);
        return insertResult.rows[0].id;
    }
}

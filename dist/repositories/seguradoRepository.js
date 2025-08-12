"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSeguradoId = getSeguradoId;
exports.saveSegurado = saveSegurado;
async function getSeguradoId(client, nit) {
    const result = await client.query("SELECT id FROM calc_segurado WHERE nit = $1", [nit]);
    return result.rows[0]?.id || null;
}
async function saveSegurado(client, segurado) {
    const result = await client.query(`INSERT INTO calc_segurado (nit, cpf, nome, data_nascimento, nome_mae, documento_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`, [segurado.nit, segurado.cpf, segurado.nome, segurado.data_nascimento, segurado.nome_mae, segurado.documentoId]);
    return result.rows[0].id;
}

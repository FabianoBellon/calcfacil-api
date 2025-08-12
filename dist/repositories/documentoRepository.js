"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveDocumento = saveDocumento;
async function saveDocumento(client, filePath) {
    const result = await client.query(`INSERT INTO calc_documento (file_path) VALUES ($1) RETURNING id`, [filePath]);
    return result.rows[0].id;
}

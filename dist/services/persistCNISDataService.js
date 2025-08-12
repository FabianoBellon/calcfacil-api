"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.persistCNISData = persistCNISData;
const documentoRepository_1 = require("../repositories/documentoRepository");
const seguradoRepository_1 = require("../repositories/seguradoRepository");
const vinculosRepository_1 = require("../repositories/vinculosRepository");
const salarioRepository_1 = require("../repositories/salarioRepository");
async function persistCNISData(client, extractedData, filePath) {
    try {
        await client.query("BEGIN");
        // Inserir o documento
        const documentoId = await (0, documentoRepository_1.saveDocumento)(client, filePath);
        // Inserir ou obter o segurado
        const seguradoId = await (0, seguradoRepository_1.getSeguradoId)(client, extractedData.nit)
            || await (0, seguradoRepository_1.saveSegurado)(client, { ...extractedData, documentoId });
        // Inserir vínculos e salários
        for (const vinculo of extractedData.vinculos) {
            const vinculoId = await (0, vinculosRepository_1.saveVinculo)(client, seguradoId, vinculo);
            for (const salario of vinculo.salaries) {
                await (0, salarioRepository_1.saveSalario)(client, vinculoId, salario);
            }
        }
        await client.query("COMMIT");
    }
    catch (error) {
        await client.query("ROLLBACK");
        throw error;
    }
}

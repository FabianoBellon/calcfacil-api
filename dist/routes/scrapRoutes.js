"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const scraper_js_1 = require("../scraper.js"); // ajuste o caminho se necessário
const databaseService_js_1 = require("../services/databaseService.js");
const router = (0, express_1.Router)();
// Define as rotas
router.get('/indices/scrap/:salvar?', async (req, res) => {
    const { salvar } = req.params;
    try {
        const indices = await (0, scraper_js_1.obterIndicesRecentes)();
        if (salvar === 'salvar') {
            await (0, databaseService_js_1.salvarDados)(indices); // Salva os dados no PostgreSQL
        }
        //const inserts = await gerarInsertsParaIndices(indices)
        res.json(indices);
    }
    catch (error) {
        res.status(500).json({ error: 'Erro ao obter índices recentes.' });
    }
});
exports.default = router;

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const databaseService_js_1 = require("../services/databaseService.js"); // ajuste o caminho se necessário
const router = (0, express_1.Router)();
router.get('/indices/all', async (req, res) => {
    try {
        const indices = await (0, databaseService_js_1.obterTodosIndices)();
        res.json(indices);
    }
    catch (error) {
        console.error('Erro ao obter índices:', error);
        res.status(500).json({ error: 'Erro ao buscar índices do banco de dados.' });
    }
});
router.get('/indices/:tipo', async (req, res) => {
    const { tipo } = req.params;
    try {
        const indices = await (0, databaseService_js_1.obterIndicesPorTipo)(tipo);
        if (indices.length === 0) {
            res.status(404).json({ error: `Nenhum índice encontrado para o tipo "${tipo}".` });
            return;
        }
        res.json(indices);
    }
    catch (error) {
        res.status(500).json({ error: 'Erro ao obter índices por tipo.' });
    }
});
router.get('/indice/:nome', async (req, res) => {
    const { nome } = req.params;
    const { dataINI, dataFIM } = req.query;
    try {
        const indiceComValores = await (0, databaseService_js_1.obterIndiceComValores)(nome, dataINI, dataFIM);
        if (!indiceComValores) {
            res.status(404).json({ error: `Índice "${nome}" não encontrado.` });
            return;
        }
        res.json(indiceComValores);
    }
    catch (error) {
        res.status(500).json({ error: 'Erro ao obter o índice e seus valores.' });
    }
});
exports.default = router;

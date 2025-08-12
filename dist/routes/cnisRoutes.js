"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const uploadMiddleware_js_1 = require("../middlewares/uploadMiddleware.js");
const cnisService_js_1 = require("../services/cnisService.js");
const router = express_1.default.Router();
/**
 * Endpoint para upload e processamento de dados do CNIS.
 */
router.post('/upload-cnis/:salaries?', uploadMiddleware_js_1.uploadFileMiddleware, async (req, res) => {
    const { salaries } = req.params;
    const userId = req.userId || 1; // Supondo que o middleware de autenticação adicione o userId aqui
    try {
        if (!req.file) {
            res.status(400).json({ error: 'Nenhum arquivo enviado.' });
            return;
        }
        if (!userId) {
            res.status(401).json({ error: 'Usuário não autenticado.' });
            return;
        }
        const result = await (0, cnisService_js_1.extractCNISData)(req.file.path, userId);
        //const result = await extractCNISData(req.file.path, '');
        res.json({ message: result });
    }
    catch (error) {
        console.error('Erro ao processar o arquivo CNIS:', error);
        res.status(500).json({ error: 'Erro interno ao processar o arquivo.' });
    }
});
exports.default = router;

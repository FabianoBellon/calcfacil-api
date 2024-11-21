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
router.post('/upload-cnis', uploadMiddleware_js_1.uploadFileMiddleware, async (req, res) => {
    try {
        if (!req.file) {
            res.status(400).json({ error: 'Nenhum arquivo enviado.' });
            return;
        }
        console.log(req.file);
        const extractedData = await (0, cnisService_js_1.extractCNISData)(req.file.path); // Garantimos que req.file existe
        res.json({ message: 'Dados extraídos com sucesso!', data: extractedData });
    }
    catch (error) {
        console.error('Erro ao processar o arquivo CNIS:', error);
        res.status(500).json({ error: 'Erro interno ao processar o arquivo.' });
    }
});
exports.default = router;

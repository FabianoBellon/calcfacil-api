"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadFileMiddleware = void 0;
const multer_1 = __importDefault(require("multer"));
const upload = (0, multer_1.default)({ dest: 'uploads/' }); // Configuração do multer
/**
 * Middleware para validar o upload do arquivo.
 */
const uploadFileMiddleware = (req, res, next) => {
    const uploadHandler = upload.single('file');
    uploadHandler(req, res, (err) => {
        if (err) {
            return res.status(400).json({ error: 'Erro ao fazer upload do arquivo.' });
        }
        if (!req.file) {
            return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
        }
        next();
    });
};
exports.uploadFileMiddleware = uploadFileMiddleware;

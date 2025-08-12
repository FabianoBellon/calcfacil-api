"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const adminService_1 = require("../services/adminService");
const router = express_1.default.Router();
router.get('/status', async (_, res) => {
    const result = await (0, adminService_1.listaStatus)();
    res.status(200).json(result);
});
router.get('/versao', async (_, res) => {
    const result = await (0, adminService_1.buscaVersao)();
    res.status(200).json(result);
});
router.get('/datahora', async (_, res) => {
    const result = await (0, adminService_1.buscaDataHoraServidor)();
    res.status(200).json(result);
});
router.get('/ip', (req, res) => {
    const result = (0, adminService_1.retornaIP)(req);
    res.status(200).json(result);
});
exports.default = router;

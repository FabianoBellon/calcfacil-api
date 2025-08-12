"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const calculoParcelasService_js_1 = require("../services/calculoParcelasService.js");
const router = express_1.default.Router();
router.get('/parcelas', (req, res) => {
    const valor = parseFloat(req.query.valor_presente);
    const parcelas = parseInt(req.query.parcelas);
    const juros = parseFloat(req.query.taxa_juros);
    const resultado = (0, calculoParcelasService_js_1.calcularParcelasComJuros)(valor, parcelas, juros);
    res.json(resultado);
});
router.get('/taxa-investimento', (req, res) => {
    const vf = parseFloat(req.query.valor_futuro);
    const vp = parseFloat(req.query.valor_presente);
    const parcelas = parseInt(req.query.parcelas);
    const resultado = (0, calculoParcelasService_js_1.calcularTaxaInvestimento)(vf, vp, parcelas);
    res.json({ taxaJuros: resultado });
});
router.get('/taxa-price', (req, res) => {
    const parcelas = parseInt(req.query.parcelas);
    const valorParcela = parseFloat(req.query.valor_parcela);
    const valorPresente = parseFloat(req.query.valor_presente);
    const resultado = (0, calculoParcelasService_js_1.calcularTaxaPrice)(parcelas, valorParcela, valorPresente);
    res.json({ taxaMensalEfetiva: resultado });
});
router.get('/valor-futuro', (req, res) => {
    const valor = parseFloat(req.query.valor);
    const parcelas = parseInt(req.query.parcelas);
    const juros = parseFloat(req.query.juros);
    const resultado = (0, calculoParcelasService_js_1.calcularValorFuturo)(valor, parcelas, juros);
    res.json({ valorFuturo: resultado });
});
router.get('/valor-presente', (req, res) => {
    const valor = parseFloat(req.query.valor);
    const parcelas = parseInt(req.query.parcelas);
    const juros = parseFloat(req.query.juros);
    const resultado = (0, calculoParcelasService_js_1.calcularValorPresente)(valor, parcelas, juros);
    res.json({ valorPresente: resultado });
});
exports.default = router;

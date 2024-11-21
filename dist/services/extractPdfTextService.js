"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractTextFromPdf = extractTextFromPdf;
const child_process_1 = require("child_process");
const path_1 = __importDefault(require("path"));
/**
 * Extrai texto de um PDF usando pdftotext e retorna como bloco bruto.
 * @param {string} filePath Caminho para o arquivo PDF.
 * @returns {Promise<string>} Texto extraído.
 */
function extractTextFromPdf(filePath) {
    return new Promise((resolve, reject) => {
        const command = `pdftotext -simple "${path_1.default.resolve(filePath)}" -`;
        // Usando latin1 para melhor compatibilidade com PDFs locais
        (0, child_process_1.exec)(command, { encoding: 'latin1' }, (error, stdout, stderr) => {
            if (error) {
                reject(new Error(`Erro ao executar pdftotext: ${error.message}`));
                return;
            }
            if (stderr) {
                console.warn(`Aviso do pdftotext: ${stderr}`);
            }
            resolve(stdout); // Retorna o texto no formato original
        });
    });
}

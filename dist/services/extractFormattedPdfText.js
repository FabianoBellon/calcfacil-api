"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractFormattedPdfText = extractFormattedPdfText;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const pdf_parse_1 = __importDefault(require("pdf-parse"));
/**
 * Extrai texto de um PDF respeitando a formatação original.
 * @param filePath Caminho para o arquivo PDF.
 * @returns Texto extraído como uma única string.
 */
async function extractFormattedPdfText(filePath) {
    try {
        const normalizedPath = path_1.default.resolve(filePath);
        const pdfBuffer = fs_1.default.readFileSync(normalizedPath);
        // Configuração para manipular a extração de texto
        const options = {
            pagerender: (pageData) => {
                // Combina os itens de texto em uma única string, respeitando a ordem
                const textContent = pageData.getTextContent().then((textContent) => {
                    return textContent.items
                        .map((item) => item.str) // Pega apenas o texto
                        .join(''); // Combina sem adicionar espaços extras
                });
                return textContent;
            }
        };
        const pdfData = await (0, pdf_parse_1.default)(pdfBuffer, options);
        return pdfData.text; // Retorna o texto formatado
    }
    catch (error) {
        throw new Error(`Erro ao processar o PDF: ${error instanceof Error ? error.message : String(error)}`);
    }
}

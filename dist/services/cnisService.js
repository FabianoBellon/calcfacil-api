"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractCNISData = extractCNISData;
const extractPdfTextService_1 = require("./extractPdfTextService");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
//import { v4 as uuidv4 } from 'uuid';
const documento_1 = require("../models/documento");
const pessoas_1 = require("../models/pessoas");
const vinculos_1 = require("../models/vinculos");
const salarios_1 = require("../models/salarios");
const db_1 = __importDefault(require("../config/db"));
const vinculosService_1 = require("./vinculosService");
/**
 * Extrai os dados do CNIS e os persiste no banco de dados.
 * @param {string} filePath Caminho do arquivo PDF.
 * @param {number} userId ID do usuário que realizou o upload.
 * @returns {Promise<string>} Mensagem de sucesso ou erro.
 */
async function extractCNISData(filePath, userId) {
    const client = await db_1.default.connect();
    try {
        // 📝 Extração do texto do PDF
        const text = await (0, extractPdfTextService_1.extractTextFromPdf)(filePath);
        const lines = text.split('\n').map(line => line.trim()).filter(line => line);
        // 📝 Extração dos dados pessoais e vínculos
        const personalData = extractPersonalData(lines);
        const employments = extractEmployments(lines);
        //console.log('cnisServices: employments:', employments);
        const employmentsValidDate = (0, vinculosService_1.ajustaLastRemunerations)(employments);
        const employmentsConcomitantes = (0, vinculosService_1.ajustarPeriodosConcomitantes)(employmentsValidDate);
        //console.log(employmentsConcomitantes);
        // 🚦 Inicia transação
        await client.query('BEGIN');
        // 💾 Salva o documento
        const documentoId = await (0, documento_1.salvarDocumento)(filePath, userId, client);
        console.log('✅ Documento salvo com ID:', documentoId);
        //Salva o Texto Extraído em um arquivo txt
        saveExtractedText(lines.join('\n'), documentoId);
        // 💾 Salva dados pessoais
        const seguradoId = await (0, pessoas_1.salvarDadosPessoais)(personalData, documentoId, client);
        console.log('✅ Dados pessoais salvos com ID:', seguradoId);
        //console.log('✅ Vínculos e Salários:', employmentsConcomitantes);
        // 💾 Salva vínculos e salários
        for (const employment of employmentsConcomitantes) {
            const vinculoIds = await (0, vinculos_1.salvarVinculos)([employment], seguradoId, client);
            for (const vinculoId of vinculoIds) {
                if (employment.salaries && employment.salaries.length > 0) {
                    await (0, salarios_1.salvarSalarios)(employment.salaries, vinculoId, client);
                    console.log(`✅ Salários salvos para o vínculo ID: ${vinculoId}`);
                }
                else {
                    console.warn(`⚠️ Nenhum salário para o vínculo ID: ${vinculoId}`);
                }
            }
        }
        // ✅ Confirma transação
        await client.query('COMMIT');
        return '✅ Dados extraídos e salvos com sucesso!';
    }
    catch (error) {
        // ❌ Em caso de erro, desfaz transação
        await client.query('ROLLBACK');
        console.error('❌ Erro ao processar o CNIS:', error);
        throw new Error('Erro ao processar o CNIS.');
    }
    finally {
        client.release();
    }
}
/**
 * Valida e formata o CPF para garantir que esteja correto.
 * @param {string} cpf Valor extraído para o CPF.
 * @returns {string} CPF formatado ou lança erro.
 */
function validarCpf(cpf) {
    // Remove qualquer caractere que não seja número
    const somenteNumeros = cpf.replace(/\D/g, '');
    if (somenteNumeros.length !== 11) {
        throw new Error(`CPF inválido: ${cpf}`);
    }
    return somenteNumeros;
}
function extractPersonalData(lines) {
    const personalData = {};
    // Regex para identificar os dados pessoais
    const nameRegex = /Nome:\s+(.+)/;
    const nitRegex = /NIT:\s+([\d.-]+)/;
    const cpfRegex = /CPF:\s+([\d.-]+)/;
    const birthDateRegex = /Data de nascimento:\s+([\d/]+)/;
    const motherNameRegex = /Nome da m[ãa]e:\s+(.+)/;
    for (const line of lines) {
        if (nameRegex.test(line)) {
            personalData.name = line.match(nameRegex)?.[1].trim() || 'erro nome';
        }
        if (nitRegex.test(line)) {
            personalData.nit = line.match(nitRegex)?.[1].trim();
        }
        if (cpfRegex.test(line)) {
            personalData.cpf = validarCpf(line.match(cpfRegex)?.[1].trim() || '00000000000');
            personalData.cpf = validarCpf(personalData.cpf);
        }
        if (birthDateRegex.test(line)) {
            personalData.birthDate = line.match(birthDateRegex)?.[1].trim();
        }
        if (motherNameRegex.test(line)) {
            personalData.motherName = line.match(motherNameRegex)?.[1].trim();
        }
    }
    return personalData;
}
/**
 * Salva o texto extraído em um arquivo na pasta upload.
 * @param {string} text Texto extraído do PDF.
 * @param {string} fileName Nome do arquivo (sem extensão).
 */
function saveExtractedText(text, fileName) {
    // Define o caminho para o arquivo na pasta 'upload'
    const uploadDir = path_1.default.resolve(__dirname, '../upload');
    const filePath = path_1.default.join(uploadDir, `${fileName}.txt`);
    // Cria a pasta 'upload' se não existir
    if (!fs_1.default.existsSync(uploadDir)) {
        fs_1.default.mkdirSync(uploadDir, { recursive: true });
    }
    // Escreve o texto no arquivo
    fs_1.default.writeFileSync(filePath, text, 'utf8');
    console.log(`Texto extraído salvo em: ${filePath}`);
}
/**
 * Agrupa os salários com seus respectivos vínculos.
 * @param {any[]} employments Lista de vínculos empregatícios.
 * @param {any[]} salaries Lista de salários extraídos.
 * @returns {any[]} Vínculos empregatícios com salários associados.
 */
function groupSalariesWithEmployments(employments, salaryData, lines) {
    const groupedData = [];
    let currentEmploymentIndex = -1;
    salaryData.forEach(salary => {
        // Encontra o índice no texto onde o salário aparece
        const salaryLineIndex = lines.findIndex(line => line.includes(salary.competency));
        // Localiza o vínculo mais próximo antes do salário
        while (currentEmploymentIndex + 1 < employments.length &&
            lines.findIndex(line => line.includes(employments[currentEmploymentIndex + 1].seq)) < salaryLineIndex) {
            currentEmploymentIndex++;
        }
        // Adiciona o salário ao vínculo atual
        if (currentEmploymentIndex >= 0) {
            const employment = groupedData[currentEmploymentIndex] || { ...employments[currentEmploymentIndex], salaries: [] };
            employment.salaries.push(salary);
            groupedData[currentEmploymentIndex] = employment;
        }
    });
    // Garante que vínculos sem salários ainda sejam incluídos
    employments.forEach((employment, index) => {
        if (!groupedData[index]) {
            groupedData[index] = { ...employment, salaries: [] };
        }
    });
    return groupedData;
}
/**
 * Extrai o Nome do texto extraído.
 * @param {string[]} lines Linhas do texto extraído.
 * @returns {string | null} Nome do segurado.
 */
function extractName(lines) {
    const line = lines.find(line => line.includes('Nome:'));
    if (!line)
        return null;
    const nameRegex = /Nome:\s+(.+)/;
    const match = line.match(nameRegex);
    return match ? match[1].trim() : null;
}
/**
 * Extrai o NIT do texto extraído.
 * @param {string[]} lines Linhas do texto extraído.
 * @returns {string | null} NIT do segurado.
 */
function extractNit(lines) {
    const line = lines.find(line => line.includes('NIT:'));
    if (!line)
        return null;
    const nitRegex = /NIT:\s+([\d.-]+)/;
    const match = line.match(nitRegex);
    return match ? match[1].trim() : null;
}
/**
 * Extrai o CPF do texto extraído.
 * @param {string[]} lines Linhas do texto extraído.
 * @returns {string | null} CPF do segurado.
 */
function extractCpf(lines) {
    const line = lines.find(line => line.includes('CPF:'));
    if (!line)
        return null;
    const cpfRegex = /CPF:\s+([\d.-]+)/;
    const match = line.match(cpfRegex);
    return match ? match[1].trim() : null;
}
/**
 * Extrai a Data de Nascimento do texto extraído.
 * @param {string[]} lines Linhas do texto extraído.
 * @returns {string | null} Data de nascimento do segurado.
 */
function extractBirthDate(lines) {
    const line = lines.find(line => line.includes('Data de nascimento:'));
    if (!line)
        return null;
    const birthDateRegex = /Data de nascimento:\s+([\d/]+)/;
    const match = line.match(birthDateRegex);
    return match ? match[1].trim() : null;
}
/**
 * Extrai o Nome da Mãe do texto extraído.
 * @param {string[]} lines Linhas do texto extraído.
 * @returns {string | null} Nome da mãe do segurado.
 */
function extractMotherName(lines) {
    const line = lines.find(line => line.includes('Nome da mãe:') || line.includes('Nome da me:'));
    if (!line)
        return null;
    const motherNameRegex = /Nome da mãe:\s+(.+)|Nome da me:\s+(.+)/;
    const match = line.match(motherNameRegex);
    return match ? (match[1] || match[2]).trim() : null;
}
function saveMergedLinesToFile(lines, filename) {
    // Cria o caminho completo do arquivo na pasta 'upload'
    const filePath = path_1.default.join(__dirname, 'upload', filename);
    // Garante que a pasta 'upload' exista
    if (!fs_1.default.existsSync(path_1.default.dirname(filePath))) {
        fs_1.default.mkdirSync(path_1.default.dirname(filePath), { recursive: true });
    }
    // Salva as linhas no arquivo, unindo-as com quebras de linha
    fs_1.default.writeFileSync(filePath, lines.join('\n'), 'utf-8');
    console.log(`✅ Arquivo salvo com sucesso em: ${filePath}`);
}
function mergeLines(lines) {
    const mergedLines = [];
    let i = 0;
    while (i < lines.length) {
        let line = lines[i].trim();
        // Tentar capturar com regex principal
        const match = line.match(/^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+)\s+(.+?)\s+(Empregado|Empregado\s+ou\s+Agente)\s+(\d{2}\/\d{2}\/\d{4})(?:\s+(\d{2}\/\d{2}\/\d{4}))?(?:\s+([\d\/]{7}))?(?:\s+([\w\-\.]+))?$/);
        if (match) {
            // Linha completa, adicionar diretamente
            mergedLines.push(line);
        }
        else if (i + 1 < lines.length) {
            // Tentar combinar com a próxima linha
            const nextLine = lines[i + 1].trim();
            const combinedLine = line + ' ' + nextLine;
            const combinedMatch = combinedLine.match(/^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+)\s+(.+?)\s+(Empregado|Empregado\s+ou\s+Agente)\s+(\d{2}\/\d{2}\/\d{4})(?:\s+(\d{2}\/\d{2}\/\d{4}))?(?:\s+([\d\/]{7}))?(?:\s+([\w\-\.]+))?$/);
            if (combinedMatch) {
                // Linha combinada é válida, adicionar
                mergedLines.push(combinedLine);
                i++; // Ignorar a próxima linha, pois já foi usada
            }
            else {
                // Não conseguiu combinar, adicionar a linha original
                mergedLines.push(line);
            }
        }
        else {
            // Linha isolada que não pode ser combinada
            mergedLines.push(line);
        }
        i++;
    }
    return mergedLines;
}
function extractEmployments(lines) {
    const employments = [];
    let currentEmployment = null;
    const mergedLines = mergeLines(lines);
    //saveExtractedText(mergedLines.join('\n'), 'merged_output');
    lines.forEach((line, index) => {
        // Detecta início de vínculos
        // const workMatch = line.match(
        // /^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+)\s+(.+?)\s+(Empregado|Empregado\s+ou\s+Agente)?\s+([\d\/]+)\s+([\d\/]+)?\s+([\d\/]+)?$/
        // /^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+)\s+(.+?)\s+(Empregado|Empregado\s+ou\s+Agente)?\s+([\d\/]+)(?:\s+([\d\/]+))?(?:\s+([\d\/]+))?$/
        // workmatch_var1 /^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+|Indeterminado)\s+(.+?)\s+(Empregado|Empregado\s+ou\s+Agente)\s+(\d{2}\/\d{2}\/\d{4})\s+(\d{2}\/\d{2}\/\d{4})\s+(\d{2}\/\d{4})$/
        // workmatch_var2 /^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+|Indeterminado)\s+(.+?)\s+([\d\/]{10})?\s+([\d\/]{10})?\s+(Empregado|Contribuinte|Autônomo)\s+([\d\/]{7})?(?:\s+(Indicadores.*))?$/
        // );
        // const workMatch_var1 = line.match(
        //   /^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+|Indeterminado)\s+(.+?)\s+(Empregado|Empregado\s+ou\s+Agente)\s+(\d{2}\/\d{2}\/\d{4})(?:\s+(\d{2}\/\d{2}\/\d{4}))?(?:\s+(\d{2}\/\d{4}))?(?:\s+([\w\-\.\s]+))?$/
        // );
        // const workMatch_var1 = line.match(
        //   /^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+)\s+(.+?)(?:\n.+?)?\s+(Empregado|Empregado\s+ou\s+Agente)\s+(\d{2}\/\d{2}\/\d{4})(?:\s+(\d{2}\/\d{2}\/\d{4}))?(?:\s+([\d\/]{7}))?(?:\s+([\w\-\.]+))?$/
        // );
        // const workMatch_var1 = line.match(
        //   /^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+|Indeterminado)\s+(.+?)\s+(\d+)?\s*(Empregado|Empregado\s+ou\s+Agente)\s+(\d{2}\/\d{2}\/\d{4})(?:\s+(\d{2}\/\d{2}\/\d{4}))?(?:\s+(\d{2}\/\d{4}))?(?:\s+([\w\-\.\s]+))?$/
        // );
        //wmv2 - /^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+|Indeterminado)\s+(.+?)\s+([\d\/]{10})?\s+([\d\/]{10})?\s+(Empregado|Contribuinte|Autônomo)\s+([\d\/]{7})?(?:\s+([\w\-\.\s]+))?$/
        const workMatch_var1 = line.match(/^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+|Indeterminado)\s+(.+?)\s+(?:([\w\-]+)\s+)?(Empregado|Empregado\s+ou\s+Agente)\s+(\d{2}\/\d{2}\/\d{4})(?:\s+(\d{2}\/\d{2}\/\d{4}))?(?:\s+([\d\/]{7}))?(?:\s+([\w\-\.\s]+))?$/);
        const workMatch_var2 = line.match(/^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+|Indeterminado)\s+(.+?)\s+(?:([\d\/]{10})\s+)?(?:([\d\/]{10})\s+)?(Empregado|Contribuinte|Autônomo|Empregado\s+ou\s+Agente)(?:\s+([\d\/]{7}))?(?:\s+([\w\-\.\s]+))?$/);
        const benefitMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+([\d]+)\s+Benefício\s+([\d]{2}\s-\s.+?)\s+([\d\/]+)\s+([\d\/]+)?\s+(CESSADO|ATIVO|INDEFERIDO)$/);
        const contributorMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+RECOLHIMENTO\s+(Contribuinte\s+Individual)\s+([\d\/]+)\s+([\d\/]+)?\s+(.+)?$/);
        // 3️⃣ Empregado Doméstico (Específico)
        const domesticMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+RECOLHIMENTO\s+Empregado\s+Doméstico\s+([\d\/]+)(?:\s+([\d\/]+))?(?:\s+([\w\-]+))?$/);
        const groupMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+AGRUPAMENTO\s+DE\s+CONTRATANTES\/COOPERATIVAS\s+Contribuinte\s+Individual\s+([\d\/]+)\s+([\d\/]+)?$/);
        const employerMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+EMPRESÁRIO\s+\/\s+EMPREGADOR\s+(.+?)\s+([\d\/]+)\s+([\d\/]+)?$/);
        const autonomousMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+AUTÔNOMO\s+(.+?)\s+([\d\/]+)\s+([\d\/]+)?(?:\s+([a-zA-Z\-]+))?$/);
        const specialMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+(.+?)\s+([\d\/]{10})(?:\s+([\d\/]{10}))?\s+(Segurado Especial)\s+([\w\-]+(?:\s+\*?)?)$/);
        if (workMatch_var1) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: workMatch_var1[1], // Número de sequência
                nit: workMatch_var1[2], // NIT
                employerCnpj: workMatch_var1[3], // Código do Empregador
                employerName: workMatch_var1[4].trim(), // Nome do Empregador
                workerRegistration: workMatch_var1[5] || null, // Matrícula do Trabalhador (Novo)
                employmentType: workMatch_var1[6]?.trim() || "Empregado", // Tipo de Vínculo
                startDate: workMatch_var1[7], // Data de Início
                endDate: workMatch_var1[8] || null, // Data de Fim
                lastRemuneration: workMatch_var1[9] || null, // Última Remuneração
                origin: "Trabalho", // Origem fixa
                indicators: null, // Será verificado a seguir
                salaries: [], // Salários iniciais como array vazio
            };
            // Verifica se os indicadores estão na próxima linha
            const additionalInfo = lines[index + 1]?.trim();
            if (additionalInfo?.startsWith("Indicadores:")) {
                currentEmployment.indicators = additionalInfo.replace("Indicadores:", "").trim();
            }
        }
        // Novo padrão (workMatch_var2)
        else if (workMatch_var2) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: workMatch_var2[1],
                nit: workMatch_var2[2],
                employerCnpj: workMatch_var2[3],
                employerName: workMatch_var2[4].trim(),
                startDate: workMatch_var2[5],
                endDate: workMatch_var2[6] || null,
                employmentType: workMatch_var2[7]?.trim(),
                lastRemuneration: workMatch_var2[8] || null,
                origin: "Trabalho",
                indicators: workMatch_var2[9]?.trim() || null, // Captura indicadores do regex,
                salaries: [],
            };
            const additionalInfo = lines[index + 1]?.trim();
            if (additionalInfo?.startsWith("Indicadores:")) {
                currentEmployment.indicators = additionalInfo.replace("Indicadores:", "").trim();
            }
        }
        // Benefício
        else if (benefitMatch) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: benefitMatch[1],
                nit: benefitMatch[2],
                nb: benefitMatch[3],
                origin: "Benefício",
                employmentType: "Benefício",
                benefitType: benefitMatch[4].trim(), // Novo campo para capturar a espécie
                startDate: benefitMatch[5],
                endDate: benefitMatch[6] || null,
                situation: benefitMatch[7],
                salaries: [],
            };
        }
        // RECOLHIMENTO
        else if (contributorMatch) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: contributorMatch[1], // Número sequencial do vínculo
                nit: contributorMatch[2], // NIT do trabalhador
                origin: "RECOLHIMENTO", // Origem do vínculo
                contributorType: contributorMatch[3]?.trim(), // Tipo Filiado no Vínculo
                startDate: contributorMatch[4], // Data de início
                endDate: contributorMatch[5] || null, // Data de término (opcional)
                indicators: contributorMatch[6]?.trim() || null, // Indicadores (opcional)
                salaries: [], // Salários relacionados
            };
            // Verificar indicadores adicionais na linha seguinte
            const additionalInfo = lines[index + 1]?.trim();
            if (additionalInfo?.startsWith("Indicadores:")) {
                currentEmployment.indicators = additionalInfo.replace("Indicadores:", "").trim();
            }
        }
        // Novo padrão contributorMatch_var2
        else if (domesticMatch) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: domesticMatch[1], // Número sequencial
                nit: domesticMatch[2], // NIT
                origin: "RECOLHIMENTO",
                startDate: domesticMatch[3], // Data de início
                endDate: domesticMatch[4] || null, // Data de término
                contributorType: domesticMatch[5]?.trim(), // Tipo de vínculo (Empregado Doméstico)
                indicators: domesticMatch[6]?.trim() || null, // Indicadores
                salaries: [],
            };
            const additionalInfo = lines[index + 1]?.trim();
            if (additionalInfo?.startsWith("Indicadores:")) {
                currentEmployment.indicators = additionalInfo.replace("Indicadores:", "").trim();
            }
        }
        // AGRUPAMENTO DE CONTRATANTES/COOPERATIVAS
        else if (groupMatch) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: groupMatch[1],
                nit: groupMatch[2],
                origin: "AGRUPAMENTO DE CONTRATANTES/COOPERATIVAS",
                employmentType: "AGRUPAMENTO DE CONTRATANTES/COOPERATIVAS",
                startDate: groupMatch[3],
                endDate: groupMatch[4] || null,
                salaries: [],
            };
        }
        // EMPRESÁRIO / EMPREGADOR
        else if (employerMatch) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: employerMatch[1],
                nit: employerMatch[2],
                origin: "EMPRESÁRIO / EMPREGADOR",
                employmentType: employerMatch[3].trim(),
                startDate: employerMatch[4],
                endDate: employerMatch[5] || null,
                salaries: [],
            };
        }
        // AUTÔNOMO
        else if (autonomousMatch) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: autonomousMatch[1],
                nit: autonomousMatch[2],
                origin: "AUTÔNOMO",
                employmentType: autonomousMatch[3].trim(),
                startDate: autonomousMatch[4],
                endDate: autonomousMatch[5] || null,
                indicators: autonomousMatch[6]?.trim() || null,
                salaries: [],
            };
        }
        else if (specialMatch) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: specialMatch[1],
                nit: specialMatch[2],
                origin: specialMatch[3].trim(),
                startDate: specialMatch[4],
                endDate: specialMatch[5] || null,
                employmentType: specialMatch[6],
                indicators: specialMatch[7]?.trim() || null,
                salaries: [],
            };
        }
        //se vai exrair salários
        //Extração específica de salários
        if (currentEmployment) {
            if (currentEmployment.origin === "Trabalho") {
                const workSalaryMatches = line.match(/(\d{2}\/\d{4})\s+([\d\.,]+)(?:\s+([\w\-]+))?(?=\s+\d{2}\/\d{4}|\s*$)/g);
                if (workSalaryMatches) {
                    workSalaryMatches.forEach((match) => {
                        const parts = match.split(/\s+/);
                        currentEmployment.salaries.push({
                            competency: parts[0],
                            amount: parts[1].replace('.', '').replace(',', '.'),
                            indicators: parts[2] || null,
                        });
                    });
                }
            }
            else if (currentEmployment.origin === "Benefício") {
                const benefitSalaryMatches = line.match(/(\d{2}\/\d{4})\s+([\d\.,]+)(?:\s+([\w\-]+))?/g);
                if (benefitSalaryMatches) {
                    benefitSalaryMatches.forEach((match) => {
                        const parts = match.split(/\s+/);
                        currentEmployment.salaries.push({
                            competency: parts[0],
                            amount: parts[1].replace('.', '').replace(',', '.'),
                            indicators: parts[2] || null,
                        });
                    });
                }
            }
            // Salários do tipo "RECOLHIMENTO"
            else // Ajuste na extração de salários do tipo RECOLHIMENTO
             if (currentEmployment.origin === "RECOLHIMENTO") {
                const recolhimentoRegex = /(\d{2}\/\d{4})\s+([\d\/]+)\s+([\d\.,]+)\s+([\d\.,]+)\s*(.*?)(?=\d{2}\/\d{4}|\s*$)/g;
                let pendingIndicators = [];
                lines.forEach((line) => {
                    let match;
                    while ((match = recolhimentoRegex.exec(line)) !== null) {
                        const [_, competency, paymentDate, amount, salaryContribution, rawIndicators] = match;
                        // Process indicators from current match
                        const indicators = rawIndicators
                            ? rawIndicators
                                .split(",")
                                .map((ind) => ind.trim())
                                .filter((ind) => ind !== "")
                            : [];
                        // Include pending indicators from previous line
                        if (pendingIndicators.length) {
                            indicators.unshift(...pendingIndicators);
                            pendingIndicators = [];
                        }
                        // Check if line contains incomplete indicators
                        if (rawIndicators?.endsWith("-")) {
                            pendingIndicators = indicators;
                            continue;
                        }
                        // Add salary entry
                        currentEmployment.salaries.push({
                            competency,
                            paymentDate,
                            amount: parseFloat(amount.replace('.', '').replace(',', '.')),
                            salaryContribution: parseFloat(salaryContribution.replace('.', '').replace(',', '.')),
                            indicators,
                        });
                    }
                });
            }
            else if (currentEmployment.origin === "AGRUPAMENTO DE CONTRATANTES/COOPERATIVAS") {
                const groupSalaryMatches = line.match(/(\d{2}\/\d{4})\s+([\d\.\/\-]+)\s+([\d\.\/\-]+)\s+(.+?)\s+([\d\.,]+)(?:\s+([a-zA-Z\-]+))?/g);
                if (groupSalaryMatches) {
                    groupSalaryMatches.forEach((match) => {
                        const parts = match.match(/(\d{2}\/\d{4})\s+([\d\.\/\-]+)\s+([\d\.\/\-]+)\s+(.+?)\s+([\d\.,]+)(?:\s+([a-zA-Z\-]+))?/);
                        if (parts) {
                            currentEmployment.salaries.push({
                                competency: parts[1], // Competência
                                contractor: parts[2], // Contratante
                                establishment: parts[3], // Estabelecimento
                                serviceForm: parts[4].trim(), // Forma de prestação de serviço (captura todas as palavras até encontrar o valor)
                                amount: parts[5].replace('.', '').replace(',', '.'), // Valor da remuneração em formato numérico
                                indicators: parts[6]?.trim() || null, // Indicadores, se presentes
                            });
                        }
                    });
                }
            }
            else if (currentEmployment.origin === "EMPRESÁRIO / EMPREGADOR") {
                const employerSalaryMatches = line.match(/(\d{2}\/\d{4})\s+([\d\/]+)\s+([\d\.,]+)\s+([\d\.,]+)(?:\s+([\w\-]+))?(?=\s+\d{2}\/\d{4}|\s*$)/g);
                if (employerSalaryMatches) {
                    employerSalaryMatches.forEach((match) => {
                        const parts = match.split(/\s+/);
                        currentEmployment.salaries.push({
                            competency: parts[0],
                            paymentDate: parts[1],
                            //amount: parts[2].replace(/\./g, '').replace(/,/g, '.'),
                            amount: parts[2],
                            salaryContribution: parts[3].replace('.', '').replace(',', '.'),
                            indicators: parts[4] || null,
                        });
                        //console.log('Grupo Extraído: ', currentEmployment);
                    });
                }
            }
            else if (currentEmployment.origin === "AUTÔNOMO") {
                const autonomousSalaryMatches = line.match(/(\d{2}\/\d{4})\s+([\d\/]+)\s+([\d\.,]+)\s+([\d\.,]+)(?:\s+([a-zA-Z\-]+))?/g);
                if (autonomousSalaryMatches) {
                    autonomousSalaryMatches.forEach((match) => {
                        const parts = match.split(/\s+/);
                        currentEmployment.salaries.push({
                            competency: parts[0],
                            paymentDate: parts[1],
                            amount: parts[2].replace('.', '').replace(',', '.'),
                            salaryContribution: parts[3],
                            indicators: parts[4] || null,
                        });
                    });
                }
            }
        }
        '';
        // 🛡️ **3. Validação e Atualização do lastRemuneration**
        if (currentEmployment) {
            if (currentEmployment.lastRemuneration) {
                //console.log(`ℹ️ LastRemuneration SEQ: ${currentEmployment.seq} já informado no vínculo: ${currentEmployment.lastRemuneration}`);
            }
            else if (currentEmployment.salaries.length > 0) {
                // Calcula lastRemuneration com base no último salário
                const lastSalary = currentEmployment.salaries[currentEmployment.salaries.length - 1];
                if (lastSalary && lastSalary.competency) {
                    currentEmployment.lastRemuneration = lastSalary.competency;
                    console.log(`✅ LastRemuneration SEQ: ${currentEmployment.seq} calculado: ${currentEmployment.lastRemuneration}`);
                }
            }
            else {
                // Caso não tenha salários
                console.warn(`⚠️ Nenhum salário encontrado para o vínculo SEQ: ${currentEmployment.seq}`);
                currentEmployment.lastRemuneration = null;
            }
        }
    });
    if (currentEmployment)
        employments.push(currentEmployment);
    return employments;
}

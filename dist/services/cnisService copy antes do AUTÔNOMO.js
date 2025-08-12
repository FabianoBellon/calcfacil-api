"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractCNISData = extractCNISData;
exports.extractCNISDetails = extractCNISDetails;
const extractPdfTextService_1 = require("./extractPdfTextService");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
/**
 * Processa o texto extraído do CNIS e retorna os dados formatados.
 * @param {string} filePath Caminho para o arquivo PDF.
 * @returns {Promise<any>} Dados extraídos e estruturados.
 */
async function extractCNISData(filePath) {
    try {
        const text = await (0, extractPdfTextService_1.extractTextFromPdf)(filePath);
        // Divide o texto em linhas e remove linhas vazias ou espaços extras
        const lines = text.split('\n').map(line => line.trim()).filter(line => line);
        // Salva o texto extraído em um arquivo na pasta upload
        const fileName = path_1.default.basename(filePath, path_1.default.extname(filePath)); // Usa o nome do arquivo PDF
        saveExtractedText(lines.join('\n'), fileName);
        //console.log('Texto extraído e formatado:', lines);
        // Extrai dados pessoais
        const personalData = extractPersonalData(lines);
        // Extrai vínculos
        //const employmentData = extractEmploymentData(lines);
        // Extração de vínculos e salários
        const employments = extractEmployments(lines);
        return {
            personalData,
            employments,
        };
    }
    catch (error) {
        throw new Error(`Erro ao processar o CNIS: ${error instanceof Error ? error.message : String(error)}`);
    }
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
            personalData.name = line.match(nameRegex)?.[1].trim();
        }
        if (nitRegex.test(line)) {
            personalData.nit = line.match(nitRegex)?.[1].trim();
        }
        if (cpfRegex.test(line)) {
            personalData.cpf = line.match(cpfRegex)?.[1].trim();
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
function extractCNISDetails(lines) {
    const employmentData = extractEmploymentData(lines);
    const salaryData = extractSalaryData(lines);
    return { employmentData, salaryData };
}
function extractEmploymentData(lines) {
    const employments = [];
    // Regex para identificar cada tipo de vínculo
    const workRegex = /^(\d+)\s+([\d.-]+)\s+([\d./-]+)\s+(.+?)\s+Empregado\s+(.+?)\s+([\d/]+)(?:\s+([\d/]+))?\s*(.*)$/;
    const benefitRegex = /^(\d+)\s+([\d.-]+)\s+([\d]{9,10})\s+Benefício\s+(.+?)\s+([\d/]+)\s+([\d/]+)?\s+(Cessado|Ativo|Indeferido)?$/;
    const groupingRegex = /^(\d+)\s+([\d.-]+)\s+AGRUPAMENTO DE CONTRATANTES\/COOPERATIVAS\s+(.+?)\s+([\d/]+)\s+([\d/]+)$/;
    const individualContributorRegex = /^(\d+)\s+([\d.-]+)\s+RECOLHIMENTO\s+Contribuinte Individual\s+([\d/]+)\s+([\d/]+)\s*(.*)$/;
    for (const line of lines) {
        let match;
        // Tenta identificar um vínculo de trabalho
        match = line.match(workRegex);
        if (match) {
            employments.push({
                seq: match[1],
                nit: match[2],
                relationshipType: "work",
                employerCnpj: match[3],
                employerName: match[4].trim(),
                employmentType: match[5].trim(),
                startDate: match[6],
                endDate: match[7] || null,
                lastRemuneration: match[8] || null,
                indicators: [],
            });
            continue;
        }
        // Tenta identificar um benefício
        match = line.match(benefitRegex);
        if (match) {
            employments.push({
                seq: match[1],
                nit: match[2],
                relationshipType: "benefit",
                nb: match[3],
                benefitType: match[4].trim(),
                startDate: match[5],
                endDate: match[6] || null,
                benefitStatus: match[7] || null,
            });
            continue;
        }
        // Tenta identificar um agrupamento de contratantes
        match = line.match(groupingRegex);
        if (match) {
            employments.push({
                seq: match[1],
                nit: match[2],
                relationshipType: "grouping",
                employerName: match[3].trim(),
                startDate: match[4],
                endDate: match[5] || null,
            });
            continue;
        }
        // Tenta identificar um recolhimento de contribuinte individual
        match = line.match(individualContributorRegex);
        if (match) {
            employments.push({
                seq: match[1],
                nit: match[2],
                relationshipType: "individual_contributor",
                origin: "RECOLHIMENTO",
                employmentType: "Contribuinte Individual",
                startDate: match[3],
                endDate: match[4] || null,
                indicators: match[5] ? match[5].split(/\s+/) : [], // Divide indicadores por espaços
            });
            continue;
        }
    }
    return employments;
}
function extractSalaryData(lines) {
    const salaryData = [];
    let inSalarySection = false;
    lines.forEach(line => {
        // Identifica a seção de remunerações
        if (line.includes('Remunerações')) {
            inSalarySection = true;
            return;
        }
        if (inSalarySection) {
            const salaryRegex = /(\d{2}\/\d{4})\s+([\d.,]+)/g; // Regex para Competência e Valor
            let match;
            while ((match = salaryRegex.exec(line)) !== null) {
                // Remove o ponto de milhar do amount
                const cleanAmount = match[2].replace(/\./g, '');
                salaryData.push({
                    competency: match[1], // Competência (ex.: 01/1982)
                    amount: cleanAmount, // Valor da remuneração sem ponto de milhar
                });
            }
        }
    });
    return salaryData;
}
function extractEmployments(lines) {
    const employments = [];
    let currentEmployment = null;
    lines.forEach((line) => {
        // Detecta o início de um vínculo de trabalho padrão
        //const workMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+)\s+(.+?)\s+(?:Empregado\s+ou\s+Agente\s+)?([\d\/]+)\s+([\d\/]+)?\s+([\d\/]+)?/);
        const workMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+([\d\.\-\/]+)\s+(.+?)\s+(Empregado|Empregado\s+ou\s+Agente)?\s+([\d\/]+)(?:\s+([\d\/]+))?(?:\s+([\d\/]+))?/);
        const benefitMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+([\d]+)\s+Benefício\s+(.+?)\s+([\d\/]+)\s+([\d\/]+)?\s+(CESSADO|ATIVO|INDEFERIDO)/);
        const recolhimentoMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+RECOLHIMENTO\s+(.+?)\s+([\d\/]+)\s+([\d\/]+)?\s+([\w\-]+)?/);
        const groupMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+AGRUPAMENTO.+\s+([\w\s]+)\s+([\d\/]+)\s+([\d\/]+)/);
        const employerMatch = line.match(/^(\d+)\s+([\d\.\-]+)\s+EMPRESÁRIO\s+\/\s+EMPREGADOR\s+(.+?)\s+([\d\/]+)\s+([\d\/]+)\s*(.*)?/);
        if (workMatch) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: workMatch[1],
                nit: workMatch[2],
                employerCnpj: workMatch[3],
                employerName: workMatch[4].trim(),
                employmentType: "Empregado ou Agente Público",
                startDate: workMatch[5],
                endDate: workMatch[6] || null,
                lastRemuneration: workMatch[7] || null,
                origin: "Trabalho",
                salaries: []
            };
        }
        else if (benefitMatch) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: benefitMatch[1],
                nit: benefitMatch[2],
                nb: benefitMatch[3],
                species: benefitMatch[4].trim(),
                startDate: benefitMatch[5],
                endDate: benefitMatch[6] || null,
                situation: benefitMatch[7],
                origin: "Benefício",
                salaries: []
            };
        }
        else if (recolhimentoMatch) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: recolhimentoMatch[1],
                nit: recolhimentoMatch[2],
                contributorType: recolhimentoMatch[3].trim(),
                startDate: recolhimentoMatch[4],
                endDate: recolhimentoMatch[5] || null,
                indicators: recolhimentoMatch[6] || null,
                origin: "RECOLHIMENTO",
                salaries: []
            };
        }
        else if (groupMatch) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: groupMatch[1],
                nit: groupMatch[2],
                contributorType: groupMatch[3].trim(),
                startDate: groupMatch[4],
                endDate: groupMatch[5],
                origin: "AGRUPAMENTO DE CONTRATANTES/COOPERATIVAS",
                salaries: []
            };
        }
        else if (employerMatch) {
            if (currentEmployment)
                employments.push(currentEmployment);
            currentEmployment = {
                seq: employerMatch[1],
                nit: employerMatch[2],
                employerType: employerMatch[3].trim(),
                startDate: employerMatch[4],
                endDate: employerMatch[5] || null,
                indicators: employerMatch[6] || null,
                origin: "EMPRESÁRIO / EMPREGADOR",
                salaries: []
            };
        }
        // Extração específica de salários
        if (currentEmployment) {
            if (currentEmployment.origin === "Trabalho") {
                const workSalaryMatches = line.match(/(\d{2}\/\d{4})\s+([\d\.,]+)(?:\s+([\w\-]+))?(?=\s+\d{2}\/\d{4}|\s*$)/g);
                if (workSalaryMatches) {
                    workSalaryMatches.forEach((match) => {
                        const parts = match.split(/\s+/);
                        currentEmployment.salaries.push({
                            competency: parts[0],
                            amount: parts[1].replace(/\./g, "").replace(",", "."),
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
                            amount: parts[1].replace(/\./g, "").replace(",", "."),
                            indicators: parts[2] || null,
                        });
                    });
                }
            }
            else if (currentEmployment.origin === "RECOLHIMENTO") {
                const recolhimentoSalaryMatches = line.match(/(\d{2}\/\d{4})\s+([\d\/]+)\s+([\d\.,]+)\s+([\d\.,]+)(?:\s+([\w\-]+))?/g);
                if (recolhimentoSalaryMatches) {
                    recolhimentoSalaryMatches.forEach((match) => {
                        const parts = match.split(/\s+/);
                        currentEmployment.salaries.push({
                            competency: parts[0],
                            paymentDate: parts[1],
                            contribution: parts[2].replace(/\./g, "").replace(",", "."),
                            salaryContribution: parts[3].replace(/\./g, "").replace(",", "."),
                            indicators: parts[4] || null,
                        });
                    });
                }
            }
            else if (currentEmployment.origin === "AGRUPAMENTO DE CONTRATANTES/COOPERATIVAS") {
                const groupSalaryMatches = line.match(/(\d{2}\/\d{4})\s+([\d\.\/\-]+)\s+([\d\.\/\-]+)\s+(.*?)\s+(.*?)\s+([\d\.,]+)(?:\s+([a-zA-Z\-]+))?/g);
                if (groupSalaryMatches) {
                    groupSalaryMatches.forEach((match) => {
                        const parts = match.split(/\s+/);
                        currentEmployment.salaries.push({
                            competency: parts[0],
                            contractor: parts[1],
                            establishment: parts[2],
                            serviceForm: parts[3].trim(),
                            amount: parts[4].replace(/\./g, "").replace(",", "."),
                            indicators: parts[5] || null,
                        });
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
                            contribution: parts[2].replace(/\./g, "").replace(",", "."),
                            salaryContribution: parts[3].replace(/\./g, "").replace(",", "."),
                            indicators: parts[4] || null,
                        });
                    });
                }
            }
        }
    });
    if (currentEmployment)
        employments.push(currentEmployment);
    return employments;
}

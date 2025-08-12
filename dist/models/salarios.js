"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.salvarSalarios = salvarSalarios;
const db_1 = __importDefault(require("../config/db"));
/**
 * Converte uma string MM/YYYY para o primeiro dia do mês.
 * Aceita formatos MM/YYYY.
 * @param {string | null | undefined} remunerationDate Data no formato MM/YYYY.
 * @returns {Date | null} Objeto Date representando o primeiro dia do mês ou null se inválido.
 */
function getFirstDayOfMonth(remunerationDate) {
    // ✅ Valida se é string
    if (typeof remunerationDate !== 'string') {
        console.warn('⚠️ remunerationDate não é uma string válida:', remunerationDate);
        return null;
    }
    // ✅ Valida string vazia ou espaços
    if (!remunerationDate.trim()) {
        console.warn('⚠️ remunerationDate é uma string vazia ou contém apenas espaços.');
        return null;
    }
    // 🛡️ Validação do formato MM/YYYY
    const regexBR = /^(\d{2})\/(\d{4})$/;
    if (regexBR.test(remunerationDate)) {
        const [, month, year] = remunerationDate.match(regexBR) || [];
        const monthNum = parseInt(month, 10);
        const yearNum = parseInt(year, 10);
        if (monthNum < 1 || monthNum > 12) {
            console.warn('⚠️ Mês inválido para remunerationDate:', month);
            return null;
        }
        // 🗓️ Retorna o primeiro dia do mês
        return new Date(yearNum, monthNum - 1, 1); // Mês no JavaScript é baseado em zero (0 = Janeiro)
    }
    console.warn('⚠️ Formato inválido para remunerationDate. Use MM/YYYY:', remunerationDate);
    return null;
}
/**
 * Salva os salários associados a um vínculo na tabela calc_salarios.
 * @param {Salario[]} salarios Lista de salários.
 * @param {number} vinculoId ID do vínculo associado.
 * @param {PoolClient} client Conexão transacional opcional.
 */
async function salvarSalarios(salarios, vinculoId, client) {
    const query = `
    INSERT INTO calc_salarios (
      vinculo_id, competency, competency_date, amount, indicators, contractor,
      establishment, service_form, payment_date,
      contribution_amount, salary_base
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
    )
  `;
    //console.log('Dados Salários =>>', salarios);
    for (const salario of salarios) {
        const competencyDate = salario.competency
            ? getFirstDayOfMonth(salario.competency)
            : null;
        const values = [
            vinculoId,
            salario.competency,
            competencyDate,
            normalizeNumeric(salario.amount) || 0, // Normaliza o valor
            salario.indicators || null,
            salario.contractor || null,
            salario.establishment || null,
            salario.serviceForm || null,
            salario.paymentDate || null,
            normalizeNumeric(salario.contributionAmount), // Normaliza o valor
            normalizeNumeric(salario.salaryBase), // Normaliza o valor
        ];
        if (client) {
            await client.query(query, values);
        }
        else {
            await db_1.default.query(query, values);
        }
    }
}
/**
 * Normaliza valores numéricos para o formato aceito pelo PostgreSQL.
 * Substitui vírgulas por pontos e converte para número.
 * @param {string | number | null | undefined} value Valor a ser normalizado.
 * @returns {number | null} Valor numérico ou null.
 */
function normalizeNumeric(value) {
    if (!value) {
        //console.log('Valor ERRO:', value)
        return null; //achei melhor zero do que null
    }
    if (typeof value === 'number') {
        //console.log('É Número:', value)
        return value;
    }
    ;
    //console.log('Não é Número:', value)
    return parseFloat(value.replace(',', '.')); // Substitui vírgula por ponto e converte para número
}

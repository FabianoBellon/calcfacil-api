"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.salvarVinculos = salvarVinculos;
const db_1 = __importDefault(require("../config/db"));
const vinculosService_1 = require("../services/vinculosService");
/**
 * Salva os vínculos associados a um segurado na tabela calc_vinculos.
 * @param {VinculoEmprego[]} vinculos Lista de vínculos empregatícios.
 * @param {number} seguradoId ID do segurado associado.
 * @param {PoolClient} client Conexão transacional opcional.
 */
/**
 * Salva os vínculos no banco de dados.
 */
async function salvarVinculos(vinculos, seguradoId, client) {
    const query = `
    INSERT INTO calc_vinculos (
      segurado_id, 
      cnis_sequential, 
      nit_vinculo, 
      employer_cnpj, 
      employer_name, 
      employment_type, 
      start_date,
      end_date, 
      calc_start_date, 
      calc_end_date,
      last_remuneration, 
      total_days, total_years, total_months, remaining_days,
      is_special, special_coefficient, indicators, segurado_nit, 
      last_remuneration_used, worker_registration, concurrent_contribution,
      benefit_type
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23
    )
    RETURNING id
  `;
    const vinculoIds = [];
    for (const vinculo of vinculos) {
        // 🗓️ Converte e formata as datas
        const startDateStr = (0, vinculosService_1.formatarData)(vinculo.startDate);
        const endDateStr = (0, vinculosService_1.formatarData)(vinculo.endDate);
        let startDate = startDateStr ? new Date(startDateStr) : null;
        let endDate = endDateStr ? new Date(endDateStr) : null;
        let endDateDB = endDateStr ? new Date(endDateStr) : null;
        console.log('📝 Vínculo:', vinculo.seq, vinculo.employerName, 'Start:', startDate, 'End (Cálculo):', endDate, 'End (Banco):', endDateDB);
        let totalDays = 0;
        let totalYears = 0;
        let totalMonths = 0;
        let remainingDays = 0;
        console.log('calcstart e end Date:', vinculo.calcStartDate, vinculo.calcEndDate);
        if (vinculo.calcStartDate && vinculo.calcEndDate) {
            const resultado = (0, vinculosService_1.calcularTempoDecorrido)(new Date(vinculo.calcStartDate), new Date(vinculo.calcEndDate));
            vinculo.totalDays = resultado.totalDays;
            vinculo.totalYears = resultado.totalYears;
            vinculo.totalMonths = resultado.totalMonths;
            vinculo.remainingDays = resultado.remainingDays;
        }
        ;
        const startDateISO = startDate ? startDate.toISOString().split('T')[0] : null;
        const endDateISO = endDateDB ? endDateDB.toISOString().split('T')[0] : null;
        if (!startDateISO) {
            console.error('❌ Falha ao validar datas finais:', { startDate, endDate });
            throw new Error('Falha ao validar datas antes de salvar no banco.');
        }
        const values = [
            seguradoId,
            vinculo.seq,
            vinculo.nit,
            vinculo.employerCnpj || null,
            vinculo.employerName || null,
            vinculo.employmentType,
            startDateISO,
            endDateISO,
            startDateISO,
            endDateISO,
            vinculo.lastRemuneration,
            vinculo.totalDays,
            vinculo.totalYears,
            vinculo.totalMonths,
            vinculo.remainingDays,
            vinculo.isSpecial || false,
            vinculo.specialCoefficient || 0.0,
            vinculo.indicators || null,
            vinculo.vinculo_nit || null,
            vinculo.lastRemunerationUsed || 0,
            vinculo.workerRegistration,
            vinculo.concurrentContribution,
            vinculo.benefitType
        ];
        const result = client
            ? await client.query(query, values)
            : await db_1.default.query(query, values);
        vinculoIds.push(result.rows[0].id);
    }
    return vinculoIds;
}

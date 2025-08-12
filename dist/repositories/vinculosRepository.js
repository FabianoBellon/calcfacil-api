"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveVinculo = saveVinculo;
async function saveVinculo(client, seguradoId, vinculo) {
    const result = await client.query(`INSERT INTO calc_vinculos (
            segurado_id, employer_cnpj, employer_name, employment_type, start_date, end_date,
            total_days, total_years, total_months, remaining_days, is_special, special_coefficient, indicators
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING id`, [
        seguradoId,
        vinculo.employerCnpj,
        vinculo.employerName,
        vinculo.employmentType,
        vinculo.startDate,
        vinculo.endDate,
        vinculo.totalDays || 0,
        vinculo.totalYears || 0,
        vinculo.totalMonths || 0,
        vinculo.remainingDays || 0,
        vinculo.isSpecial || false,
        vinculo.specialCoefficient || 1.00,
        vinculo.indicators || null
    ]);
    return result.rows[0].id;
}

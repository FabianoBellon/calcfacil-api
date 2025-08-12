"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveSalario = saveSalario;
async function saveSalario(client, vinculoId, salario) {
    await client.query(`INSERT INTO calc_salario (
            vinculo_id, competency, amount, indicators, contractor, establishment, service_form,
            payment_date, contribution_amount, salary_base
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`, [
        vinculoId,
        salario.competency,
        salario.amount,
        salario.indicators,
        salario.contractor || null,
        salario.establishment || null,
        salario.serviceForm || null,
        salario.paymentDate || null,
        salario.contributionAmount || null,
        salario.salaryBase || null
    ]);
}

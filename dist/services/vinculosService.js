"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ajustaLastRemunerations = ajustaLastRemunerations;
exports.ajustarPeriodosConcomitantes = ajustarPeriodosConcomitantes;
exports.calcularTempoDecorrido = calcularTempoDecorrido;
exports.formatarData = formatarData;
exports.getLastDayOfMonth = getLastDayOfMonth;
// /**
//  * Retorna o número de dias em um mês específico.
//  * @param {number} year - Ano da data.
//  * @param {number} month - Mês da data (1-12).
//  * @returns {number} Número de dias no mês.
//  */
// function getDaysInMonth(year: number, month: number): number {
//   const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
//   if (month === 2 && isLeapYear(year)) {
//     return 29;
//   }
//   return daysInMonth[month - 1];
// }
/**
 * Verifica se o ano é bissexto.
 * @param {number} year - Ano a ser verificado.
 * @returns {boolean} Verdadeiro se for bissexto.
 */
function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}
/**
 * Retorna o número de dias em um mês específico.
 * @param {number} year - Ano.
 * @param {number} month - Mês (1-12).
 * @returns {number} Número de dias no mês.
 */
function getDaysInMonth(year, month) {
    return new Date(year, month, 0).getDate();
}
/**
 * Retorna a diferença total de dias entre duas datas.
 * @param {Date} start - Data inicial.
 * @param {Date} end - Data final.
 * @returns {number} Diferença total de dias.
 */
function totalDaysBetween(start, end) {
    return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}
function ajustaLastRemunerations(vinculos) {
    if (!vinculos)
        return vinculos; //retorna o mesmo array recebido
    for (const vinculo of vinculos) {
        if (!vinculo.endDate) {
            const lastRemunerationDate = vinculo.lastRemuneration
                ? getLastDayOfMonth(vinculo.lastRemuneration)
                : null;
            vinculo.endDate = lastRemunerationDate?.toString();
            vinculo.lastRemunerationUsed = !vinculo.endDate ? 1 : 0;
            //console.log('AJUSTE REALIZADO no EndDate === lastRemuneration', vinculo.endDate)
        }
    }
    return vinculos;
}
/**
 * Converte uma string de data para um objeto Date.
 * @param {string} dateStr - String de data no formato DD/MM/YYYY ou YYYY-MM-DD.
 * @returns {Date} - Objeto Date válido.
 */
const parseDate = (dateStr) => {
    try {
        let dateParts;
        if (dateStr.includes('/')) {
            // Formato DD/MM/YYYY
            dateParts = dateStr.split('/').map(Number);
            return new Date(Date.UTC(dateParts[2], dateParts[1] - 1, dateParts[0]));
        }
        else if (dateStr.includes('-')) {
            // Formato YYYY-MM-DD
            dateParts = dateStr.split('-').map(Number);
            return new Date(Date.UTC(dateParts[0], dateParts[1] - 1, dateParts[2]));
        }
        throw new Error(`Formato de data desconhecido: ${dateStr}`);
    }
    catch (error) {
        console.error(`❌ Erro ao converter data: ${dateStr}`, error);
        throw new Error(`Data inválida: ${dateStr}`);
    }
};
/**
 * Ajusta períodos concomitantes entre múltiplos vínculos empregatícios.
 * @param {Array} vinculos - Lista de vínculos com startDate, endDate, seq.
 * @returns {Array} - Lista ajustada com períodos não concomitantes.
 */
function ajustarPeriodosConcomitantes(vinculos) {
    if (!vinculos || vinculos.length === 0)
        return [];
    // ✅ Converte string de data para Date
    const parseDate = (dateStr) => {
        const [day, month, year] = dateStr.split('/');
        return new Date(`${year}-${month}-${day}T00:00:00.000Z`);
    };
    // ✅ Ordena por startDate e endDate
    vinculos.sort((a, b) => {
        const startDiff = parseDate(a.startDate).getTime() - parseDate(b.startDate).getTime();
        if (startDiff === 0) {
            return parseDate(a.endDate || a.startDate).getTime() - parseDate(b.endDate || b.startDate).getTime();
        }
        return startDiff;
    });
    const vinculosAjustados = [];
    const periodosOcupados = [];
    //console.log('📝 Vínculos Originais:', vinculos);
    for (const vinculo of vinculos) {
        if (!vinculo.startDate || !vinculo.endDate) {
            console.error(`❌ Datas inválidas no vínculo seq=${vinculo.seq}`);
            vinculo.concurrentContribution = false;
            vinculosAjustados.push(vinculo);
            continue;
        }
        let calcStart = parseDate(vinculo.startDate);
        let calcEnd = parseDate(vinculo.endDate);
        let ajustado = false;
        // 🚦 Verifica sobreposição com períodos anteriores
        for (const periodo of periodosOcupados) {
            if (calcStart <= periodo.end) {
                if (calcEnd <= periodo.end) {
                    // ✅ Caso 1: Integralmente dentro de outro período
                    ajustado = true;
                    vinculo.calcStartDate = vinculo.startDate;
                    vinculo.calcEndDate = vinculo.startDate;
                    vinculo.concurrentContribution = true;
                    console.log(`🔄 Seq=${vinculo.seq} está completamente dentro do período Seq=${periodo.seq}`);
                    break;
                }
                else {
                    // ✅ Caso 2: Parcialmente dentro de outro período
                    ajustado = false; // NÃO É CONCOMITANTE INTEGRAL
                    calcStart = new Date(periodo.end);
                    calcStart.setDate(calcStart.getDate() + 1); // Um dia após o fim do período anterior
                    console.log(`🛠️ Seq=${vinculo.seq} parcialmente ajustado para iniciar em ${calcStart.toISOString().split('T')[0]}`);
                }
            }
        }
        // ✅ Validação do período ajustado
        if (calcStart <= calcEnd) {
            vinculo.calcStartDate = calcStart.toISOString().split('T')[0];
            vinculo.calcEndDate = calcEnd.toISOString().split('T')[0];
            vinculo.concurrentContribution = ajustado; // Integralmente dentro será true, parcialmente será false.
            vinculosAjustados.push(vinculo);
            // ✅ Atualiza os períodos ocupados
            periodosOcupados.push({
                start: calcStart,
                end: calcEnd,
                seq: vinculo.seq,
            });
            console.log(`✅ Vínculo Ajustado: seq=${vinculo.seq}, start=${vinculo.calcStartDate}, end=${vinculo.calcEndDate}`);
        }
        else {
            console.warn(`⚠️ Período inválido após ajuste: seq=${vinculo.seq}, start=${calcStart}, end=${calcEnd}`);
        }
    }
    //console.log('📝 Vínculos Ajustados:', vinculosAjustados);
    //console.log('📊 Períodos Ocupados:', periodosOcupados);
    return vinculosAjustados;
}
/**
 * Calcula a diferença entre duas datas em anos, meses, dias e total de dias.
 * @param {Date} startDate - Data de início.
 * @param {Date} endDate - Data de fim.
 * @returns {{ totalDays: number, totalYears: number, totalMonths: number, remainingDays: number }}
 */
function calcularTempoDecorrido(startDate, endDate) {
    let year1 = startDate.getFullYear();
    let month1 = startDate.getMonth() + 1; // Meses começam do índice 0
    let day1 = startDate.getDate();
    let year2 = endDate.getUTCFullYear(); // UTC para evitar timezones
    let month2 = endDate.getUTCMonth() + 1;
    let day2 = endDate.getUTCDate();
    // ✅ Calcula total de dias (inclusivo do dia final)
    let totalDays = totalDaysBetween(startDate, endDate);
    let totalYears = 0;
    let totalMonths = 0;
    let remainingDays = 0;
    // ⚠️ Ajuste para dias
    if (day1 > day2) {
        day2 += getDaysInMonth(year2, month2 - 1);
        month2--;
    }
    // ⚠️ Ajuste para meses
    if (month1 > month2) {
        month2 += 12;
        year2--;
    }
    totalYears = year2 - year1;
    totalMonths = month2 - month1;
    remainingDays = day2 - day1;
    // ✅ Garantir que remainingDays não seja negativo
    if (remainingDays < 0) {
        remainingDays += getDaysInMonth(year2, month2 - 1);
        totalMonths--;
    }
    // ✅ Verifica se remainingDays é igual ao número de dias no mês
    const diasNoMesAtual = getDaysInMonth(year2, month2);
    if (remainingDays === diasNoMesAtual || remainingDays === 30) {
        remainingDays = 0;
        totalMonths++;
    }
    // ✅ Se os meses ultrapassarem 12, ajusta os anos
    if (totalMonths >= 12) {
        totalYears += Math.floor(totalMonths / 12);
        totalMonths %= 12;
    }
    console.log('📊 Cálculo Final de Tempo:', {
        totalDays,
        totalYears,
        totalMonths,
        remainingDays,
    });
    return {
        totalDays,
        totalYears,
        totalMonths,
        remainingDays,
    };
}
/**
 * Converte uma string de data para o formato ISO (YYYY-MM-DD).
 * Aceita formatos DD/MM/YYYY e YYYY-MM-DD.
 * @param {string | null | undefined} dateStr String da data a ser convertida.
 * @returns {string | null} Data no formato ISO ou null se inválida.
 */
function formatarData(dateStr) {
    if (!dateStr)
        return null;
    // Verifica se a data está no formato DD/MM/YYYY
    const regexBR = /^(\d{2})\/(\d{2})\/(\d{4})$/;
    if (regexBR.test(dateStr)) {
        const [, day, month, year] = dateStr.match(regexBR) || [];
        return `${year}-${month}-${day}`; // Converte para YYYY-MM-DD
    }
    // Verifica se está no formato padrão ISO (YYYY-MM-DD)
    const regexISO = /^\d{4}-\d{2}-\d{2}$/;
    if (regexISO.test(dateStr)) {
        return dateStr; // Já está no formato correto
    }
    console.warn('⚠️ Data inválida detectada durante a formatação:', dateStr);
    return null;
}
/**
 * Converte uma string MM/YYYY para o último dia do mês.
 * Aceita formatos DD/MM/YYYY e MM/YYYY
 * @param {string | null | undefined} remunerationDate Data no formato MM/YYYY.
 * @returns {Date | null} Objeto Date representando o último dia do mês ou null se inválido.
 */
function getLastDayOfMonth(remunerationDate) {
    // ✅ Valida se é string
    if (typeof remunerationDate !== 'string') {
        console.warn('⚠️ LastRemuneration não é uma string válida:', remunerationDate);
        return null;
    }
    // ✅ Valida string vazia ou espaços
    if (!remunerationDate.trim()) {
        console.warn('⚠️ LastRemuneration é uma string vazia ou contém apenas espaços.');
        return null;
    }
    // 🛡️ Validação do formato MM/YYYY
    const regexBR = /^(\d{2})\/(\d{4})$/;
    if (regexBR.test(remunerationDate)) {
        const [, month, year] = remunerationDate.match(regexBR) || [];
        const monthNum = parseInt(month, 10);
        const yearNum = parseInt(year, 10);
        const lastday = new Date(yearNum, monthNum, 0).getDate().toString();
        if (monthNum < 1 || monthNum > 12) {
            console.warn('⚠️ Mês inválido para LastRemuneration:', month);
            return null;
        }
        // 🗓️ Calcula o último dia do mês
        //return new Date(yearNum, monthNum, 0); // Dia 0 retorna o último dia do mês anterior
        return `${lastday}/${month}/${year}`;
    }
    console.warn('⚠️ Data inválida detectada durante a formatação:', remunerationDate);
    return null;
}

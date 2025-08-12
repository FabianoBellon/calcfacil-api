"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calcularParcelasComJuros = calcularParcelasComJuros;
exports.calcularTaxaInvestimento = calcularTaxaInvestimento;
exports.calcularTaxaPrice = calcularTaxaPrice;
exports.calcularValorFuturo = calcularValorFuturo;
exports.calcularValorPresente = calcularValorPresente;
function calcularParcelasComJuros(valorPresente, parcelas, taxaJuros) {
    const resultado = [];
    if (taxaJuros === 0) {
        const valorParcela = valorPresente / parcelas;
        for (let i = 1; i <= parcelas; i++) {
            resultado.push({
                parcela: i,
                juros: 0,
                valorParcela: valorParcela.toFixed(2),
            });
        }
        return resultado;
    }
    const jurosUnitario = taxaJuros / 100;
    const valorParcela = valorPresente * jurosUnitario * Math.pow(1 + jurosUnitario, parcelas) / (Math.pow(1 + jurosUnitario, parcelas) - 1);
    let saldo = valorPresente;
    for (let i = 1; i <= parcelas; i++) {
        const valorJurosMes = saldo * jurosUnitario;
        const amortizacaoMes = valorParcela - valorJurosMes;
        saldo -= amortizacaoMes;
        resultado.push({
            parcela: i,
            valorParcela: valorParcela.toFixed(2),
            valorJuros: valorJurosMes.toFixed(2),
            valorAmortizacao: amortizacaoMes.toFixed(2),
            saldo: saldo.toFixed(2),
        });
    }
    return resultado;
}
function calcularTaxaInvestimento(valorFuturo, valorPresente, parcelas) {
    const base = valorFuturo / valorPresente;
    const taxaMensal = (Math.pow(base, 1 / parcelas) - 1) * 100;
    const taxaAnual = (Math.pow(1 + (taxaMensal / 100), 12) - 1) * 100;
    return {
        taxaMensal: parseFloat(taxaMensal.toFixed(6)),
        taxaAnual: parseFloat(taxaAnual.toFixed(8)),
    };
}
function calcularTaxaPrice(parcelas, valorParcela, valorPresente) {
    let error = 0.0000001;
    let high = 1.0;
    let low = 0.0;
    let rate = (2.0 * (parcelas * valorParcela - valorPresente)) / (valorPresente * parcelas);
    while (true) {
        let calc = Math.pow(1 + rate, parcelas);
        calc = (rate * calc) / (calc - 1.0);
        calc -= valorParcela / valorPresente;
        if (calc > error) {
            high = rate;
            rate = (high + low) / 2;
        }
        else if (calc < -error) {
            low = rate;
            rate = (high + low) / 2;
        }
        else {
            break;
        }
    }
    return (rate * 100).toFixed(4);
}
function calcularValorFuturo(valor, parcelas, juros) {
    const vf = valor * Math.pow(1 + juros / 100, parcelas);
    return vf.toFixed(2);
}
function calcularValorPresente(valor, parcelas, juros) {
    const vp = valor / Math.pow(1 + juros / 100, parcelas);
    return vp.toFixed(2);
}

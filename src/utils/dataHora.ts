// Data e hora atuais, ex.: "15/10/2026, 20:30"
export function dataHoraAgora(): string {
    return new Date().toLocaleString('pt-BR').slice(0, 17);
}

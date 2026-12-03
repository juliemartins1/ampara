// Telefone: máscara e formato salvo (55 + DDD + número)

/** Aplica a máscara (53) 99999-9999 enquanto a usuária digita. */
export function formatarTelefone(valor: string): string {
    const digitos = valor.replace(/\D/g, '').slice(0, 11);
    if (digitos.length <= 2) return digitos;
    if (digitos.length <= 7) {
        return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
    }
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

/** "(53) 99999-9999" -> "5553999999999" (formato salvo no Firestore). */
export function telefoneParaSalvar(valorFormatado: string): string {
    return `55${valorFormatado.replace(/\D/g, '')}`;
}

/** "5553999999999" -> "(53) 99999-9999" (só tira o 55 com 12 ou 13 dígitos). */
export function telefoneParaExibicao(salvo: string): string {
    const digitos = salvo.replace(/\D/g, '');
    const semPais =
        digitos.startsWith('55') && digitos.length >= 12 ? digitos.slice(2) : digitos;
    return formatarTelefone(semPais);
}
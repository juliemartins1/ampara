// Mensagens de erro do Firebase em português
import { TAMANHO_MINIMO_SENHA } from './validacao';

type Contexto = 'login' | 'cadastro' | 'conta';

const COMUNS: Record<string, string> = {
    'auth/too-many-requests': 'Muitas tentativas. Aguarde um momento e tente novamente.',
    'auth/network-request-failed': 'Falha de conexão. Verifique sua internet e tente novamente.',
    'auth/invalid-email': 'Informe um e-mail válido.',
    'auth/weak-password': `A senha é muito fraca. Use ao menos ${TAMANHO_MINIMO_SENHA} caracteres.`,
};

const POR_CONTEXTO: Record<Contexto, Record<string, string>> = {
    login: {
        'auth/invalid-credential': 'E-mail ou senha incorretos.',
        'auth/wrong-password': 'E-mail ou senha incorretos.',
        'auth/user-not-found': 'E-mail ou senha incorretos.',
    },
    cadastro: {
        // Mensagem neutra para não revelar o cadastro
        'auth/email-already-in-use':
            'Não foi possível criar a conta com este e-mail. Se você já tem conta, entre ou use "Esqueci minha senha".',
        'auth/operation-not-allowed': 'Cadastro por e-mail e senha não está habilitado no momento.',
        'permission-denied':
            'Sua conta foi criada, mas não foi possível salvar seus dados. Contate o suporte.',
    },
    // Alterar senha e excluir conta (pedem a senha atual)
    conta: {
        'auth/invalid-credential': 'Senha incorreta.',
        'auth/wrong-password': 'Senha incorreta.',
        'auth/weak-password': `A nova senha é muito fraca. Use ao menos ${TAMANHO_MINIMO_SENHA} caracteres.`,
    },
};

const PADRAO: Record<Contexto, string> = {
    login: 'Não foi possível entrar. Tente novamente.',
    cadastro: 'Não foi possível concluir o cadastro. Tente novamente.',
    conta: 'Não foi possível concluir. Tente novamente.',
};

export function mensagemErroAuth(codigo: string | undefined, contexto: Contexto = 'conta'): string {
    if (!codigo) return PADRAO[contexto];
    return POR_CONTEXTO[contexto][codigo] ?? COMUNS[codigo] ?? PADRAO[contexto];
}
// Verificação de e-mail pelo Firebase (link)
import { reload, sendEmailVerification } from 'firebase/auth';
import { auth } from './firebaseConfig';

export const ESPERA_REENVIO_S = 60;

function usuariaAtual() {
    const user = auth.currentUser;
    if (!user) throw new Error('Usuária não autenticada.');
    return user;
}

/** Envia (ou reenvia) o e-mail com o link de confirmação, em português. */
export function enviarLinkVerificacao() {
    auth.languageCode = 'pt-BR';
    return sendEmailVerification(usuariaAtual());
}

/** A usuária já confirmou o e-mail? Sem internet, usa o último valor salvo. */
export async function emailFoiVerificado(): Promise<boolean> {
    const user = usuariaAtual();
    try {
        await reload(user);
        // Renova o token para as regras verem a verificação
        if (user.emailVerified) await user.getIdToken(true);
    } catch {
        // sem internet: segue com o valor guardado
    }
    return user.emailVerified;
}

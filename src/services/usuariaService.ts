// Conta e dados da usuária
import {
    EmailAuthProvider,
    deleteUser,
    reauthenticateWithCredential,
    sendPasswordResetEmail,
    signOut,
    updatePassword,
} from 'firebase/auth';
import {
    collection,
    deleteDoc,
    doc,
    getDocs,
    onSnapshot,
    serverTimestamp,
    updateDoc,
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { auth, db } from './firebaseConfig';
import { CHAVE_ULTIMA_LOCALIZACAO } from './alertaService';
import { CHAVE_CACHE_CONTATOS } from './contatosService';
import { removerCodigoDisfarce } from './disguiseMode';
import { pastaDaUsuaria } from './registrosService';
import { emailFoiVerificado } from './verificarEmailService';

export interface DadosUsuaria {
    nome: string;
    email: string;
    telefone: string; // 55 + DDD + número
    bairro: string;
}

export type DadosEditaveis = Pick<DadosUsuaria, 'nome' | 'telefone' | 'bairro'>;

function uidAtual(): string {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Usuária não autenticada.');
    return uid;
}

/** Escuta o documento da usuária; a tela atualiza sozinha depois de editar. */
export function ouvirUsuaria(
    aoMudar: (dados: DadosUsuaria | null) => void,
    aoFalhar?: (erro: Error) => void
) {
    return onSnapshot(
        doc(db, 'usuarias', uidAtual()),
        (snap) => aoMudar(snap.exists() ? (snap.data() as DadosUsuaria) : null),
        (erro) => aoFalhar?.(erro)
    );
}

export function atualizarUsuaria(dados: DadosEditaveis) {
    return updateDoc(doc(db, 'usuarias', uidAtual()), {
        ...dados,
        updatedAt: serverTimestamp(),
    });
}

/** Tela inicial conforme a sessão: Login, VerificarEmail ou Home. */
export async function rotaDaSessao(): Promise<'Login' | 'VerificarEmail' | 'Home'> {
    if (!auth.currentUser) return 'Login';
    return (await emailFoiVerificado().catch(() => false)) ? 'Home' : 'VerificarEmail';
}

/** Envia o e-mail padrão do Firebase para a usuária criar uma nova senha. */
export function enviarEmailRedefinicaoSenha(email: string) {
    return sendPasswordResetEmail(auth, email.trim());
}

/** Apaga dados locais ao sair (inclui o código do disfarce). */
async function limparDadosLocais() {
    await AsyncStorage.multiRemove([CHAVE_CACHE_CONTATOS, CHAVE_ULTIMA_LOCALIZACAO]).catch(() => { });
    await removerCodigoDisfarce().catch(() => { });
}

export async function sairDaConta() {
    await limparDadosLocais();
    await signOut(auth);
}

/** Exclui a conta e todos os dados (pede a senha de novo). */
export async function excluirConta(senha: string) {
    const user = auth.currentUser;
    if (!user || !user.email) throw new Error('Usuária não autenticada.');

    await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email, senha)
    );

    // Subcoleções não são apagadas junto: apaga os contatos um a um
    const contatos = await getDocs(
        collection(db, 'usuarias', user.uid, 'contatosConfianca')
    );
    await Promise.all(contatos.docs.map((d) => deleteDoc(d.ref)));
    await deleteDoc(doc(db, 'usuarias', user.uid));

    await limparDadosLocais();
    // Apaga os registros desta conta
    await FileSystem.deleteAsync(pastaDaUsuaria(user.uid), { idempotent: true }).catch(() => { });
    await deleteUser(user); // por último
}

/** Troca a senha confirmando a atual. */
export async function alterarSenha(senhaAtual: string, novaSenha: string) {
    const user = auth.currentUser;
    if (!user || !user.email) throw new Error('Usuária não autenticada.');

    await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email, senhaAtual)
    );
    await updatePassword(user, novaSenha);
}
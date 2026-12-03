// Áudios, fotos e relatos na pasta interna do app
import * as FileSystem from 'expo-file-system/legacy';
import { auth } from './firebaseConfig';

export type TipoRegistro = 'audio' | 'foto' | 'relato';

// Uma pasta por conta
export function pastaDaUsuaria(uid = auth.currentUser?.uid) {
    if (!uid) throw new Error('Usuária não autenticada.');
    return `${FileSystem.documentDirectory}usuarias/${uid}/`;
}
const pastaRegistros = () => `${pastaDaUsuaria()}registros/`;
const pastaVisualizacao = () => `${pastaDaUsuaria()}visualizacao/`;

const ROTULOS: Record<TipoRegistro, string> = {
    audio: 'Áudio',
    foto: 'Foto',
    relato: 'Relato (PDF)',
};

const doisDigitos = (n: number) => String(n).padStart(2, '0');
const nomeDoArquivo = (uri: string) => uri.split('/').pop() ?? '';

// Endereço novo na pasta interna. Nome: tipo_AAAA-MM-DD_HH-MM-SS.ext
async function novoEndereco(tipo: TipoRegistro, extensao: string) {
    const pasta = pastaRegistros();
    await FileSystem.makeDirectoryAsync(pasta, { intermediates: true });
    const d = new Date();
    const carimbo =
        `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}_` +
        `${doisDigitos(d.getHours())}-${doisDigitos(d.getMinutes())}-${doisDigitos(d.getSeconds())}`;
    return `${pasta}${tipo}_${carimbo}.${extensao}`;
}

// Move um arquivo temporário (foto ou áudio) para a pasta interna
export async function guardarRegistro(uriTemporaria: string, tipo: TipoRegistro, extensao: string) {
    const destino = await novoEndereco(tipo, extensao);
    await FileSystem.moveAsync({ from: uriTemporaria, to: destino });
    return destino;
}

// Grava um conteúdo em base64 (o PDF) direto na pasta interna
export async function guardarRegistroBase64(base64: string, tipo: TipoRegistro, extensao: string) {
    const destino = await novoEndereco(tipo, extensao);
    await FileSystem.writeAsStringAsync(destino, base64, { encoding: FileSystem.EncodingType.Base64 });
    return destino;
}

// Endereços dos arquivos, mais recentes primeiro
export async function listarRegistros(): Promise<string[]> {
    const pasta = pastaRegistros();
    const { exists } = await FileSystem.getInfoAsync(pasta);
    if (!exists) return [];
    const nomes = await FileSystem.readDirectoryAsync(pasta);
    return nomes.sort().reverse().map((nome) => pasta + nome);
}

export function tipoDoRegistro(uri: string): TipoRegistro {
    return nomeDoArquivo(uri).split('_')[0] as TipoRegistro;
}

// ".../audio_2026-10-15_19-41-03.m4a" -> "Áudio · 15/10/2026 às 19:41"
export function descreverRegistro(uri: string): string {
    const [tipo, data, hora] = nomeDoArquivo(uri).split('.')[0].split('_');
    const [ano, mes, dia] = data.split('-');
    const [h, m] = hora.split('-');
    return `${ROTULOS[tipo as TipoRegistro]} · ${dia}/${mes}/${ano} às ${h}:${m}`;
}

export function lerEmBase64(uri: string) {
    return FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
}

// Cópia HTML do relato para ler no app
const visualizacaoDe = (pdf: string) => `${pastaVisualizacao()}${nomeDoArquivo(pdf)}.html`;

export async function guardarVisualizacao(pdf: string, html: string) {
    await FileSystem.makeDirectoryAsync(pastaVisualizacao(), { intermediates: true });
    await FileSystem.writeAsStringAsync(visualizacaoDe(pdf), html);
}

// HTML do relato, ou null se ele foi gerado antes de existir a visualização
export async function lerVisualizacao(pdf: string): Promise<string | null> {
    const destino = visualizacaoDe(pdf);
    const { exists } = await FileSystem.getInfoAsync(destino);
    return exists ? FileSystem.readAsStringAsync(destino) : null;
}

export async function apagarRegistro(uri: string) {
    await FileSystem.deleteAsync(uri, { idempotent: true });
    await FileSystem.deleteAsync(visualizacaoDe(uri), { idempotent: true });
}

// Envia vários arquivos de uma vez (só funciona no APK)
const PASTA_ENVIO = `${FileSystem.cacheDirectory}envio/`;

export async function compartilharRegistros(uris: string[]) {
    const { default: Share } = await import('react-native-share');

    // Apaga as cópias do envio anterior e prepara as novas
    await FileSystem.deleteAsync(PASTA_ENVIO, { idempotent: true });
    await FileSystem.makeDirectoryAsync(PASTA_ENVIO, { intermediates: true });
    const copias = await Promise.all(
        uris.map(async (uri) => {
            const copia = PASTA_ENVIO + nomeDoArquivo(uri);
            await FileSystem.copyAsync({ from: uri, to: copia });
            return copia;
        })
    );

    await Share.open({
        title: 'Enviar para quem pode ajudar',
        urls: copias,
        failOnCancel: false,
    });
}
// Grava o áudio enquanto a tela de emergência está aberta
import { useEffect, useRef } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
    RecordingPresets,
    requestRecordingPermissionsAsync,
    setAudioModeAsync,
    useAudioRecorder,
} from 'expo-audio';
import { guardarRegistro } from '../services/registrosService';

// Pede microfone e notificação antes da emergência
export async function pedirPermissoesGravacao() {
    const microfone = await requestRecordingPermissionsAsync();
    // Android exige notificação para gravar em segundo plano
    const notificacao =
        Platform.OS === 'android'
            ? await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => null)
            : null;
    return { microfone: microfone.granted, segundoPlano: notificacao === PermissionsAndroid.RESULTS.GRANTED };
}

export function useGravacaoSOS() {
    const navigation = useNavigation();
    const gravador = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
    const iniciou = useRef(false);

    async function prepararGravacao(segundoPlano: boolean) {
        await setAudioModeAsync({
            allowsRecording: true,
            allowsBackgroundRecording: segundoPlano,
            playsInSilentMode: true,
            interruptionMode: 'mixWithOthers',
            shouldPlayInBackground: false,
            shouldRouteThroughEarpiece: false,
        });
        await gravador.prepareToRecordAsync();
    }

    useEffect(() => {
        (async () => {
            const { microfone, segundoPlano } = await pedirPermissoesGravacao();
            if (!microfone) return console.log('Gravação: microfone não permitido');
            try {
                await prepararGravacao(segundoPlano);
            } catch {
                // Expo Go: grava só com o app aberto
                await prepararGravacao(false);
            }
            gravador.record();
            iniciou.current = true;
            console.log('Gravação: iniciada');
        })().catch((erro) => console.log('Gravação: erro ao iniciar', erro));
    }, [gravador]);

    // Salva o áudio antes de sair da tela
    useEffect(
        () =>
            navigation.addListener('beforeRemove', (e) => {
                if (!iniciou.current) return;
                iniciou.current = false;
                e.preventDefault();
                (async () => {
                    await gravador.stop(); // finaliza mesmo se o Android pausou
                    if (gravador.uri) await guardarRegistro(gravador.uri, 'audio', 'm4a');
                    console.log('Gravação: salva');
                })()
                    .catch((erro) => console.log('Gravação: erro ao salvar', erro))
                    .finally(() => navigation.dispatch(e.data.action));
            }),
        [navigation, gravador]
    );
}
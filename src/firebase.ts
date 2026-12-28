import { initializeApp } from 'firebase/app';
import { doc, getFirestore, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { mergeAppData } from './merge';
import type { AppData } from './types';

/** Carregado só quando AMBIENTE === 'producao' (ver config.ts). */
const db = getFirestore(initializeApp({
  apiKey: 'AIzaSyDx3FgH2_rSTyQ561q4bjE8TZUJ_FGhJl8',
  authDomain: 'cronoplano.firebaseapp.com',
  projectId: 'cronoplano',
  storageBucket: 'cronoplano.firebasestorage.app',
  messagingSenderId: '162271814959',
  appId: '1:162271814959:web:eaea9db17a2c216fb0adda'
}));
const ref = doc(db, 'cronoplano', 'data');

export function listen(onData: (d: Partial<AppData> | null) => void, onError: () => void) {
  return onSnapshot(ref, s => {
    // Sem rede e sem cache, o SDK avisa "não existe" vindo do cache. Isso não é um banco vazio.
    if (!s.exists() && s.metadata.fromCache) return onError();
    onData(s.exists() ? (s.data() as Partial<AppData>) : null);
  }, err => { console.warn('[Firestore]', err); onError(); });
}

/** Transação: lê, une e grava de forma atômica. Duas pessoas salvando juntas não se sobrescrevem. */
export function save(getLocal: () => AppData): Promise<AppData> {
  return runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    const raw = snap.exists() ? snap.data() : {};
    const merged = mergeAppData(getLocal(), raw as Partial<AppData>);
    tx.set(ref, { ...raw, ...JSON.parse(JSON.stringify(merged)), updatedAt: serverTimestamp() });
    return merged;
  });
}

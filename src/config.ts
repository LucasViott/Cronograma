/**
 * CHAVE ÚNICA ENTRE TESTE E PRODUÇÃO.
 *
 * 'teste'    -> dados fictícios, gravados só no navegador. O código do Firebase nem entra no pacote.
 * 'producao' -> dados reais da equipe, sincronizados no Firestore.
 *
 * Só troque para 'producao' depois da aprovação do modelo.
 */
export const AMBIENTE = 'producao' as 'teste' | 'producao';
export const TESTE = AMBIENTE === 'teste';

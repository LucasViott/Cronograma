# Cronoplano

Organização do dia da equipe de Qualidade & Treinamento: tarefas do dia, prazos, visão do mês, painel e equipe. Feito para uso no computador, a partir de 1024 px de largura.

TypeScript, Vite e Firestore, sem framework.

## Rodar

```bash
bun install
```

```bash
bun run dev
```

`npm install` também funciona. Abre em http://localhost:3000.

| Comando | O que faz |
| --- | --- |
| `bun run build` | Gera a pasta `dist` |
| `bun run test` | Testes da mesclagem de dados e da entrada rápida |
| `bun run lint` | Checagem de tipos |

## Teste e produção

A chave única é `AMBIENTE`, em `src/config.ts`.

| Valor | Dados | Banco |
| --- | --- | --- |
| `teste` | Pessoas e tarefas fictícias, gravadas só no navegador | O código do Firebase nem entra no pacote |
| `producao` | Dados reais da equipe | Firestore, documento `cronoplano/data` |

## Antes de ativar em produção

1. Exportar uma cópia do documento `cronoplano/data` pelo console do Firebase.
2. Conferir as regras de acesso do Firestore no console. A sincronização foi ensaiada no emulador, com dados no formato da versão anterior, mas não no banco real.
3. Trocar `AMBIENTE` para `producao` e publicar.
4. Pedir que todos recarreguem a página. Uma aba antiga aberta ainda grava pelo código anterior.

## Pendências conhecidas

- **Acesso:** o login é feito no navegador, sem Firebase Auth. A separação entre líder e membro existe só na tela.
- **Tamanho:** todos os dados ficam em um único documento, e o Firestore limita cada documento a 1 MiB. O site avisa o líder a partir de 800 KB.

## Onde fica cada coisa

| Arquivo | Conteúdo |
| --- | --- |
| `src/store.ts` | Estado, regras e sincronização |
| `src/merge.ts` | Mesclagem entre aparelhos (função pura, testada) |
| `src/quick.ts` | Leitura da entrada rápida |
| `src/views.ts`, `src/forms.ts`, `src/ui.ts` | Telas, formulários e avisos |
| `src/excel.ts` | Importar e exportar planilhas |
| `src/demo.ts` | Dados fictícios da versão de teste |

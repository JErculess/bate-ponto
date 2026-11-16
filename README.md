# Bate-Ponto — 0.2.0

Protótipo Android/iOS com React Native, Expo SDK 54 e SQLite local. Projeto Expo: `@jerculess-team/bate-ponto`. Android: `com.jerculess.bateponto`.

## Abas

- **Ponto:** cronômetro por jornada, entrada, intervalos, retorno, saída e registros do dia. O tempo é reconstruído dos horários persistidos, inclusive depois de fechar o app. Intervalos não contam como trabalho. Uma única jornada pode ficar aberta.
- **Horas:** navegação por semana e mês, total diário/semanal/mensal, média diária do mês e excedentes estimados. A média usa somente dias com trabalho registrado. Sessões atravessando meia-noite são repartidas por data. A jornada em andamento entra nos totais.
- **Agenda:** adicionar, editar, concluir, reabrir e excluir projetos, com cliente opcional, prazo e observações. Destaques para atrasados, prazo hoje e próximos três dias. Sem notificações nesta versão.
- **Ganhos:** salário e horas extras pagos em cada quinzena, comissão no último dia do mês e descontos. Soma em centavos, total de cada quinzena e total líquido do mês. Valores são declarados pelo usuário; não são inferidos do total recebido.
- **Meu Trabalho:** salário, jornada, divisor, horários, adicional, informação de compensação e histórico das configurações com data de validade.

## Armazenamento e atualização

Tudo permanece no aparelho em `bateponto.db`. A migração adiciona tabelas de jornadas, projetos e ganhos sem apagar configurações da versão 0.1.0. Instalar atualização por cima com o mesmo pacote e a mesma chave deve preservar os dados. Não desinstale a versão anterior nem limpe seus dados para atualizar.

As jornadas guardam uma cópia das configurações usadas na entrada. A configuração do primeiro registro do dia fornece a referência diária. Para a referência semanal, os dias sem sessão usam a versão válida naquela data. Alterações de configuração não reescrevem jornadas anteriores.

Cronômetro usa os horários do aparelho; não usa serviço contínuo em segundo plano. Ao reabrir, reconstrói a duração. Use data/hora automáticas. Mudanças manuais do relógio ou de fuso podem afetar o acompanhamento; retrocessos detectados são bloqueados ao registrar nova batida. Datas, semanas e prazos seguem o fuso atual do aparelho.

Não há login, sincronização ou backup remoto. Desinstalar, limpar dados ou perder o aparelho pode resultar em perda de dados. O esquema em `supabase/schema.sql` é apenas uma preparação inicial de configurações e não cobre as novas tabelas locais.

## Limites dos cálculos

A estimativa de excedentes considera segunda a sexta, jornada semanal cadastrada e declaração de compensação. Com compensação declarada, a referência diária é a jornada semanal dividida por cinco. Sem compensação, usa o menor valor entre oito horas e jornada semanal dividida por cinco. Sábados e domingos têm referência contratual zero neste modelo. Sem compensação informada ou configuração histórica suficiente, a estimativa semanal fica pendente.

Excedentes semanais e diários não são somados em duplicidade: usa o maior entre a soma dos diários e o excesso sobre a referência semanal. No mês, a soma exibida é apenas de excedentes diários; não representa fechamento de folha e não atribui automaticamente a um mês excedentes de semanas que atravessam dois meses.

Não aplica feriados, tolerâncias, banco de horas, adicional noturno, DSR, instrumentos coletivos nem regras especiais de comissionistas. Ganhos são valores declarados recebidos, separados da estimativa de horas; a tela não calcula impostos, reflexos de comissões ou diferenças salariais devidas. Não foi validado como sistema oficial de registro eletrônico de ponto. É necessário validar requisitos trabalhistas antes de comercialização com essa finalidade.

## Executar e gerar APK

Node.js 24 recomendado para os testes com SQLite integrado.

```sh
npm ci
npm test
npx expo install --check
npx expo start
```

```sh
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

`preview` gera APK instalável sem Expo Go; `production` gera AAB para futura distribuição na loja. Preserve a conta e a chave Android para poder atualizar o aplicativo. Não adicione senhas, tokens ou chaves de assinatura ao repositório.

## Verificação

12 testes automatizados de horários, estados de jornada, intervalos, versões, semana/mês, projetos, centavos e migração/persistência usando SQLite real do Node. O adaptador de teste exercita o SQL local; não substitui teste no Android. Exportação do bundle Android concluída. As novas telas ainda precisam ser testadas em aparelho real.

A auditoria de dependências herdada do protótipo SDK 54 apresentou 14 avisos, incluindo dois altos em ferramentas de processamento de imagens/CSS. Revisar antes de distribuição de produção.

## Referências

- [Expo SQLite](https://docs.expo.dev/versions/v54.0.0/sdk/sqlite/)
- [Geração de APK](https://docs.expo.dev/build-reference/apk/)
- [CLT](https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm)

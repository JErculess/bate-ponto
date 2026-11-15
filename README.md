# Bate-Ponto — primeira versão

Aplicativo React Native/Expo para Android e iOS. Implementado: Meu Trabalho editável, validação, armazenamento SQLite offline, histórico imutável de configurações e prévia dos horários informados.

## Executar

Com Node.js e npm instalados, nesta pasta:

```sh
npm install
npx expo install --fix
npm test
npm start
```

Base Expo SDK 54. Use um cliente de desenvolvimento compatível com esse SDK; o Expo Go atual pode exigir atualização do projeto. Para compilação local de iOS é necessário macOS/Xcode. Esta entrega não contém APK nem publicação em lojas.

## Gerar o APK Android

O perfil `preview` de `eas.json` gera um APK instalável, independente do Expo Go. A compilação usa uma conta Expo e o serviço EAS Build; ainda não foi iniciada nesta entrega.

```sh
npx eas-cli@latest login
npx eas-cli@latest build:configure --platform android
npx eas-cli@latest build --platform android --profile preview
```

Na primeira configuração, vincule o projeto à conta Expo proprietária. Preserve os perfis de `eas.json`. Permita que o EAS gere a chave de assinatura Android e guarde o acesso à conta: essa chave será necessária para futuras atualizações. Não envie senhas, tokens ou chaves para o repositório.

Após a compilação terminar, o EAS fornece o link do APK para abrir no Android. O aparelho poderá pedir autorização para instalar pelo navegador. Teste salvar, fechar e reabrir o app antes de usar seus dados reais. O pacote Android é `com.jerculess.bateponto`.

## Comportamento

- Valores iniciais: R$ 2.200, 44h/semana, divisor 220, adicional 50%, 08:00–19:00 e almoço 13:00–15:00.
- Horário calculado: 9h/dia, 45h/semana. O excesso semanal exibido não determina sozinho as horas extras devidas.
- Salvar cria uma versão local. Validade e ordem de gravação determinam a versão vigente; a tela abre a última edição salva e identifica separadamente a vigente hoje.
- A data retroativa pede confirmação. Nenhum fechamento é recalculado nesta versão.
- Dados ficam apenas no aparelho, sem backup remoto. Desinstalar o app pode apagá-los.
- A indicação de compensação é declaratória; o aplicativo não valida um acordo jurídico.

## Próximas etapas

Ainda não implementados: batidas de ponto, login, sincronização, comissões, fechamento, convenção coletiva e cálculo trabalhista definitivo. A prévia considera apenas o salário fixo e não substitui folha de pagamento.

`supabase/schema.sql` prepara a tabela remota com acesso restrito por usuário. Não foi aplicado a nenhum servidor. Para conectar: definir o projeto Supabase, autenticação, vinculação dos dados locais à conta e sincronização idempotente por client_id. Usar chave pública com RLS; nunca colocar service_role no aplicativo. Conflitos entre aparelhos devem ser revisados antes da escolha da configuração aplicável.

## Referências

- Expo SQLite: https://docs.expo.dev/versions/v54.0.0/sdk/sqlite/
- CLT: https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm

A conferência jurídica deve incluir a categoria, localidade e instrumentos coletivos aplicáveis antes da ativação de cálculos definitivos.

## Verificação local da preparação Android

Dependências compatíveis segundo `expo install --check`; exportação do bundle Android concluída. Ainda não houve execução em aparelho ou geração de APK. A auditoria inicial encontrou 14 avisos nas dependências, incluindo dois de severidade alta em ferramentas de processamento de imagens/CSS; revisar e corrigir antes de distribuição de produção.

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

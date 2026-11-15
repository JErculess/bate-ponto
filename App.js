import React, { useEffect, useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View, KeyboardAvoidingView, Platform } from 'react-native';
import { defaults, summarize, validate, duration, versionForDate } from './src/rules.mjs';
import { listVersions, saveVersion } from './src/storage';

const money = value => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const today = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };
const fields = [
  ['salary', 'Salário mensal (R$)', 'decimal-pad'], ['weeklyHours', 'Jornada semanal (horas)', 'decimal-pad'],
  ['divisor', 'Divisor mensal (horas)', 'decimal-pad'], ['extraPercent', 'Adicional de hora extra (%)', 'decimal-pad'],
  ['start', 'Entrada', 'numbers-and-punctuation'], ['lunchStart', 'Saída para almoço', 'numbers-and-punctuation'],
  ['lunchEnd', 'Retorno do almoço', 'numbers-and-punctuation'], ['end', 'Saída', 'numbers-and-punctuation'],
  ['effectiveFrom', 'Válido a partir de (AAAA-MM-DD)', 'numbers-and-punctuation'],
];

export default function App() {
  const [config, setConfig] = useState({ ...defaults, effectiveFrom: today() });
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [dirty, setDirty] = useState(false);
  const load = async () => {
    setLoading(true); setFailed(false);
    try { const rows = await listVersions(); setVersions(rows); if (rows.length) setConfig(rows[0].config); }
    catch { setFailed(true); Alert.alert('Não foi possível abrir os dados', 'Tente novamente para preservar seu histórico.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  let summary = null;
  try { summary = summarize(config); } catch {}
  const active = versionForDate(versions, today());
  const save = async () => {
    try { validate(config); } catch (error) { Alert.alert('Confira os dados', error.message); return; }
    const persist = async () => {
      setSaving(true);
      try { setVersions(await saveVersion(config)); setDirty(false); Alert.alert('Configuração salva', 'Uma nova versão foi guardada neste aparelho.'); }
      catch { Alert.alert('Não foi possível salvar', 'Seus campos continuam na tela. Tente novamente.'); }
      finally { setSaving(false); }
    };
    if (config.effectiveFrom < today()) Alert.alert('Alteração retroativa', 'Esta versão terá validade em uma data anterior. O histórico será preservado.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Salvar versão', onPress: persist }]);
    else await persist();
  };
  return <SafeAreaView style={styles.screen}>
    <StatusBar barStyle="light-content" backgroundColor="#102b29" />
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>BATE-PONTO</Text>
        <Text style={styles.title}>Meu Trabalho</Text>
        <Text style={styles.subtitle}>Sua jornada, organizada.</Text>
        <View style={styles.badge}><Text style={styles.badgeText}>{loading ? 'Abrindo seus dados…' : failed ? 'Armazenamento indisponível' : dirty ? 'Alterações ainda não salvas' : versions.length ? 'Salvo neste aparelho · sem sincronização' : 'Preencha e salve para começar'}</Text></View>
        {failed && <TouchableOpacity accessibilityRole="button" onPress={load}><Text style={styles.retry}>Tentar novamente</Text></TouchableOpacity>}
        <View style={styles.card}>
          <Text style={styles.heading}>Contrato e horários</Text>
          <Text style={styles.note}>Segunda a sexta · intervalo sem trabalho</Text>
          {fields.map(([key, label, keyboardType]) => <View key={key} style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            <TextInput accessibilityLabel={label} style={styles.input} value={config[key]} editable={!loading && !saving && !failed} keyboardType={keyboardType} autoCorrect={false} onChangeText={value => { setConfig(previous => ({ ...previous, [key]: value })); setDirty(true); }} />
          </View>)}
          <Text style={styles.label}>Há acordo de compensação do sábado?</Text>
          <View style={styles.choices}>{[['unknown', 'Não sei'], ['yes', 'Sim'], ['no', 'Não']].map(([value, label]) => <TouchableOpacity accessibilityRole="radio" accessibilityState={{ checked: config.compensation === value }} disabled={loading || saving || failed} key={value} onPress={() => { setConfig(previous => ({ ...previous, compensation: value })); setDirty(true); }} style={[styles.choice, config.compensation === value && styles.selected]}><Text style={config.compensation === value ? styles.selectedText : styles.choiceText}>{label}</Text></TouchableOpacity>)}</View>
          <Text style={styles.note}>A informação deve corresponder ao acordo aplicável ao seu contrato.</Text>
        </View>
        {summary && <View style={styles.card}>
          <Text style={styles.heading}>Prévia dos horários informados</Text>
          <Text style={styles.metric}>{duration(summary.worked)} por dia</Text>
          <Text style={styles.body}>{duration(summary.weekly)} por semana · {duration(summary.aboveWeekly)} acima da jornada contratual semanal</Text>
          <View style={styles.line} />
          <Text style={styles.body}>Hora sobre salário fixo: {money(summary.hourly)}</Text>
          <Text style={styles.body}>Hora extra sobre salário fixo: {money(summary.overtime)}</Text>
          <Text style={styles.warning}>Prévia, sem apuração de pagamento. A compensação, a convenção coletiva e eventuais comissões precisam ser consideradas. O excesso semanal não substitui a apuração diária.</Text>
        </View>}
        <TouchableOpacity accessibilityRole="button" disabled={loading || saving || failed} onPress={save} style={[styles.button, (loading || saving || failed) && { opacity: 0.5 }]}><Text style={styles.buttonText}>{saving ? 'Salvando…' : 'Salvar nova versão'}</Text></TouchableOpacity>
        <View style={styles.card}>
          <Text style={styles.heading}>Histórico das configurações</Text>
          <Text style={styles.note}>{active ? `Versão vigente hoje: ${active.sequence}` : 'Nenhuma configuração vigente salva.'}</Text>
          {!versions.length && <Text style={styles.body}>As versões aparecerão aqui após salvar.</Text>}
          {versions.map(version => <View key={version.id} style={styles.history}><Text style={styles.label}>Versão {version.sequence} · válida em {version.config.effectiveFrom.split('-').reverse().join('/')}</Text><Text style={styles.body}>{version.config.start}–{version.config.end} · almoço {version.config.lunchStart}–{version.config.lunchEnd}</Text><Text style={styles.note}>Salário: R$ {version.config.salary} · jornada: {version.config.weeklyHours}h/semana</Text></View>)}
        </View>
        <Text style={styles.footer}>Primeira versão · configurações locais. Registro de ponto, comissões e conexão com Supabase ainda não estão ativos.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#102b29' }, content: { padding: 22, paddingTop: 32, paddingBottom: 48 },
  brand: { color: '#9ed6c2', fontWeight: '700', fontSize: 12, letterSpacing: 2 }, title: { color: '#fff', fontWeight: '800', fontSize: 34, marginTop: 18 }, subtitle: { color: '#c2d7d1', fontSize: 16, marginTop: 6 },
  badge: { backgroundColor: '#21433e', padding: 12, borderRadius: 12, marginVertical: 22 }, badgeText: { color: '#d0eadf', fontSize: 13 },
  card: { backgroundColor: '#f9faf6', padding: 20, borderRadius: 20, marginBottom: 18 }, heading: { color: '#153c34', fontSize: 20, fontWeight: '700', marginBottom: 8 },
  note: { color: '#5b6d66', fontSize: 13, lineHeight: 20, marginBottom: 12 }, label: { color: '#284a40', fontWeight: '600', fontSize: 14, marginBottom: 7 }, field: { marginBottom: 16 },
  input: { backgroundColor: '#fff', borderColor: '#c7d6cd', borderWidth: 1, borderRadius: 10, padding: 13, fontSize: 17, color: '#102b29' },
  choices: { flexDirection: 'row', gap: 8, marginVertical: 8 }, choice: { flex: 1, padding: 12, borderWidth: 1, borderColor: '#c7d6cd', borderRadius: 10, alignItems: 'center' }, selected: { backgroundColor: '#185b45', borderColor: '#185b45' }, selectedText: { color: '#fff', fontWeight: '700' }, choiceText: { color: '#284a40' },
  metric: { color: '#185b45', fontSize: 29, fontWeight: '800', marginVertical: 8 }, body: { color: '#344d43', fontSize: 15, lineHeight: 23 }, line: { height: 1, backgroundColor: '#dce4dc', marginVertical: 16 },
  warning: { color: '#72521d', backgroundColor: '#fff0cd', padding: 12, borderRadius: 10, marginTop: 14, fontSize: 13, lineHeight: 20 },
  button: { backgroundColor: '#c9ef9a', padding: 18, borderRadius: 14, alignItems: 'center', marginBottom: 22 }, buttonText: { color: '#173a29', fontWeight: '800', fontSize: 16 }, history: { borderTopWidth: 1, borderColor: '#dce4dc', paddingTop: 14, marginTop: 8 }, footer: { color: '#c2d7d1', lineHeight: 20, fontSize: 12 }, retry: { color: '#c9ef9a', marginBottom: 16 },
});

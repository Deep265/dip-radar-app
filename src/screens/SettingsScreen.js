import React, { useState } from 'react';
import { View, Text, Switch, ScrollView, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import Slider from '@react-native-community/slider';
import { colors } from '../theme/theme';
import {
  registerSubscriberEmail,
  triggerTestAlert,
  getBackendUrl,
  setBackendUrl,
  getEngineMode,
  setEngineMode,
  setApiKeys,
} from '../data/stocks';
import { getFinnhubKey, setFinnhubKey, getAlphaVantageKey, setAlphaVantageKey } from '../services/apiKeys';

export default function SettingsScreen({ threshold, setThreshold, onTriggerAlert }) {
  const [engineMode, setMode] = useState(getEngineMode());
  const [emailOn, setEmailOn] = useState(true);
  const [pushOn, setPushOn] = useState(true);
  const [muteMarket, setMuteMarket] = useState(false);
  const [userEmail, setUserEmail] = useState('investor@example.com');
  const [apiUrl, setApiUrl] = useState(getBackendUrl());
  const [resendApiKey, setResendApiKey] = useState('');
  const [finnhubKey, setFinnhubKeyState] = useState(getFinnhubKey());
  const [alphaKey, setAlphaKeyState] = useState(getAlphaVantageKey());
  const [statusMsg, setStatusMsg] = useState('');

  const handleModeChange = (mode) => {
    setMode(mode);
    setEngineMode(mode);
    setStatusMsg(`Engine Mode set to: ${mode === 'embedded' ? 'Embedded On-Device (Standalone)' : 'External Python Server'}`);
  };

  const handleSaveEmail = async () => {
    if (!userEmail || !userEmail.includes('@')) {
      setStatusMsg('Please enter a valid email address.');
      return;
    }
    setBackendUrl(apiUrl);
    setApiKeys({ resendApiKey });
    const res = await registerSubscriberEmail(userEmail, threshold, muteMarket);
    setStatusMsg(res.message || `Saved email ${userEmail} for dip alerts!`);
  };

  const handleSendTestEmail = async () => {
    setStatusMsg('Generating dip alert notification...');
    setApiKeys({ resendApiKey });

    // 1. Immediately trigger on-device alert modal & vibration
    if (onTriggerAlert) {
      onTriggerAlert({
        ticker: 'NVDA',
        name: 'NVIDIA Corp',
        actual: -5.4,
        cls: 'market',
        news: 'Broad market technology index profit booking. Fundamental semiconductor demand intact.',
      });
    }

    // 2. Dispatch email
    const res = await triggerTestAlert(userEmail, threshold);
    if (res.status === 'triggered' || res.status === 'sent') {
      setStatusMsg(`Alert popup triggered on phone & sent to ${userEmail}!`);
    } else {
      setStatusMsg(res.message || res.error || 'Alert triggered on phone.');
    }
  };

  const handleSaveApiKeys = () => {
    setFinnhubKey(finnhubKey);
    setAlphaVantageKey(alphaKey);
    setStatusMsg('✅ API Keys saved successfully!');
  };

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      
      {/* API Keys Section */}
      <Section title="🔑 Data API Keys">
        <View style={styles.cardBox}>
          <Text style={styles.lbl}>Finnhub API Key</Text>
          <Text style={styles.sub}>Powers news & sentiment (free at finnhub.io)</Text>
          <TextInput
            style={styles.input}
            value={finnhubKey}
            onChangeText={setFinnhubKeyState}
            placeholder="Your Finnhub API key"
            placeholderTextColor={colors.textFaint}
            autoCapitalize="none"
            secureTextEntry
          />

          <Text style={[styles.lbl, { marginTop: 12 }]}>Alpha Vantage API Key</Text>
          <Text style={styles.sub}>Powers technical indicators (free at alphavantage.co)</Text>
          <TextInput
            style={styles.input}
            value={alphaKey}
            onChangeText={setAlphaKeyState}
            placeholder="Your Alpha Vantage API key"
            placeholderTextColor={colors.textFaint}
            autoCapitalize="none"
            secureTextEntry
          />

          <TouchableOpacity style={styles.btnPrimary} onPress={handleSaveApiKeys}>
            <Text style={styles.btnPrimaryText}>Save API Keys</Text>
          </TouchableOpacity>
        </View>
      </Section>

      <Section title="Analysis Engine Mode">
        <View style={styles.cardBox}>
          <Text style={styles.lbl}>Engine Location</Text>
          <Text style={styles.sub}>Choose whether dip decomposition runs directly on your phone or on an external server</Text>
          
          <View style={styles.modeRow}>
            <TouchableOpacity
              style={[styles.modeBtn, engineMode === 'embedded' && styles.modeBtnActive]}
              onPress={() => handleModeChange('embedded')}
            >
              <Text style={[styles.modeBtnText, engineMode === 'embedded' && styles.modeBtnTextActive]}>
                ⚡ Standalone On-Device
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeBtn, engineMode === 'server' && styles.modeBtnActive]}
              onPress={() => handleModeChange('server')}
            >
              <Text style={[styles.modeBtnText, engineMode === 'server' && styles.modeBtnTextActive]}>
                🐍 Python Backend API
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Section>

      <Section title="Email Alert Setup">
        <View style={styles.cardBox}>
          <Text style={styles.lbl}>Registered Alert Email</Text>
          <Text style={styles.sub}>Receive instant alerts when a tracked stock drops past threshold</Text>
          <TextInput
            style={styles.input}
            value={userEmail}
            onChangeText={setUserEmail}
            placeholder="your-email@domain.com"
            placeholderTextColor={colors.textFaint}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          {engineMode === 'embedded' && (
            <View style={{ marginTop: 10 }}>
              <Text style={styles.lbl}>Direct Email Key (Optional)</Text>
              <Text style={styles.sub}>Resend API Key for direct inbox delivery (re_123...)</Text>
              <TextInput
                style={styles.input}
                value={resendApiKey}
                onChangeText={setResendApiKey}
                placeholder="re_xxxxxxxxxxxxxx"
                placeholderTextColor={colors.textFaint}
                autoCapitalize="none"
                secureTextEntry
              />
            </View>
          )}

          <TouchableOpacity style={styles.btnPrimary} onPress={handleSaveEmail}>
            <Text style={styles.btnPrimaryText}>Save Email Alert Settings</Text>
          </TouchableOpacity>
        </View>

        <View style={{ marginTop: 10 }}>
          <TouchableOpacity style={styles.btnSecondary} onPress={handleSendTestEmail}>
            <Text style={styles.btnSecondaryText}>⚡ Send Test Dip Alert Now</Text>
          </TouchableOpacity>
        </View>

        {statusMsg ? (
          <View style={styles.statusBox}>
            <Text style={styles.statusText}>{statusMsg}</Text>
          </View>
        ) : null}
      </Section>

      {engineMode === 'server' && (
        <Section title="Backend Connection">
          <View style={styles.cardBox}>
            <Text style={styles.lbl}>Python Backend API URL</Text>
            <Text style={styles.sub}>Connects to remote server.py instance</Text>
            <TextInput
              style={styles.input}
              value={apiUrl}
              onChangeText={(val) => {
                setApiUrl(val);
                setBackendUrl(val);
              }}
              placeholder="http://localhost:8000"
              placeholderTextColor={colors.textFaint}
              autoCapitalize="none"
            />
          </View>
        </Section>
      )}

      <Section title="Detection Parameters">
        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.lbl}>Dip threshold</Text>
            <Text style={styles.sub}>
              Flag a stock when it falls{' '}
              <Text style={{ color: colors.amber, fontWeight: '700' }}>{threshold}%</Text> or more in a session
            </Text>
          </View>
        </View>
        <Slider
          minimumValue={1}
          maximumValue={12}
          step={1}
          value={threshold}
          onValueChange={setThreshold}
          minimumTrackTintColor={colors.amber}
          maximumTrackTintColor={colors.line}
          thumbTintColor={colors.amber}
        />
      </Section>

      <Section title="Alert Channels">
        <ToggleRow label="Email alerts" sub="Sent to registered address" value={emailOn} onChange={setEmailOn} />
        <ToggleRow label="Push notifications" sub="Instant trigger on background dip detection" value={pushOn} onChange={setPushOn} />
        <ToggleRow
          label="Mute market-wide dips"
          sub='Skip email alerts for temporary market-wide drops'
          value={muteMarket}
          onChange={setMuteMarket}
        />
      </Section>
    </ScrollView>
  );
}

function Section({ title, children }) {
  return (
    <View style={{ marginBottom: 22 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function ToggleRow({ label, sub, value, onChange }) {
  return (
    <View style={styles.settingRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.lbl}>{label}</Text>
        <Text style={styles.sub}>{sub}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.surface2, true: 'rgba(245,166,35,0.35)' }}
        thumbColor={value ? colors.amber : colors.textFaint}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  sectionTitle: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: colors.textFaint,
    marginBottom: 10,
    fontWeight: '700',
  },
  cardBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  modeRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
  },
  modeBtnActive: { backgroundColor: colors.surface2, borderColor: colors.amber },
  modeBtnText: { fontSize: 10.5, fontWeight: '600', color: colors.textFaint },
  modeBtnTextActive: { color: colors.amber, fontWeight: '800' },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  lbl: { fontSize: 13, fontWeight: '600', color: colors.text },
  sub: { fontSize: 11, color: colors.textFaint, marginTop: 2, marginBottom: 8 },
  input: {
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    color: colors.text,
    fontFamily: 'monospace',
    fontSize: 13,
    marginTop: 4,
  },
  btnPrimary: {
    backgroundColor: colors.amber,
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 12,
  },
  btnPrimaryText: { color: '#1A1200', fontWeight: '800', fontSize: 13 },
  btnSecondary: {
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.amber,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnSecondaryText: { color: colors.amber, fontWeight: '700', fontSize: 13 },
  statusBox: {
    backgroundColor: 'rgba(16,185,129,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.3)',
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  statusText: { color: colors.green, fontSize: 12, fontWeight: '600', textAlign: 'center' },
});

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Switch,
  Platform,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useColorScheme } from '@/components/useColorScheme';
import { getThemeColors } from '@/src/constants/Theme';
import { useApp } from '@/src/context/AppContext';
import { useSendNotification } from '@/hooks/useSendNotification';
import { useNotificationResponse } from '@/hooks/useNotificationResponse';
import { DeviceNotificationView } from '@/src/components/profile/DeviceNotificationView';
import { NotificationPipelineStage } from '@/src/types/notifications';

export interface PushNotificationTesterProps {
  onDismiss?: () => void;
  showCardOnly?: boolean;
}

type HubTabKey = 'local' | 'token' | 'remote' | 'routing';

const DELAY_OPTIONS = [
  { label: '5 detik', seconds: 5 },
  { label: '10 detik', seconds: 10 },
  { label: '30 detik', seconds: 30 },
  { label: '60 detik', seconds: 60 },
];

const DAILY_PRESETS = [
  { label: '08:00 Pagi', hour: 8, minute: 0 },
  { label: '12:00 Siang', hour: 12, minute: 0 },
  { label: '19:00 Malam', hour: 19, minute: 0 },
];

const ROUTE_TARGETS = [
  { label: 'Hidden Gem Sumba', route: '/gem/gem-1' },
  { label: 'Lokakarya Batik', route: '/experience/exp-1' },
  { label: 'Tenun Ikat', route: '/product/prod-1' },
  { label: 'Toko Kriya', route: '/(tabs)/store' },
  { label: 'Beranda', route: '/(tabs)' },
];

export function PushNotificationTester(_props: PushNotificationTesterProps) {
  const systemScheme = useColorScheme();
  const { userPreferences } = useApp();
  const themeColors = getThemeColors(userPreferences.theme, systemScheme);

  const {
    pushToken,
    title,
    setTitle,
    body,
    setBody,
    targetScreen,
    setTargetScreen,
    isSending,
    isScheduling,
    pipelineStage,
    logs,
    lastTicket,
    scheduledList,
    lastScheduledId,
    currentBannerNotification,
    history,
    sendViaServerApi,
    sendLocalSimulation,
    scheduleDelayedLocal,
    scheduleDailyLocal,
    cancelScheduledById,
    cancelAllScheduled,
    refreshScheduledList,
    dismissBanner,
    clearHistory,
    applyPreset,
    saveCustomToken,
    reloadTokenFromDevice,
  } = useSendNotification();

  // `enableListeners: false` karena listener global sudah terpasang di `app/_layout.tsx`
  const {
    lastResolvedRoute,
    responseLogs,
    lastLifecycleSource,
    simulateTapOnNotification,
    resetLogs,
  } = useNotificationResponse({ enableListeners: false });

  const [activeTab, setActiveTab] = useState<HubTabKey>('local');
  const [selectedDelay, setSelectedDelay] = useState<number>(5);
  const [repeatsDelay, setRepeatsDelay] = useState<boolean>(false);
  const [dailyHour, setDailyHour] = useState<string>('08');
  const [dailyMinute, setDailyMinute] = useState<string>('00');
  const [tokenInputMode, setTokenInputMode] = useState<boolean>(false);
  const [tempToken, setTempToken] = useState<string>('');

  const handleSaveToken = async () => {
    if (tempToken.trim()) {
      await saveCustomToken(tempToken);
      setTokenInputMode(false);
    }
  };

  const handleScheduleDelay = async () => {
    const item = await scheduleDelayedLocal(selectedDelay, repeatsDelay);
    if (item) {
      Alert.alert(
        'Pengingat Dijadwalkan',
        `Notifikasi akan muncul dalam ${item.triggerSummary}.\n\nNotification ID:\n${item.id}\n\nAnda dapat membatalkannya kapan saja dari daftar jadwal aktif di bawah.`
      );
    }
  };

  const handleScheduleDaily = async () => {
    const parsedHour = Number.parseInt(dailyHour, 10);
    const parsedMinute = Number.parseInt(dailyMinute, 10);
    if (
      Number.isNaN(parsedHour) ||
      Number.isNaN(parsedMinute) ||
      parsedHour < 0 ||
      parsedHour > 23 ||
      parsedMinute < 0 ||
      parsedMinute > 59
    ) {
      Alert.alert('Waktu Tidak Valid', 'Masukkan jam (0-23) dan menit (0-59) yang benar.');
      return;
    }
    const item = await scheduleDailyLocal(parsedHour, parsedMinute);
    if (item) {
      Alert.alert(
        'Alarm Harian Aktif',
        `Pengingat harian dijadwalkan ${item.triggerSummary}.\n\nNotification ID:\n${item.id}`
      );
    }
  };

  const handleScheduleDeepLinkTest = async () => {
    const item = await scheduleDelayedLocal(5, false);
    if (item) {
      Alert.alert(
        'Uji Background / Cold-Start Siap',
        `Notifikasi dengan payload {"screen": "${targetScreen}"} akan masuk dalam 5 detik.\n\nMinimalkan atau tutup aplikasi sekarang, lalu ketuk banner notifikasi dari panel sistem untuk menguji perutean otomatis.`
      );
    }
  };

  const isStageActive = (stage: NotificationPipelineStage) => {
    const order: NotificationPipelineStage[] = [
      'idle',
      'server_dispatch',
      'provider_forwarding',
      'device_received',
      'message_displayed',
    ];
    const currentIndex = order.indexOf(pipelineStage);
    const stageIndex = order.indexOf(stage);
    return currentIndex >= stageIndex && stageIndex > 0;
  };

  const remotePayloadPreview = JSON.stringify(
    {
      to: pushToken || 'ExponentPushToken[...]',
      sound: 'default',
      title: title.trim() || 'Notifikasi LokalTrip',
      body: body.trim(),
      data: { screen: targetScreen.trim() || '/(tabs)' },
    },
    null,
    2
  );

  return (
    <View style={styles.wrapper}>
      {/* Banner Pratinjau Notifikasi Masuk (Foreground) */}
      {currentBannerNotification && (
        <TouchableOpacity
          style={[
            styles.incomingBanner,
            {
              backgroundColor: themeColors.surface,
              borderColor: themeColors.primary,
            },
          ]}
          activeOpacity={0.85}
          onPress={() =>
            void simulateTapOnNotification(
              currentBannerNotification.data || { screen: targetScreen },
              currentBannerNotification.title
            )
          }>
          <View style={[styles.bannerIcon, { backgroundColor: themeColors.primaryLight }]}>
            <Ionicons name="notifications" size={20} color={themeColors.primary} />
          </View>
          <View style={styles.bannerContent}>
            <View style={styles.bannerHeaderRow}>
              <Text style={[styles.bannerTitle, { color: themeColors.text }]} numberOfLines={1}>
                {currentBannerNotification.title}
              </Text>
              <TouchableOpacity onPress={dismissBanner} hitSlop={8}>
                <Feather name="x" size={16} color={themeColors.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.bannerBody, { color: themeColors.textSecondary }]} numberOfLines={2}>
              {currentBannerNotification.body}
            </Text>
            <Text style={[styles.bannerAction, { color: themeColors.primary }]}>
              Ketuk untuk buka: {currentBannerNotification.data?.screen || targetScreen}
            </Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Navigasi 4 Tab Kriteria Modul 6 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabRow}>
        {[
          { key: 'local' as const, label: 'Lokal & Jadwal', icon: 'alarm-outline' as const },
          { key: 'token' as const, label: 'Token Push', icon: 'key-outline' as const },
          { key: 'remote' as const, label: 'Push Remote', icon: 'paper-plane-outline' as const },
          {
            key: 'routing' as const,
            label: `Perutean (${responseLogs.length})`,
            icon: 'navigate-outline' as const,
          },
        ].map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tabPill,
                {
                  backgroundColor: active ? themeColors.primary : themeColors.surface,
                  borderColor: active ? themeColors.primary : themeColors.border,
                },
              ]}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.8}>
              <Ionicons
                name={tab.icon}
                size={15}
                color={active ? '#FFF' : themeColors.textSecondary}
              />
              <Text
                style={[
                  styles.tabPillText,
                  { color: active ? '#FFF' : themeColors.textSecondary },
                ]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* ================================================================= */}
      {/* TAB 1: PEMBERITAHUAN LOKAL & TERJADWAL                            */}
      {/* ================================================================= */}
      {activeTab === 'local' && (
        <View style={styles.sectionStack}>
          {/* Kartu Konten & Preset LokalTrip */}
          <View
            style={[
              styles.card,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
            ]}>
            <Text style={[styles.cardTitle, { color: themeColors.text }]}>
              Pemberitahuan Lokal & Pengingat Jadwal
            </Text>
            <Text style={[styles.cardSubtitle, { color: themeColors.textSecondary }]}>
              Uji notifikasi instan (foreground banner), timer tertunda, alarm harian, dan pembatalan berdasarkan Notification ID.
            </Text>

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>
              Template Skenario LokalTrip
            </Text>
            <View style={styles.pillWrap}>
              {[
                { key: 'lokaltrip_gem' as const, label: 'Hidden Gem' },
                { key: 'lokaltrip_experience' as const, label: 'Lokakarya Budaya' },
                { key: 'lokaltrip_product' as const, label: 'Kriya Lokal' },
                { key: 'lokaltrip_promo' as const, label: 'Promo Akhir Pekan' },
              ].map((preset) => (
                <TouchableOpacity
                  key={preset.key}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: themeColors.surfaceSubtle,
                      borderColor: themeColors.border,
                    },
                  ]}
                  onPress={() => applyPreset(preset.key)}>
                  <Text style={[styles.chipText, { color: themeColors.text }]}>
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Judul</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: themeColors.surfaceSubtle,
                  borderColor: themeColors.border,
                  color: themeColors.text,
                },
              ]}
              value={title}
              onChangeText={setTitle}
              placeholder="Judul notifikasi..."
              placeholderTextColor={themeColors.textMuted}
            />

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Isi Pesan</Text>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                {
                  backgroundColor: themeColors.surfaceSubtle,
                  borderColor: themeColors.border,
                  color: themeColors.text,
                },
              ]}
              value={body}
              onChangeText={setBody}
              placeholder="Isi pesan pengingat..."
              placeholderTextColor={themeColors.textMuted}
              multiline
            />

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>
              Rute Tujuan Saat Diketuk (Payload `screen`)
            </Text>
            <View style={styles.pillWrap}>
              {ROUTE_TARGETS.map((item) => {
                const selected = targetScreen === item.route;
                return (
                  <TouchableOpacity
                    key={item.route}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected
                          ? themeColors.primaryLight
                          : themeColors.surfaceSubtle,
                        borderColor: selected ? themeColors.primary : themeColors.border,
                      },
                    ]}
                    onPress={() => setTargetScreen(item.route)}>
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? themeColors.primary : themeColors.text },
                      ]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Aksi Instan */}
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: themeColors.primary }]}
              onPress={() => void sendLocalSimulation()}
              disabled={isSending}
              activeOpacity={0.85}>
              <Ionicons name="flash-outline" size={17} color="#FFF" />
              <Text style={styles.primaryBtnText}>
                Kirim Notifikasi Instan Sekarang (trigger: null)
              </Text>
            </TouchableOpacity>
          </View>

          {/* Kartu Pemicu Tertunda / Berulang (TIME_INTERVAL) */}
          <View
            style={[
              styles.card,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
            ]}>
            <View style={styles.cardHeaderRow}>
              <Ionicons name="timer-outline" size={18} color={themeColors.primary} />
              <Text style={[styles.cardTitleSmall, { color: themeColors.text }]}>
                Jadwalkan Pengingat Tertunda (TIME_INTERVAL)
              </Text>
            </View>

            <View style={styles.pillWrap}>
              {DELAY_OPTIONS.map((opt) => {
                const selected = selectedDelay === opt.seconds;
                return (
                  <TouchableOpacity
                    key={opt.seconds}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected
                          ? themeColors.primary
                          : themeColors.surfaceSubtle,
                        borderColor: selected ? themeColors.primary : themeColors.border,
                      },
                    ]}
                    onPress={() => setSelectedDelay(opt.seconds)}>
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? '#FFF' : themeColors.text },
                      ]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={[styles.switchRow, { borderTopColor: themeColors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchTitle, { color: themeColors.text }]}>
                  Ulangi Secara Berkala (repeats)
                </Text>
                <Text style={[styles.switchSub, { color: themeColors.textSecondary }]}>
                  iOS mewajibkan minimal 60 detik bila pengulangan aktif.
                </Text>
              </View>
              <Switch
                value={repeatsDelay}
                onValueChange={(val) => {
                  setRepeatsDelay(val);
                  if (val && Platform.OS === 'ios' && selectedDelay < 60) {
                    setSelectedDelay(60);
                  }
                }}
                trackColor={{ false: themeColors.border, true: themeColors.primaryLight }}
                thumbColor={repeatsDelay ? themeColors.primary : '#FFF'}
              />
            </View>

            <TouchableOpacity
              style={[
                styles.secondaryActionBtn,
                { borderColor: themeColors.primary, backgroundColor: themeColors.primaryLight },
              ]}
              onPress={handleScheduleDelay}
              disabled={isScheduling}
              activeOpacity={0.85}>
              {isScheduling ? (
                <ActivityIndicator size="small" color={themeColors.primary} />
              ) : (
                <>
                  <Ionicons name="time-outline" size={17} color={themeColors.primary} />
                  <Text style={[styles.secondaryActionBtnText, { color: themeColors.primary }]}>
                    Jadwalkan dalam {selectedDelay} Detik{repeatsDelay ? ' (Berulang)' : ''}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Kartu Alarm Harian (DAILY) */}
          <View
            style={[
              styles.card,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
            ]}>
            <View style={styles.cardHeaderRow}>
              <Ionicons name="calendar-outline" size={18} color={themeColors.secondary} />
              <Text style={[styles.cardTitleSmall, { color: themeColors.text }]}>
                Alarm Pengingat Harian (DAILY)
              </Text>
            </View>

            <View style={styles.pillWrap}>
              {DAILY_PRESETS.map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: themeColors.surfaceSubtle,
                      borderColor: themeColors.border,
                    },
                  ]}
                  onPress={() => {
                    setDailyHour(String(preset.hour).padStart(2, '0'));
                    setDailyMinute(String(preset.minute).padStart(2, '0'));
                  }}>
                  <Text style={[styles.chipText, { color: themeColors.text }]}>
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.timeInputRow}>
              <View style={styles.timeField}>
                <Text style={[styles.label, { color: themeColors.textSecondary }]}>Jam (00-23)</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: themeColors.surfaceSubtle,
                      borderColor: themeColors.border,
                      color: themeColors.text,
                      textAlign: 'center',
                    },
                  ]}
                  value={dailyHour}
                  onChangeText={setDailyHour}
                  keyboardType="number-pad"
                  maxLength={2}
                />
              </View>
              <Text style={[styles.timeColon, { color: themeColors.text }]}>:</Text>
              <View style={styles.timeField}>
                <Text style={[styles.label, { color: themeColors.textSecondary }]}>Menit (00-59)</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: themeColors.surfaceSubtle,
                      borderColor: themeColors.border,
                      color: themeColors.text,
                      textAlign: 'center',
                    },
                  ]}
                  value={dailyMinute}
                  onChangeText={setDailyMinute}
                  keyboardType="number-pad"
                  maxLength={2}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: themeColors.secondary }]}
              onPress={handleScheduleDaily}
              disabled={isScheduling}
              activeOpacity={0.85}>
              <Ionicons name="alarm-outline" size={17} color="#FFF" />
              <Text style={styles.primaryBtnText}>
                Aktifkan Pengingat Harian ({dailyHour.padStart(2, '0')}:{dailyMinute.padStart(2, '0')})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Kartu Daftar Notifikasi Terjadwal Aktif + Pembatalan Per ID */}
          <View
            style={[
              styles.card,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
            ]}>
            <View style={styles.listHeaderRow}>
              <View style={styles.cardHeaderRow}>
                <Ionicons name="list-outline" size={18} color={themeColors.primary} />
                <Text style={[styles.cardTitleSmall, { color: themeColors.text }]}>
                  Jadwal Aktif ({scheduledList.length})
                </Text>
              </View>
              <View style={styles.inlineActions}>
                <TouchableOpacity onPress={() => void refreshScheduledList()} hitSlop={6}>
                  <Feather name="refresh-cw" size={15} color={themeColors.textSecondary} />
                </TouchableOpacity>
                {scheduledList.length > 0 && (
                  <TouchableOpacity onPress={() => void cancelAllScheduled()} hitSlop={6}>
                    <Text style={[styles.dangerLink, { color: themeColors.danger }]}>
                      Batalkan Semua
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {lastScheduledId ? (
              <Text style={[styles.lastIdText, { color: themeColors.textSecondary }]}>
                Notification ID terakhir: {lastScheduledId}
              </Text>
            ) : null}

            {scheduledList.length === 0 ? (
              <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
                Belum ada notifikasi terjadwal yang sedang menunggu. Jadwalkan pengingat di atas untuk mencoba pembatalan per ID.
              </Text>
            ) : (
              scheduledList.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.scheduledCard,
                    {
                      backgroundColor: themeColors.surfaceSubtle,
                      borderColor: themeColors.border,
                    },
                  ]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.scheduledTitle, { color: themeColors.text }]}>
                      {item.title}
                    </Text>
                    <Text style={[styles.scheduledMeta, { color: themeColors.primary }]}>
                      {item.triggerSummary}
                    </Text>
                    <Text style={[styles.scheduledId, { color: themeColors.textMuted }]} numberOfLines={1}>
                      ID: {item.id}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.cancelOneBtn, { backgroundColor: themeColors.dangerLight }]}
                    onPress={() => void cancelScheduledById(item.id)}
                    activeOpacity={0.8}>
                    <Feather name="x-circle" size={14} color={themeColors.danger} />
                    <Text style={[styles.cancelOneBtnText, { color: themeColors.danger }]}>
                      Batalkan
                    </Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </View>
      )}

      {/* ================================================================= */}
      {/* TAB 2: PENDAFTARAN TOKEN PUSH                                     */}
      {/* ================================================================= */}
      {activeTab === 'token' && (
        <DeviceNotificationView
          hideHubShortcut={true}
          onTokenRegistered={(token) => {
            void saveCustomToken(token);
          }}
        />
      )}

      {/* ================================================================= */}
      {/* TAB 3: PENGUJIAN PUSH JARAK JAUH (EXPO PUSH API)                  */}
      {/* ================================================================= */}
      {activeTab === 'remote' && (
        <View style={styles.sectionStack}>
          <View
            style={[
              styles.card,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
            ]}>
            <Text style={[styles.cardTitle, { color: themeColors.text }]}>
              Uji Push Jarak Jauh (Expo Push API)
            </Text>
            <Text style={[styles.cardSubtitle, { color: themeColors.textSecondary }]}>
              Mengirim HTTP POST langsung ke https://exp.host/--/api/v2/push/send menggunakan ExponentPushToken perangkat fisik.
            </Text>

            {/* Pipeline Status */}
            <View style={[styles.pipelineRow, { backgroundColor: themeColors.surfaceSubtle }]}>
              {[
                { key: 'server_dispatch' as const, label: '1. Request' },
                { key: 'provider_forwarding' as const, label: '2. Expo API' },
                { key: 'device_received' as const, label: '3. Cloud OK' },
                { key: 'message_displayed' as const, label: '4. Diterima' },
              ].map((step, idx) => {
                const active = isStageActive(step.key);
                return (
                  <React.Fragment key={step.key}>
                    <View style={styles.pipelineStep}>
                      <View
                        style={[
                          styles.pipelineDot,
                          {
                            backgroundColor: active
                              ? themeColors.success
                              : themeColors.border,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.pipelineLabel,
                          { color: active ? themeColors.text : themeColors.textMuted },
                        ]}>
                        {step.label}
                      </Text>
                    </View>
                    {idx < 3 && (
                      <Ionicons name="arrow-forward" size={12} color={themeColors.textMuted} />
                    )}
                  </React.Fragment>
                );
              })}
            </View>

            {/* Target Token */}
            <View
              style={[
                styles.tokenPanel,
                {
                  backgroundColor: themeColors.surfaceSubtle,
                  borderColor: themeColors.border,
                },
              ]}>
              <View style={styles.listHeaderRow}>
                <Text style={[styles.label, { color: themeColors.text, marginBottom: 0 }]}>
                  Target ExponentPushToken
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setTempToken(pushToken);
                    setTokenInputMode(!tokenInputMode);
                  }}>
                  <Text style={[styles.linkInline, { color: themeColors.primary }]}>
                    {tokenInputMode ? 'Batal' : 'Edit Manual'}
                  </Text>
                </TouchableOpacity>
              </View>

              {tokenInputMode ? (
                <View style={styles.tokenEditRow}>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        flex: 1,
                        marginBottom: 0,
                        backgroundColor: themeColors.surface,
                        borderColor: themeColors.border,
                        color: themeColors.text,
                      },
                    ]}
                    value={tempToken}
                    onChangeText={setTempToken}
                    placeholder="ExponentPushToken[xxxxxxxx]"
                    placeholderTextColor={themeColors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    style={[styles.saveMiniBtn, { backgroundColor: themeColors.primary }]}
                    onPress={handleSaveToken}>
                    <Text style={styles.saveMiniBtnText}>Simpan</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <Text
                    style={[
                      styles.monoToken,
                      { color: pushToken ? themeColors.text : themeColors.textMuted },
                    ]}
                    numberOfLines={2}
                    selectable>
                    {pushToken || 'Belum ada token. Ambil di tab Token Push atau isi manual.'}
                  </Text>
                  <TouchableOpacity
                    style={styles.syncRowBtn}
                    onPress={() => void reloadTokenFromDevice()}>
                    <Ionicons name="sync-outline" size={14} color={themeColors.primary} />
                    <Text style={[styles.linkInline, { color: themeColors.primary }]}>
                      Sinkronkan Token dari Perangkat Ini
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            {/* Input Judul & Pesan */}
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Judul Push</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: themeColors.surfaceSubtle,
                  borderColor: themeColors.border,
                  color: themeColors.text,
                },
              ]}
              value={title}
              onChangeText={setTitle}
              placeholder="Judul notifikasi push..."
              placeholderTextColor={themeColors.textMuted}
            />

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Isi Pesan Push</Text>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                {
                  backgroundColor: themeColors.surfaceSubtle,
                  borderColor: themeColors.border,
                  color: themeColors.text,
                },
              ]}
              value={body}
              onChangeText={setBody}
              placeholder="Isi pesan push jarak jauh..."
              placeholderTextColor={themeColors.textMuted}
              multiline
            />

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>
              Target Deep Link (`data.screen`)
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: themeColors.surfaceSubtle,
                  borderColor: themeColors.border,
                  color: themeColors.text,
                  fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
                },
              ]}
              value={targetScreen}
              onChangeText={setTargetScreen}
              placeholder="/gem/gem-1"
              placeholderTextColor={themeColors.textMuted}
              autoCapitalize="none"
            />

            {/* Pratinjau Payload HTTP */}
            <Text style={[styles.label, { color: themeColors.textSecondary }]}>
              Pratinjau Muatan HTTP POST
            </Text>
            <View style={styles.codeBlock}>
              <Text style={styles.codeText}>{remotePayloadPreview}</Text>
            </View>

            {/* Hasil Tiket Terakhir dari Expo Push Server */}
            {lastTicket && (
              <View
                style={[
                  styles.ticketBox,
                  {
                    backgroundColor:
                      lastTicket.status === 'ok'
                        ? themeColors.successLight
                        : themeColors.dangerLight,
                  },
                ]}>
                <Ionicons
                  name={lastTicket.status === 'ok' ? 'checkmark-circle' : 'alert-circle'}
                  size={18}
                  color={lastTicket.status === 'ok' ? themeColors.success : themeColors.danger}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.ticketTitle,
                      {
                        color:
                          lastTicket.status === 'ok'
                            ? themeColors.success
                            : themeColors.danger,
                      },
                    ]}>
                    Respon Expo Push Server: {lastTicket.status.toUpperCase()}
                  </Text>
                  <Text
                    style={[
                      styles.ticketDetail,
                      {
                        color:
                          lastTicket.status === 'ok'
                            ? themeColors.success
                            : themeColors.danger,
                      },
                    ]}>
                    {lastTicket.id
                      ? `Ticket ID: ${lastTicket.id}`
                      : lastTicket.message || lastTicket.details?.error || 'Tidak ada detail.'}
                  </Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { backgroundColor: themeColors.primary },
                isSending && { opacity: 0.7 },
              ]}
              onPress={() => void sendViaServerApi()}
              disabled={isSending}
              activeOpacity={0.85}>
              {isSending ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Ionicons name="paper-plane" size={16} color="#FFF" />
                  <Text style={styles.primaryBtnText}>Kirim Push Jarak Jauh via Expo API</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.outlineBtn, { borderColor: themeColors.border }]}
              onPress={() => void Linking.openURL('https://expo.dev/notifications')}>
              <Feather name="external-link" size={14} color={themeColors.text} />
              <Text style={[styles.outlineBtnText, { color: themeColors.text }]}>
                Atau Uji dari Browser (expo.dev/notifications)
              </Text>
            </TouchableOpacity>
          </View>

          {/* Log Eksekusi */}
          <View
            style={[
              styles.card,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
            ]}>
            <Text style={[styles.cardTitleSmall, { color: themeColors.text, marginBottom: 8 }]}>
              Log Pengiriman & Penerimaan ({logs.length})
            </Text>
            {logs.length === 0 ? (
              <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
                Belum ada log aktivitas.
              </Text>
            ) : (
              logs.slice(0, 10).map((log) => (
                <View key={log.id} style={styles.logRow}>
                  <Text style={[styles.logTime, { color: themeColors.textMuted }]}>
                    [{log.timestamp}]
                  </Text>
                  <Text
                    style={[
                      styles.logMsg,
                      {
                        color:
                          log.type === 'success'
                            ? themeColors.success
                            : log.type === 'error'
                              ? themeColors.danger
                              : log.type === 'warning'
                                ? themeColors.warning
                                : themeColors.text,
                      },
                    ]}>
                    {log.message}
                  </Text>
                </View>
              ))
            )}
          </View>
        </View>
      )}

      {/* ================================================================= */}
      {/* TAB 4: PENERIMA PEMBERITAHUAN & PERUTEAN DALAM APLIKASI           */}
      {/* ================================================================= */}
      {activeTab === 'routing' && (
        <View style={styles.sectionStack}>
          {/* Status 3 Siklus Hidup */}
          <View
            style={[
              styles.card,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
            ]}>
            <Text style={[styles.cardTitle, { color: themeColors.text }]}>
              Siklus Hidup & Deep Linking LokalTrip
            </Text>
            <Text style={[styles.cardSubtitle, { color: themeColors.textSecondary }]}>
              Listener global aktif di root layout (`app/_layout.tsx`) dengan cleanup otomatis `.remove()`.
            </Text>

            {[
              {
                name: 'Foreground (Aplikasi Terbuka)',
                api: 'addNotificationReceivedListener + setNotificationHandler',
                active: lastLifecycleSource === 'foreground',
              },
              {
                name: 'Background (Aplikasi Diminimalkan)',
                api: 'addNotificationResponseReceivedListener',
                active: lastLifecycleSource === 'background',
              },
              {
                name: 'Cold-Start (Aplikasi Ditutup Total)',
                api: 'getLastNotificationResponse()',
                active: lastLifecycleSource === 'cold-start',
              },
            ].map((item) => (
              <View
                key={item.name}
                style={[
                  styles.lifecycleRow,
                  {
                    backgroundColor: themeColors.surfaceSubtle,
                    borderColor: item.active ? themeColors.success : themeColors.border,
                  },
                ]}>
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={item.active ? themeColors.success : themeColors.primary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.lifecycleTitle, { color: themeColors.text }]}>
                    {item.name}
                  </Text>
                  <Text style={[styles.lifecycleApi, { color: themeColors.textSecondary }]}>
                    {item.api}
                  </Text>
                </View>
              </View>
            ))}

            {/* Uji Pengalihan */}
            <Text style={[styles.label, { color: themeColors.textSecondary, marginTop: 6 }]}>
              Pilih Layar Tujuan Uji Deep Link
            </Text>
            <View style={styles.pillWrap}>
              {ROUTE_TARGETS.map((item) => {
                const selected = targetScreen === item.route;
                return (
                  <TouchableOpacity
                    key={item.route}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected
                          ? themeColors.primaryLight
                          : themeColors.surfaceSubtle,
                        borderColor: selected ? themeColors.primary : themeColors.border,
                      },
                    ]}
                    onPress={() => setTargetScreen(item.route)}>
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? themeColors.primary : themeColors.text },
                      ]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: themeColors.primary }]}
              onPress={handleScheduleDeepLinkTest}
              activeOpacity={0.85}>
              <Ionicons name="timer-outline" size={17} color="#FFF" />
              <Text style={styles.primaryBtnText}>
                Uji Tap Background / Cold-Start (5 Detik)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.secondaryActionBtn,
                { borderColor: themeColors.primary, backgroundColor: themeColors.primaryLight },
              ]}
              onPress={() =>
                void simulateTapOnNotification(
                  { screen: targetScreen, title, body },
                  title || 'Simulasi Ketuk Notifikasi'
                )
              }
              activeOpacity={0.85}>
              <MaterialCommunityIcons name="gesture-tap" size={17} color={themeColors.primary} />
              <Text style={[styles.secondaryActionBtnText, { color: themeColors.primary }]}>
                Simulasikan Ketuk Langsung ke {targetScreen}
              </Text>
            </TouchableOpacity>

            {lastResolvedRoute && (
              <View
                style={[
                  styles.resolvedBox,
                  {
                    backgroundColor: themeColors.surfaceSubtle,
                    borderColor: themeColors.border,
                  },
                ]}>
                <Text style={[styles.resolvedLabel, { color: themeColors.primary }]}>
                  Rute Terakhir: {lastResolvedRoute.route}
                </Text>
                <Text style={[styles.resolvedDesc, { color: themeColors.textSecondary }]}>
                  {lastResolvedRoute.label} — {lastResolvedRoute.description}
                </Text>
              </View>
            )}
          </View>

          {/* Riwayat Notifikasi Masuk */}
          <View
            style={[
              styles.card,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
            ]}>
            <View style={styles.listHeaderRow}>
              <Text style={[styles.cardTitleSmall, { color: themeColors.text }]}>
                Notifikasi Diterima ({history.length})
              </Text>
              {history.length > 0 && (
                <TouchableOpacity onPress={() => void clearHistory()}>
                  <Text style={[styles.dangerLink, { color: themeColors.danger }]}>Bersihkan</Text>
                </TouchableOpacity>
              )}
            </View>

            {history.length === 0 ? (
              <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
                Belum ada notifikasi yang diterima perangkat.
              </Text>
            ) : (
              history.slice(0, 8).map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.historyRow,
                    {
                      backgroundColor: themeColors.surfaceSubtle,
                      borderColor: themeColors.border,
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() =>
                    void simulateTapOnNotification(
                      item.data || { screen: '/(tabs)' },
                      item.title
                    )
                  }>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.scheduledTitle, { color: themeColors.text }]}>
                      {item.title}
                    </Text>
                    <Text
                      style={[styles.historyBody, { color: themeColors.textSecondary }]}
                      numberOfLines={2}>
                      {item.body}
                    </Text>
                    <Text style={[styles.scheduledId, { color: themeColors.textMuted }]}>
                      {new Date(item.timestamp).toLocaleTimeString('id-ID')} • {item.source}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={themeColors.primary} />
                </TouchableOpacity>
              ))
            )}
          </View>

          {/* Riwayat Navigasi Respon */}
          <View
            style={[
              styles.card,
              { backgroundColor: themeColors.surface, borderColor: themeColors.border },
            ]}>
            <View style={styles.listHeaderRow}>
              <Text style={[styles.cardTitleSmall, { color: themeColors.text }]}>
                Riwayat Perutean Ketukan ({responseLogs.length})
              </Text>
              {responseLogs.length > 0 && (
                <TouchableOpacity onPress={() => void resetLogs()}>
                  <Text style={[styles.dangerLink, { color: themeColors.danger }]}>Hapus</Text>
                </TouchableOpacity>
              )}
            </View>

            {responseLogs.length === 0 ? (
              <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
                Belum ada riwayat ketukan notifikasi.
              </Text>
            ) : (
              responseLogs.slice(0, 8).map((log) => (
                <View
                  key={log.id}
                  style={[
                    styles.historyRow,
                    {
                      backgroundColor: themeColors.surfaceSubtle,
                      borderColor: themeColors.border,
                    },
                  ]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.scheduledTitle, { color: themeColors.text }]}>
                      {log.title}
                    </Text>
                    <Text style={[styles.scheduledMeta, { color: themeColors.primary }]}>
                      Tujuan: {log.route}
                    </Text>
                    <Text style={[styles.scheduledId, { color: themeColors.textMuted }]}>
                      {log.timestamp}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 14,
  },
  incomingBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  bannerIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerContent: {
    flex: 1,
    gap: 3,
  },
  bannerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  bannerBody: {
    fontSize: 12,
    lineHeight: 17,
  },
  bannerAction: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  tabRow: {
    gap: 8,
    paddingVertical: 2,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionStack: {
    gap: 14,
  },
  card: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    gap: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  inlineActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  cardTitleSmall: {
    fontSize: 14,
    fontWeight: '800',
  },
  cardSubtitle: {
    fontSize: 12,
    lineHeight: 17,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: -4,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  textArea: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryActionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  outlineBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  switchSub: {
    fontSize: 11,
    marginTop: 2,
  },
  timeInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  timeField: {
    flex: 1,
    gap: 8,
  },
  timeColon: {
    fontSize: 20,
    fontWeight: '800',
    paddingBottom: 10,
  },
  lastIdText: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  emptyText: {
    fontSize: 12,
    lineHeight: 17,
  },
  scheduledCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  scheduledTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  scheduledMeta: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  scheduledId: {
    fontSize: 10,
    marginTop: 3,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  cancelOneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  cancelOneBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  dangerLink: {
    fontSize: 12,
    fontWeight: '700',
  },
  pipelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 12,
  },
  pipelineStep: {
    alignItems: 'center',
    gap: 4,
  },
  pipelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pipelineLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  tokenPanel: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  tokenEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  saveMiniBtn: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 10,
  },
  saveMiniBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  monoToken: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    lineHeight: 16,
  },
  syncRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  linkInline: {
    fontSize: 12,
    fontWeight: '700',
  },
  codeBlock: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 12,
  },
  codeText: {
    color: '#38BDF8',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    lineHeight: 16,
  },
  ticketBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 11,
    borderRadius: 12,
  },
  ticketTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  ticketDetail: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 16,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 4,
  },
  logTime: {
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  logMsg: {
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
  lifecycleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  lifecycleTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  lifecycleApi: {
    fontSize: 11,
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  resolvedBox: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  resolvedLabel: {
    fontSize: 12,
    fontWeight: '800',
  },
  resolvedDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  historyBody: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
});

export default PushNotificationTester;

import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Platform,
  Modal,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  BorderRadius,
  Spacing,
  TouchTarget,
} from '@/src/constants/Theme';
import { useAppTheme, ThemePalette } from '@/src/hooks/useAppTheme';
import { useApp } from '@/src/context/AppContext';
import { useAuth } from '@/src/context/AuthContext';
import { RatingStars } from '@/src/components/common/RatingStars';
import { DestinationWeatherCard } from '@/src/components/weather/DestinationWeatherCard';
import { openDirections, formatCoordinatesDMS } from '@/src/utils/mapUtils';
import { imagePickerService } from '@/src/services/imagePickerService';
import { hybridStorageService } from '@/src/services/hybridStorageService';
import { ImageSourcePickerModal } from '@/src/components/common/ImageSourcePickerModal';
import { getRemoteImageSource } from '@/src/utils/imageSource';
import { triggerHaptic } from '@/src/utils/haptics';

export default function GemDetailScreen() {
  const { colors: Colors, darkMode } = useAppTheme();
  const styles = useMemo(() => createStyles(Colors, darkMode), [Colors, darkMode]);
  const { id } = useLocalSearchParams();
  const { gems, savedGemIds, toggleBookmarkGem, addGemReview, deleteHiddenGem, isOnline } = useApp();
  const { user, can } = useAuth();
  const canModerateGem = can('moderate_hidden_gems');

  const gem = gems.find((g) => g.id === id) || gems[0];
  const isBookmarked = gem ? savedGemIds.includes(gem.id) : false;

  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [reviewPhoto, setReviewPhoto] = useState<{ uri: string; base64?: string } | null>(null);
  const [isPhotoPickerOpen, setIsPhotoPickerOpen] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  // Navigasi kembali dengan canGoBack
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/map');
    }
  };

  if (!gem) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFoundBox}>
          <Ionicons name="map-outline" size={44} color={Colors.textMuted} />
          <Text style={styles.notFoundTitle}>Destinasi Tidak Ditemukan</Text>
          <TouchableOpacity style={styles.notFoundBtn} onPress={handleBack} activeOpacity={0.8}>
            <Text style={styles.notFoundBtnText}>Kembali ke Peta</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleAdminDeleteGem = () => {
    if (!canModerateGem) return;
    Alert.alert(
      'Moderasi Admin — Hapus Spot?',
      `Hapus "${gem.name}" dari katalog & peta Hidden Gems?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            await deleteHiddenGem(gem.id);
            triggerHaptic('warning');
            handleBack();
          },
        },
      ]
    );
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'Mudah':
        return { bg: Colors.successLight, text: Colors.successText };
      case 'Sedang':
        return { bg: Colors.warningLight, text: Colors.warningText };
      case 'Menantang':
        return { bg: Colors.dangerLight, text: Colors.dangerText };
      default:
        return { bg: Colors.surfaceSubtle, text: Colors.text };
    }
  };

  const diffColor = getDifficultyColor(gem.difficulty);

  const handleOpenReviewModal = () => {
    if (user && !reviewerName) {
      setReviewerName(user.name);
    }
    setShowReviewModal(true);
  };

  const handlePickReviewPhotoCamera = async () => {
    const res = await imagePickerService.takePhotoFromCamera({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      includeBase64: true,
    });
    if (!res.canceled && res.uri) {
      setReviewPhoto({ uri: res.uri, base64: res.base64 });
    }
  };

  const handlePickReviewPhotoGallery = async () => {
    const res = await imagePickerService.pickImageFromGallery({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      includeBase64: true,
    });
    if (!res.canceled && res.uri) {
      setReviewPhoto({ uri: res.uri, base64: res.base64 });
    }
  };

  const handleSubmitReview = async () => {
    if (!isOnline) {
      Alert.alert(
        'Perangkat Offline',
        'Koneksi internet diperlukan untuk memproses pengiriman ulasan & foto. Silakan hubungkan kembali internet Anda.'
      );
      return;
    }

    if (!newComment.trim()) {
      Alert.alert('Peringatan', 'Komentar ulasan wajib diisi.');
      return;
    }

    setIsSubmittingReview(true);
    let uploadedPhotos: string[] = [];

    try {
      if (reviewPhoto) {
        const uploadRes = await hybridStorageService.uploadImage({
          uri: reviewPhoto.uri,
          base64: reviewPhoto.base64,
          folder: 'reviews',
          fileName: `visit_${gem.id}_${Date.now()}.jpg`,
        });
        if (uploadRes.success && uploadRes.url) {
          uploadedPhotos.push(uploadRes.url);
        }
      }

      addGemReview(gem.id, {
        user: reviewerName.trim() || user?.name || 'Penjelajah LokalTrip',
        avatar:
          user?.avatar ||
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80',
        rating: newRating,
        comment: newComment.trim(),
        photos: uploadedPhotos.length > 0 ? uploadedPhotos : undefined,
      });

      setNewComment('');
      setReviewPhoto(null);
      setShowReviewModal(false);

      if (uploadedPhotos.length > 0) {
        Alert.alert(
          'Ulasan & Foto Berhasil Dikirim',
          'Bukti kunjungan Anda berhasil diverifikasi dan tersimpan di penyimpanan!'
        );
      }
    } catch (err: any) {
      console.error('Error saat submit review:', err);
      Alert.alert('Gagal', 'Terjadi kesalahan saat memposting ulasan.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Main Photo */}
        <View style={styles.heroContainer}>
          <Image
            source={getRemoteImageSource(gem.gallery[selectedPhotoIdx] || gem.image)}
            style={styles.heroImage}
          />

          {/* Top Actions */}
          <View style={styles.topActionRow}>
            {/* Tombol kembali */}
            <Pressable
              onPress={handleBack}
              style={styles.iconCircle}
              hitSlop={8}>
              <Feather name="arrow-left" size={20} color={Colors.text} />
            </Pressable>

            <View style={styles.rightActions}>
              {canModerateGem && (
                <Pressable
                  onPress={handleAdminDeleteGem}
                  style={[styles.iconCircle, styles.adminDeleteCircle]}
                  hitSlop={8}
                  accessibilityLabel="Moderasi Admin: Hapus Destinasi">
                  <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                </Pressable>
              )}
              <Pressable style={styles.iconCircle} hitSlop={8}>
                <Feather name="share-2" size={18} color={Colors.text} />
              </Pressable>
              <Pressable
                onPress={() => {
                  triggerHaptic('selection');
                  toggleBookmarkGem(gem.id);
                }}
                style={styles.iconCircle}
                hitSlop={TouchTarget.hitSlopSmall}>
                <Ionicons
                  name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                  size={20}
                  color={isBookmarked ? Colors.primary : Colors.text}
                />
              </Pressable>
            </View>
          </View>

          {/* Badges */}
          <View style={styles.badgeRow}>
            <View style={styles.categoryChip}>
              <Text style={styles.categoryChipText}>{gem.category}</Text>
            </View>
            <View
              style={[
                styles.difficultyBadge,
                { backgroundColor: diffColor.bg },
              ]}>
              <Text style={[styles.difficultyText, { color: diffColor.text }]}>
                Akses: {gem.difficulty}
              </Text>
            </View>
          </View>
        </View>

        {/* Thumbnail Gallery Row */}
        {gem.gallery.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbList}>
            {gem.gallery.map((photo, idx) => (
              <Pressable
                key={idx}
                onPress={() => setSelectedPhotoIdx(idx)}
                style={[
                  styles.thumbWrapper,
                  selectedPhotoIdx === idx && styles.thumbSelected,
                ]}>
                <Image source={getRemoteImageSource(photo)} style={styles.thumbImage} />
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Body Content */}
        <View style={styles.contentBody}>
          <View style={styles.metaRow}>
            <View style={styles.locationPill}>
              <Ionicons name="location-sharp" size={14} color={Colors.primary} />
              <Text style={styles.locationText}>
                {gem.location}, {gem.province}
              </Text>
            </View>
            <RatingStars rating={gem.rating} count={gem.reviewsCount} />
          </View>

          <Text style={styles.title}>{gem.name}</Text>

          {/* Admin RBAC Moderation Banner */}
          {canModerateGem && (
            <View style={styles.adminModerationBar}>
              <View style={styles.adminModerationInfo}>
                <Ionicons name="shield-checkmark" size={16} color={Colors.primary} />
                <Text style={styles.adminModerationText}>
                  Mode Kurator Admin aktif — Anda memiliki hak moderasi destinasi ini.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.adminDeleteBtn}
                onPress={handleAdminDeleteGem}
                activeOpacity={0.8}>
                <Ionicons name="trash-outline" size={14} color={Colors.danger} />
                <Text style={styles.adminDeleteBtnText}>Hapus</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Contributor Card */}
          <View style={styles.contributorBox}>
            <Image source={{ uri: gem.contributor.avatar }} style={styles.contributorAvatar} />
            <View style={styles.contributorInfo}>
              <Text style={styles.contributorName}>
                Ditemukan oleh {gem.contributor.name}
              </Text>
              <Text style={styles.contributorBadge}>
                {gem.contributor.badge} • Diperbarui {gem.contributor.date}
              </Text>
            </View>
          </View>

          {/* Best Visiting Time Highlight */}
          <View style={styles.bestTimeCard}>
            <Feather name="sun" size={20} color={Colors.accent} />
            <View style={styles.bestTimeInfo}>
              <Text style={styles.bestTimeTitle}>Waktu Terbaik Berkunjung</Text>
              <Text style={styles.bestTimeDesc}>{gem.bestTime}</Text>
            </View>
          </View>

          {/* Official Entrance Ticket & How to Buy Card (from Supabase) */}
          {(gem.ticketPriceLabel ||
            gem.ticketPurchaseMethod ||
            (gem.ticketPurchaseSteps && gem.ticketPurchaseSteps.length > 0)) && (
            <View style={styles.ticketInfoCard}>
              <View style={styles.ticketHeaderRow}>
                <View style={styles.ticketIconCircle}>
                  <Ionicons name="ticket" size={18} color={Colors.primary} />
                </View>
                <View style={styles.ticketHeaderTextWrap}>
                  <Text style={styles.ticketCardTitle}>
                    Harga & Cara Beli Tiket Masuk
                  </Text>
                  <Text style={styles.ticketCardSubtitle}>
                    Informasi resmi tarif & prosedur masuk
                  </Text>
                </View>
              </View>

              {gem.ticketPriceLabel ? (
                <View style={styles.ticketPriceBanner}>
                  <Text style={styles.ticketPriceEyebrow}>HARGA TIKET MASUK</Text>
                  <Text style={styles.ticketPriceVal}>{gem.ticketPriceLabel}</Text>
                </View>
              ) : null}

              {(gem.ticketPurchaseMethod || gem.ticketOpenHours) ? (
                <View style={styles.ticketMetaBox}>
                  {gem.ticketPurchaseMethod ? (
                    <View style={styles.ticketMetaRow}>
                      <View style={[styles.ticketMetaIconBox, styles.ticketMetaIconOcean]}>
                        <Ionicons name="card-outline" size={14} color={Colors.ocean} />
                      </View>
                      <View style={styles.ticketMetaTextCol}>
                        <Text style={styles.ticketMetaLabel}>Metode Pembelian</Text>
                        <Text style={styles.ticketMetaValue}>
                          {gem.ticketPurchaseMethod}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {gem.ticketPurchaseMethod && gem.ticketOpenHours ? (
                    <View style={styles.ticketMetaDivider} />
                  ) : null}

                  {gem.ticketOpenHours ? (
                    <View style={styles.ticketMetaRow}>
                      <View style={[styles.ticketMetaIconBox, styles.ticketMetaIconAmber]}>
                        <Feather name="clock" size={13} color="#B45309" />
                      </View>
                      <View style={styles.ticketMetaTextCol}>
                        <Text style={styles.ticketMetaLabel}>Jam Operasional Loket</Text>
                        <Text style={styles.ticketMetaValue}>{gem.ticketOpenHours}</Text>
                      </View>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {gem.ticketPriceNote ? (
                <View style={styles.ticketNoteBox}>
                  <Feather
                    name="info"
                    size={14}
                    color={Colors.ocean}
                    style={styles.ticketNoteIcon}
                  />
                  <Text style={styles.ticketNoteText}>{gem.ticketPriceNote}</Text>
                </View>
              ) : null}

              {gem.ticketPurchaseSteps && gem.ticketPurchaseSteps.length > 0 && (
                <View style={styles.ticketStepsBox}>
                  <Text style={styles.ticketStepsTitle}>Cara Pembelian Tiket</Text>
                  {gem.ticketPurchaseSteps.map((step, idx) => (
                    <View key={idx} style={styles.ticketStepRow}>
                      <View style={styles.ticketStepBadge}>
                        <Text style={styles.ticketStepBadgeText}>{idx + 1}</Text>
                      </View>
                      <Text style={styles.ticketStepText}>{step}</Text>
                    </View>
                  ))}
                </View>
              )}

              {gem.ticketBookingUrl ? (
                <Pressable
                  onPress={async () => {
                    const url = gem.ticketBookingUrl?.trim();
                    if (!url) return;
                    try {
                      await Linking.openURL(url);
                    } catch {
                      Alert.alert(
                        'Gagal Membuka Portal',
                        `Tidak dapat membuka browser untuk tautan:\n${url}`
                      );
                    }
                  }}
                  style={({ pressed }) => [
                    styles.ticketPortalBtn,
                    pressed && { opacity: 0.88 },
                  ]}>
                  <Feather name="external-link" size={14} color="#FFF" />
                  <Text style={styles.ticketPortalBtnText}>
                    Buka Portal Booking Resmi
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )}

          {/* Live Weather from External API (Open-Meteo) */}
          <DestinationWeatherCard
            latitude={gem.mapCoords.lat}
            longitude={gem.mapCoords.lng}
            destinationName={gem.city || gem.name}
            compact={true}
          />

          {/* Location & GPS Navigation Card */}
          <View style={styles.locationMapCard}>
            <View style={styles.locationCardHeader}>
              <View style={styles.locationIconBox}>
                <Ionicons name="location-sharp" size={20} color={Colors.primary} />
              </View>
              <View style={styles.locationHeaderText}>
                <Text style={styles.locationCardTitle}>Titik Koordinat & Akses GPS</Text>
                <Text style={styles.locationCardCoords}>
                  🌐 {formatCoordinatesDMS(gem.mapCoords.lat, gem.mapCoords.lng)}
                </Text>
              </View>
            </View>

            <Text style={styles.locationCardAddress}>
              {gem.location}, {gem.city}, {gem.province}
            </Text>

            <View style={styles.locationBtnRow}>
              <Pressable
                onPress={() => openDirections(gem.mapCoords.lat, gem.mapCoords.lng, gem.name)}
                style={styles.openMapsBtn}>
                <Ionicons name="navigate" size={15} color="#FFF" />
                <Text style={styles.openMapsBtnText}>Buka Petunjuk Arah (Google Maps)</Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/(tabs)/map')}
                style={styles.openInAppMapBtn}>
                <Ionicons name="map-outline" size={15} color={Colors.secondary} />
                <Text style={styles.openInAppMapBtnText}>Buka di Hidden Gems Map</Text>
              </Pressable>
            </View>
          </View>

          {/* Description */}
          <Text style={styles.sectionHeader}>Cerita Destinasi</Text>
          <Text style={styles.descriptionText}>{gem.description}</Text>

          {/* Community Tips */}
          <Text style={styles.sectionHeader}>Tips Komunitas Penjelajah</Text>
          <View style={styles.tipsBox}>
            {gem.tips.map((tip, idx) => (
              <View key={idx} style={styles.tipItem}>
                <Ionicons name="bulb-outline" size={16} color={Colors.primary} />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>

          {/* Local Etiquette */}
          <Text style={styles.sectionHeader}>Etika & Norma Adat Setempat</Text>
          <View style={styles.etiquetteBox}>
            {gem.etiquette.map((et, idx) => (
              <View key={idx} style={styles.etiquetteItem}>
                <MaterialCommunityIcons name="shield-outline" size={16} color={Colors.secondary} />
                <Text style={styles.etiquetteText}>{et}</Text>
              </View>
            ))}
          </View>

          {/* Reviews Section */}
          <View style={styles.reviewsHeaderRow}>
            <Text style={styles.sectionHeader}>
              Ulasan Pengguna ({gem.reviews.length})
            </Text>
            <Pressable
              onPress={handleOpenReviewModal}
              style={styles.addReviewBtn}>
              <Feather name="edit-3" size={13} color={Colors.primary} />
              <Text style={styles.addReviewBtnText}>Tulis Ulasan</Text>
            </Pressable>
          </View>

          {gem.reviews.length > 0 ? (
            gem.reviews.map((rev) => (
              <View key={rev.id} style={styles.reviewCard}>
                <View style={styles.reviewUserRow}>
                  <Image source={{ uri: rev.avatar }} style={styles.reviewAvatar} />
                  <View style={styles.reviewUserInfo}>
                    <Text style={styles.reviewUserName}>{rev.user}</Text>
                    <Text style={styles.reviewDate}>{rev.date}</Text>
                  </View>
                  <RatingStars rating={rev.rating} size={11} showText={false} />
                </View>
                <Text style={styles.reviewComment}>{rev.comment}</Text>

                {/* Proof of Visit Photos */}
                {rev.photos && rev.photos.length > 0 && (
                  <View style={styles.reviewPhotosContainer}>
                    <View style={styles.verifiedProofBadge}>
                      <Ionicons name="camera-reverse" size={12} color="#059669" />
                      <Text style={styles.verifiedProofBadgeText}>Bukti Kunjungan Terverifikasi</Text>
                    </View>
                    <View style={styles.reviewPhotosRow}>
                      {rev.photos.map((photoUrl, photoIdx) => (
                        <TouchableOpacity
                          key={photoIdx}
                          onPress={() => setPreviewPhotoUrl(photoUrl)}
                          activeOpacity={0.8}
                          style={styles.reviewPhotoThumbWrapper}>
                          <Image source={{ uri: photoUrl }} style={styles.reviewPhotoThumb} />
                          <View style={styles.zoomIconBadge}>
                            <Ionicons name="scan-outline" size={11} color="#FFF" />
                          </View>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            ))
          ) : (
            <View style={styles.emptyReviewBox}>
              <Text style={styles.emptyReviewText}>
                Belum ada ulasan untuk destinasi ini. Jadilah yang pertama memberikan ulasan!
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Write Review Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showReviewModal}
        onRequestClose={() => setShowReviewModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Tulis Ulasan</Text>
              <Pressable onPress={() => setShowReviewModal(false)} hitSlop={8}>
                <Feather name="x" size={20} color={Colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.starPickerRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  onPress={() => setNewRating(star)}
                  style={{ padding: 4 }}>
                  <Ionicons
                    name={star <= newRating ? 'star' : 'star-outline'}
                    size={32}
                    color={Colors.accent}
                  />
                </Pressable>
              ))}
            </View>

            <Text style={styles.inputLabel}>Nama Anda</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Nama penjelajah..."
              value={reviewerName}
              onChangeText={setReviewerName}
            />

            <Text style={styles.inputLabel}>Komentar & Pengalaman</Text>
            <TextInput
              style={[styles.modalInput, styles.modalArea]}
              placeholder="Ceritakan kondisi jalan, keindahan spot, keramahan warga..."
              multiline
              numberOfLines={4}
              value={newComment}
              onChangeText={setNewComment}
            />

            {/* Proof of Visit Attachment */}
            <Text style={styles.inputLabel}>Bukti Kunjungan / Foto Spot (Opsional)</Text>
            {reviewPhoto ? (
              <View style={styles.photoPreviewCard}>
                <Image source={{ uri: reviewPhoto.uri }} style={styles.photoPreviewImage} />
                <View style={styles.photoPreviewMeta}>
                  <View style={styles.photoReadyBadge}>
                    <Ionicons name="checkmark-circle" size={14} color="#059669" />
                    <Text style={styles.photoReadyText}>Foto Kunjungan Terlampir</Text>
                  </View>
                  <Text style={styles.photoNoticeText}>
                    Foto akan disertakan saat ulasan dikirim.
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.removePhotoBtn}
                  onPress={() => setReviewPhoto(null)}
                  disabled={isSubmittingReview}
                  hitSlop={8}>
                  <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.addPhotoCardBtn}
                onPress={() => setIsPhotoPickerOpen(true)}
                disabled={isSubmittingReview}
                activeOpacity={0.75}>
                <View style={styles.addPhotoIconCircle}>
                  <Ionicons name="camera-outline" size={20} color={Colors.primary} />
                </View>
                <View style={styles.addPhotoTextCol}>
                  <Text style={styles.addPhotoBtnTitle}>Ambil / Unggah Foto Kunjungan</Text>
                  <Text style={styles.addPhotoBtnSub}>Jepret langsung via kamera atau ambil dari galeri</Text>
                </View>
                <Feather name="plus" size={18} color={Colors.primary} />
              </TouchableOpacity>
            )}

            <Pressable
              onPress={handleSubmitReview}
              style={[
                styles.submitReviewBtn,
                !isOnline && styles.submitReviewBtnDisabled,
                isSubmittingReview && { opacity: 0.7 },
              ]}
              disabled={isSubmittingReview}>
              {isSubmittingReview ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons
                    name={isOnline ? 'send-outline' : 'cloud-offline-outline'}
                    size={16}
                    color="#FFF"
                  />
                  <Text style={styles.submitReviewText}>
                    {isOnline ? 'Kirim Ulasan' : 'Offline - Butuh Koneksi Internet'}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Review Image Source Picker Modal */}
      <ImageSourcePickerModal
        visible={isPhotoPickerOpen}
        onClose={() => setIsPhotoPickerOpen(false)}
        onSelectCamera={handlePickReviewPhotoCamera}
        onSelectGallery={handlePickReviewPhotoGallery}
        title="Unggah Bukti Kunjungan"
        subtitle="Ambil foto pemandangan di lokasi via kamera atau pilih foto dari galeri"
      />

      {/* Fullscreen Photo Zoom Modal */}
      <Modal
        visible={!!previewPhotoUrl}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPreviewPhotoUrl(null)}>
        <View style={styles.fullscreenBackdrop}>
          <TouchableOpacity
            style={styles.closeFullscreenBtn}
            onPress={() => setPreviewPhotoUrl(null)}
            hitSlop={10}>
            <Feather name="x" size={24} color="#FFF" />
          </TouchableOpacity>
          {previewPhotoUrl && (
            <Image
              source={{ uri: previewPhotoUrl }}
              style={styles.fullscreenImage}
              resizeMode="contain"
            />
          )}
          <View style={styles.fullscreenBottomBar}>
            <Ionicons name="shield-checkmark" size={16} color="#34D399" />
            <Text style={styles.fullscreenBottomText}>Bukti Kunjungan Terverifikasi Komunitas</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (Colors: ThemePalette, darkMode: boolean) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  heroContainer: {
    width: '100%',
    height: 280,
    position: 'relative',
    backgroundColor: Colors.surfaceSubtle,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  topActionRow: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 12 : 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconCircle: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    borderRadius: BorderRadius.full,
    backgroundColor: darkMode ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  rightActions: {
    flexDirection: 'row',
    gap: Spacing.ms,
  },
  badgeRow: {
    position: 'absolute',
    bottom: Spacing.md,
    left: Spacing.screenGutter,
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  categoryChip: {
    backgroundColor: Colors.overlayDark,
    paddingHorizontal: Spacing.ms,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  categoryChipText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  difficultyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  difficultyText: {
    fontSize: 12,
    fontWeight: '700',
  },
  thumbList: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 10,
  },
  thumbWrapper: {
    width: 60,
    height: 50,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbSelected: {
    borderColor: Colors.primary,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  contentBody: {
    padding: 20,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
    paddingRight: 8,
    minWidth: 0,
  },
  locationText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 28,
    marginBottom: 14,
  },
  contributorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    padding: 12,
    borderRadius: 12,
    gap: 10,
    marginBottom: 16,
  },
  contributorAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  contributorInfo: {
    flex: 1,
  },
  contributorName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  contributorBadge: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  bestTimeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.accentLight,
    padding: 14,
    borderRadius: 14,
    marginBottom: 20,
  },
  bestTimeInfo: {
    flex: 1,
  },
  bestTimeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: darkMode ? Colors.accent : '#92400E',
  },
  bestTimeDesc: {
    fontSize: 13,
    color: darkMode ? Colors.text : '#78350F',
    marginTop: 2,
  },
  locationMapCard: {
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
    elevation: 2,
  },
  locationCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  locationIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationHeaderText: {
    flex: 1,
  },
  locationCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  locationCardCoords: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginTop: 2,
  },
  locationCardAddress: {
    fontSize: 12,
    color: Colors.text,
    marginBottom: 12,
    lineHeight: 18,
  },
  locationBtnRow: {
    flexDirection: 'column',
    gap: 8,
  },
  openMapsBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  openMapsBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  openInAppMapBtn: {
    backgroundColor: Colors.secondaryLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(27, 73, 49, 0.2)',
  },
  openInAppMapBtnText: {
    color: Colors.secondary,
    fontSize: 12,
    fontWeight: '700',
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 8,
    marginBottom: 10,
  },
  descriptionText: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: 20,
  },
  tipsBox: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
    gap: 10,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  tipText: {
    fontSize: 13,
    color: Colors.text,
    flex: 1,
    lineHeight: 18,
  },
  etiquetteBox: {
    backgroundColor: Colors.secondaryLight,
    borderRadius: 16,
    padding: 14,
    marginBottom: 24,
    gap: 10,
  },
  etiquetteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  etiquetteText: {
    fontSize: 13,
    color: Colors.secondary,
    flex: 1,
    lineHeight: 18,
  },
  reviewsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  addReviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addReviewBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  reviewCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reviewUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  reviewAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  reviewUserInfo: {
    flex: 1,
  },
  reviewUserName: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  reviewDate: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  reviewComment: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  emptyReviewBox: {
    padding: 20,
    alignItems: 'center',
  },
  emptyReviewText: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  notFoundBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  notFoundTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  notFoundBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  notFoundBtnText: {
    color: Colors.onPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  adminDeleteCircle: {
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  adminModerationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  adminModerationInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  adminModerationText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
    lineHeight: 16,
  },
  adminDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  adminDeleteBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.danger,
  },

  // Review Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  starPickerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: Colors.text,
    backgroundColor: Colors.surfaceSubtle,
    marginBottom: 14,
  },
  modalArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  submitReviewBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitReviewBtnDisabled: {
    backgroundColor: '#9CA3AF',
  },
  submitReviewText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },

  // Proof of Visit styles
  reviewPhotosContainer: {
    marginTop: 10,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  verifiedProofBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  verifiedProofBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
  },
  reviewPhotosRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  reviewPhotoThumbWrapper: {
    width: 72,
    height: 72,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  reviewPhotoThumb: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  zoomIconBadge: {
    position: 'absolute',
    bottom: 3,
    right: 3,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 4,
    padding: 2,
  },

  // Modal Attachment styles
  photoPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
    gap: 12,
  },
  photoPreviewImage: {
    width: 54,
    height: 54,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  photoPreviewMeta: {
    flex: 1,
  },
  photoReadyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  photoReadyText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  photoNoticeText: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  removePhotoBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: Colors.primaryLight,
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
    gap: 10,
  },
  addPhotoIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoTextCol: {
    flex: 1,
  },
  addPhotoBtnTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  addPhotoBtnSub: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 1,
  },

  // Fullscreen Preview styles
  fullscreenBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeFullscreenBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 25,
    right: 20,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenImage: {
    width: '90%',
    height: '70%',
  },
  fullscreenBottomBar: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 25,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  fullscreenBottomText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  // Official Ticket Info Card
  ticketInfoCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
    gap: 12,
    elevation: 2,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  ticketHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ticketIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  ticketHeaderTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  ticketCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 20,
  },
  ticketCardSubtitle: {
    fontSize: 11.5,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  ticketPriceBanner: {
    backgroundColor: darkMode ? Colors.primaryLight : '#FFF7F5',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: darkMode ? Colors.border : '#FADCD4',
  },
  ticketPriceEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: darkMode ? Colors.textSecondary : Colors.primaryDark,
    letterSpacing: 0.6,
  },
  ticketPriceVal: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
    marginTop: 4,
    lineHeight: 22,
  },
  ticketMetaBox: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: 10,
  },
  ticketMetaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  ticketMetaIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  ticketMetaIconOcean: {
    backgroundColor: Colors.oceanLight,
  },
  ticketMetaIconAmber: {
    backgroundColor: Colors.accentLight,
  },
  ticketMetaTextCol: {
    flex: 1,
    minWidth: 0,
  },
  ticketMetaLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  ticketMetaValue: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.text,
    lineHeight: 18,
    marginTop: 2,
  },
  ticketMetaDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
  },
  ticketNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderLeftWidth: 3,
    borderLeftColor: Colors.ocean,
  },
  ticketNoteIcon: {
    marginTop: 2,
    flexShrink: 0,
  },
  ticketNoteText: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  ticketStepsBox: {
    gap: 10,
    paddingTop: 14,
    marginTop: 2,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  ticketStepsTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  ticketStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  ticketStepBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  ticketStepBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
  },
  ticketStepText: {
    flex: 1,
    minWidth: 0,
    fontSize: 12.5,
    color: Colors.text,
    lineHeight: 19,
  },
  ticketPortalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 4,
  },
  ticketPortalBtnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

const COLORS = {
  primary: '#087567',
  primaryLight: '#DDF4E9',
  error: '#ef4444',
};

export default function ProfileSetupModal({
  visible,
  initialCampus, initialGender, verified, onCancel, onSubmit
}: {
  initialCampus?: string;
  initialGender?: string;
  verified?: boolean;
  onCancel?: () => void;
  visible: boolean;
  onSubmit: (gender: string, campus: string) => Promise<void>
}) {
  const [selectedGender, setSelectedGender] = useState(initialGender ?? "");
  const [inputCampus, setInputCampus] = useState(initialCampus ?? "");

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const handlePressSubmit = async () => {
    if (busy) return
    if (!inputCampus.trim()) {
      setError("학교명을 입력해주세요.");
      return;
    }
    if (!selectedGender) {
      setError("성별을 선택해주세요.");
      return;
    }
    setBusy(true)
    setError("")
    try {
      await onSubmit(selectedGender, inputCampus.trim())
    } catch {
      setError("저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요.")
    } finally {
      setBusy(false)
    }
  };

  return (
    <Modal onRequestClose={onCancel ?? (() => {})} visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <Text style={styles.modalTitle}>{onCancel ? '프로필 수정' : '학교와 성별을 알려주세요'}</Text>
          <Text style={styles.modalSubtitle}>룸메이트 매칭을 위해 꼭 필요합니다.</Text>

          {/* 1. 학교 입력란 */}
          <View style={{ width: "100%", marginBottom: 20 }}>
            <Text style={{ marginBottom: 8, fontWeight: "600", color: "#374151" }}>학교명</Text>
            <TextInput
              style={styles.searchInput}
              maxLength={100}
              accessibilityLabel="학교명"
              placeholder="예) OO대학교"
              value={inputCampus}
              editable={false}
            />
          </View>

          {verified && inputCampus.trim() !== initialCampus && <Text accessibilityRole="alert"
            style={{color:'#9F2836',marginBottom:12}}>학교를 바꾸면 기존 학교 이메일 인증이 해제돼요.</Text>}
          {/* 2. 성별 선택 버튼 */}
          <View style={{ width: "100%", marginBottom: 8 }}>
            <Text style={{ fontWeight: "600", color: "#374151" }}>성별</Text>
          </View>
          <View style={styles.modalBtnRow}>
            <TouchableOpacity
              style={[
                styles.genderBtn,
                selectedGender === "MALE" && { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight }
              ]}
              onPress={() => setSelectedGender("MALE")}
            >
              <Ionicons name="male" size={40} color={selectedGender === "MALE" ? COLORS.primary : "#9CA3AF"} />
              <Text style={[styles.genderBtnText, selectedGender === "MALE" && { color: COLORS.primary }]}>남성</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.genderBtn,
                selectedGender === "FEMALE" && { borderColor: COLORS.error, backgroundColor: "#FEE2E2" }
              ]}
              onPress={() => setSelectedGender("FEMALE")}
            >
              <Ionicons name="female" size={40} color={selectedGender === "FEMALE" ? COLORS.error : "#9CA3AF"} />
              <Text style={[styles.genderBtnText, selectedGender === "FEMALE" && { color: COLORS.error }]}>여성</Text>
            </TouchableOpacity>
          </View>

          {!!error && <Text accessibilityRole="alert" style={{color:'#a32020'}}>{error}</Text>}
          <TouchableOpacity
            style={styles.ctaPrimary}
            disabled={busy}
            onPress={handlePressSubmit}
          >
            <Text style={styles.ctaPrimaryText}>{busy ? '저장 중…' : '저장'}</Text>
          </TouchableOpacity>
          {onCancel && <TouchableOpacity disabled={busy} onPress={onCancel} style={{padding: 12}}>
            <Text>취소</Text>
          </TouchableOpacity>}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" },
  modalContainer: { width: 320, backgroundColor: "#fff", borderRadius: 16, padding: 24, alignItems: "center" },
  modalTitle: { fontSize: 20, fontWeight: "700", color: "#111827", marginBottom: 8 },
  modalSubtitle: { fontSize: 14, color: "#6B7280", marginBottom: 24 },
  searchInput: { width: "100%", borderWidth: 1, borderColor: "#D1D5DB", borderRadius: 8, padding: 12, fontSize: 16 },
  modalBtnRow: { flexDirection: "row", justifyContent: "space-between", width: "100%" },
  genderBtn: { flex: 1, borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 8, padding: 16, alignItems: "center", marginHorizontal: 4 },
  genderBtnText: { marginTop: 8, fontSize: 16, fontWeight: "600", color: "#4B5563" },
  ctaPrimary: { width: "100%", marginTop: 24, height: 48, backgroundColor: COLORS.primary, borderRadius: 8, justifyContent: "center", alignItems: "center" },
  ctaPrimaryText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
// ─────────────────────────────────────────────
//  src/components/Select.tsx
//  Select estilizado (RN no tiene <select> nativo).
//  Toca la caja -> se abre un modal con la lista de opciones.
// ─────────────────────────────────────────────

import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export interface SelectOption {
  label: string;
  value: string;
}

interface SelectFieldProps {
  label: string;
  placeholder?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  loading?: boolean;
  disabled?: boolean;
}

export default function SelectField({
  label,
  placeholder = "-- SELECCIONE --",
  value,
  options,
  onChange,
  loading,
  disabled,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View style={styles.campo}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        collapsable={false}
        style={[styles.selectBox, disabled && styles.selectBoxDisabled]}
        onPress={() => !disabled && setOpen(true)}
      >
        <Text
          style={[styles.selectText, !selected && styles.placeholderText]}
          numberOfLines={1}
        >
          {loading ? "cargando..." : selected ? selected.label : placeholder}
        </Text>
        {!disabled && (
          <Ionicons name="chevron-down" size={18} color="#38BDF8" />
        )}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              style={{ maxHeight: 320 }}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.option}
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      item.value === value && styles.optionTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>Sin opciones disponibles</Text>
              }
            />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  campo: { marginBottom: 18, width: "100%" },
  label: {
    fontFamily: "VT323",
    color: "#38BDF8",
    fontSize: 17,
    letterSpacing: 1,
    marginBottom: 6,
  },
  selectBox: {
    borderWidth: 2,
    borderColor: "#38BDF8",
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%", // forzara que el select ocupe todo el ancho disponible
  },
  selectBoxDisabled: {
    borderColor: "#475569",
    opacity: 0.6,
  },
  selectText: {
    fontFamily: "VT323",
    color: "#F8FAFC",
    fontSize: 16,
    flex: 1,
    marginRight: 8,
    flexShrink: 1, // para que el texto se reduzca si es demasiado largo
    minWidth: 0, // para que el texto pueda reducirse más allá de su tamaño mínimo
  },
  placeholderText: {
    color: "#64748B",
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.85)",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: "#1E293B",
    borderWidth: 2,
    borderColor: "#38BDF8",
    padding: 16,
    maxHeight: "70%",
  },
  modalTitle: {
    fontFamily: "VT323",
    color: "#F43F5E",
    fontSize: 20,
    letterSpacing: 2,
    marginBottom: 10,
    textAlign: "center",
  },
  option: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(56,189,248,0.15)",
  },
  optionText: {
    fontFamily: "VT323",
    color: "#F8FAFC",
    fontSize: 16,
  },
  optionTextActive: {
    color: "#38BDF8",
  },
  emptyText: {
    fontFamily: "VT323",
    color: "#64748B",
    textAlign: "center",
    paddingVertical: 16,
  },
});

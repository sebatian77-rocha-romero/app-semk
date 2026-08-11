// ─────────────────────────────────────────────
//  es la lógica de stroop.js calcada 1:1 para React Native.
//  24 ítems (mitad congruentes/incongruentes), shuffle único,
//  cuenta regresiva 3-2-1-¡YA!, timer de 150s, feedback de 800ms,
//  cálculo de RT congruente/incongruente y efecto Stroop.
// ─────────────────────────────────────────────

import { useSession } from "@/context/session";
import { registrarPantallaActiva } from "@/services/comportamiento";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface StroopItem {
  word: string;
  ink: string;
  answer: string;
  congruente: boolean;
}

// Calcado 1:1 de STROOP_ITEMS en stroop.js
const STROOP_ITEMS: StroopItem[] = [
  { word: "ROJO", ink: "#ff4444", answer: "rojo", congruente: true },
  { word: "VERDE", ink: "#00e676", answer: "verde", congruente: true },
  { word: "AZUL", ink: "#378add", answer: "azul", congruente: true },
  { word: "AMARILLO", ink: "#e3ff2f", answer: "amarillo", congruente: true },
  { word: "ROJO", ink: "#00e676", answer: "verde", congruente: false },
  { word: "VERDE", ink: "#ff4444", answer: "rojo", congruente: false },
  { word: "AZUL", ink: "#e3ff2f", answer: "amarillo", congruente: false },
  { word: "AMARILLO", ink: "#378add", answer: "azul", congruente: false },
  { word: "ROJO", ink: "#378add", answer: "azul", congruente: false },
  { word: "VERDE", ink: "#e3ff2f", answer: "amarillo", congruente: false },
  { word: "AZUL", ink: "#ff4444", answer: "rojo", congruente: false },
  { word: "AMARILLO", ink: "#00e676", answer: "verde", congruente: false },
  { word: "ROJO", ink: "#e3ff2f", answer: "amarillo", congruente: false },
  { word: "VERDE", ink: "#378add", answer: "azul", congruente: false },
  { word: "AZUL", ink: "#00e676", answer: "verde", congruente: false },
  { word: "AMARILLO", ink: "#ff4444", answer: "rojo", congruente: false },
  { word: "ROJO", ink: "#ff4444", answer: "rojo", congruente: true },
  { word: "VERDE", ink: "#00e676", answer: "verde", congruente: true },
  { word: "AZUL", ink: "#378add", answer: "azul", congruente: true },
  { word: "AMARILLO", ink: "#e3ff2f", answer: "amarillo", congruente: true },
  { word: "ROJO", ink: "#00e676", answer: "verde", congruente: false },
  { word: "VERDE", ink: "#ff4444", answer: "rojo", congruente: false },
  { word: "AZUL", ink: "#e3ff2f", answer: "amarillo", congruente: false },
  { word: "AMARILLO", ink: "#378add", answer: "azul", congruente: false },
];

const COLOR_BUTTONS = [
  { label: "ROJO", value: "rojo" },
  { label: "VERDE", value: "verde" },
  { label: "AZUL", value: "azul" },
  { label: "AMARILLO", value: "amarillo" },
];

const STROOP_DURATION = 150; // segundos
const FEEDBACK_MS = 800;

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

type Fase = "intro" | "countdown" | "running" | "finished";
type FeedbackEstado = "correcto" | "incorrecto" | null;

export default function TestStroop() {
  const { setStroop } = useSession();

  const [fase, setFase] = useState<Fase>("intro");
  const [countdownTxt, setCountdownTxt] = useState("3");
  const [secsLeft, setSecsLeft] = useState(STROOP_DURATION);
  const [idx, setIdx] = useState(0);
  const [aciertos, setAciertos] = useState(0);
  const [errores, setErrores] = useState(0);
  const [avgRt, setAvgRt] = useState(0);
  const [feedback, setFeedback] = useState<Record<string, FeedbackEstado>>({});
  const [mensajeFinal, setMensajeFinal] = useState("");

  // Marca este test como la pantalla activa para el tracking de
  // comportamiento (equivalente a data-test="stroop" en la web)
  useEffect(() => {
    registrarPantallaActiva("stroop");
    return () => registrarPantallaActiva(null);
  }, []);

  // Datos mutables que no necesitan re-render directo
  const seqRef = useRef<StroopItem[]>(shuffle(STROOP_ITEMS));
  const rtStartRef = useRef(0);
  const answeredRef = useRef(false);
  const lockedRef = useRef(false);
  const rtsRef = useRef<number[]>([]);
  const rtsCongRef = useRef<number[]>([]);
  const rtsIncongRef = useRef<number[]>([]);
  const detalleRef = useRef<any[]>([]);
  const acCongRef = useRef(0);
  const acIncongRef = useRef(0);
  const errCongRef = useRef(0);
  const errIncongRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Refs "espejo" para leer el valor más reciente dentro de callbacks/closures
  const aciertosFinalRef = useRef(0);
  const erroresFinalRef = useRef(0);
  const idxFinalRef = useRef(0);
  const secsLeftFinalRef = useRef(STROOP_DURATION);

  const item = seqRef.current[idx];
  const progresoPct = Math.round((idx / STROOP_ITEMS.length) * 100);

  const cargarItem = useCallback(() => {
    answeredRef.current = false;
    lockedRef.current = true; // bloqueado hasta que rtStartRef quede fijo
    setFeedback({});
    // lockedRef se libera DESPUÉS del repintado, junto con rtStartRef —
    // si se liberara antes, una respuesta ultrarrápida podría calcularse
    // contra un rtStartRef todavía en 0 (o del ítem anterior),
    // produciendo un RT gigante que rompe el guardado en BD.
    requestAnimationFrame(() => {
      rtStartRef.current = Date.now();
      lockedRef.current = false;
    });
  }, []);

  const terminarTest = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    lockedRef.current = true;
    setFase("finished");

    const total = aciertosFinalRef.current + erroresFinalRef.current;
    const avgCong = rtsCongRef.current.length
      ? Math.round(
          rtsCongRef.current.reduce((a, b) => a + b, 0) /
            rtsCongRef.current.length,
        )
      : 0;
    const avgIncong = rtsIncongRef.current.length
      ? Math.round(
          rtsIncongRef.current.reduce((a, b) => a + b, 0) /
            rtsIncongRef.current.length,
        )
      : 0;
    const efectoStroop = avgIncong - avgCong;
    const tasaError = total
      ? parseFloat(((erroresFinalRef.current / total) * 100).toFixed(1))
      : 0;

    const resultado = {
      rt_congruente_ms: avgCong,
      rt_incongruente_ms: avgIncong,
      efecto_stroop_ms: efectoStroop,
      aciertos_congruente: acCongRef.current,
      aciertos_incongruente: acIncongRef.current,
      errores_congruente: errCongRef.current,
      errores_incongruente: errIncongRef.current,
      total_items: Math.min(idxFinalRef.current, STROOP_ITEMS.length),
      tasa_error_pct: tasaError,
      duracion_total_ms: (STROOP_DURATION - secsLeftFinalRef.current) * 1000,
      detalle: detalleRef.current,
    };

    setStroop(resultado);
    setMensajeFinal(
      `✓ TEST COMPLETADO — ${aciertosFinalRef.current}/${STROOP_ITEMS.length} aciertos`,
    );

    setTimeout(() => {
      router.push("./sart");
    }, 1500);
  }, [setStroop]);

  useEffect(() => {
    aciertosFinalRef.current = aciertos;
  }, [aciertos]);
  useEffect(() => {
    erroresFinalRef.current = errores;
  }, [errores]);
  useEffect(() => {
    idxFinalRef.current = idx;
  }, [idx]);
  useEffect(() => {
    secsLeftFinalRef.current = secsLeft;
  }, [secsLeft]);

  useEffect(() => {
    if (fase !== "running") return;
    if (idx >= STROOP_ITEMS.length) {
      terminarTest();
      return;
    }
    cargarItem();
  }, [idx, fase]);

  useEffect(() => {
    if (fase !== "running") return;
    timerRef.current = setInterval(() => {
      setSecsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fase]);

  // terminarTest() actualiza el estado del contexto (setStroop) — no puede
  // llamarse desde dentro del updater de setSecsLeft de arriba (React no
  // permite actualizar otro componente mientras procesa ese estado). Por
  // eso se dispara aquí, en un efecto separado que reacciona al cambio.
  useEffect(() => {
    if (fase === "running" && secsLeft <= 0) {
      if (timerRef.current) clearInterval(timerRef.current);
      terminarTest();
    }
  }, [secsLeft, fase, terminarTest]);

  function iniciarCountdown() {
    setFase("countdown");
    let count = 3;
    setCountdownTxt("3");
    const iv = setInterval(() => {
      count--;
      if (count > 0) {
        setCountdownTxt(String(count));
      } else {
        clearInterval(iv);
        setCountdownTxt("¡YA!");
        setTimeout(() => {
          setFase("running");
        }, 400);
      }
    }, 800);
  }

  function responder(color: string) {
    if (answeredRef.current || lockedRef.current || fase !== "running") return;
    answeredRef.current = true;
    lockedRef.current = true;

    // Tope de seguridad: un RT humano real nunca pasa de unos pocos
    // segundos. Si por cualquier motivo rtStartRef quedó sin fijar (o
    // desfasado), esto evita mandar un valor absurdo que rompa el
    // guardado en BD (columna DECIMAL(8,2)).
    const rt = Math.min(
      Math.max(Math.round(Date.now() - rtStartRef.current), 0),
      10000,
    );
    const actual = seqRef.current[idx];
    const ok = color === actual.answer;

    rtsRef.current.push(rt);
    detalleRef.current.push({
      orden: idx + 1,
      tipo: actual.congruente ? "congruente" : "incongruente",
      palabra: actual.word,
      color_tinta: actual.answer,
      respuesta_usuario: color,
      correcto: ok ? 1 : 0,
      rt_ms: rt,
    });

    if (ok) {
      setAciertos((v) => v + 1);
      if (actual.congruente) {
        acCongRef.current++;
        rtsCongRef.current.push(rt);
      } else {
        acIncongRef.current++;
        rtsIncongRef.current.push(rt);
      }
    } else {
      setErrores((v) => v + 1);
      if (actual.congruente) errCongRef.current++;
      else errIncongRef.current++;
    }

    // RT promedio corriendo (solo para mostrar en stats)
    const avg = Math.round(
      rtsRef.current.reduce((a, b) => a + b, 0) / rtsRef.current.length,
    );
    setAvgRt(avg);

    // Feedback visual: verde en la respuesta correcta, rojo en la elegida si falló
    setFeedback({
      [actual.answer]: "correcto",
      ...(ok ? {} : { [color]: "incorrecto" }),
    });

    setTimeout(() => {
      lockedRef.current = false;
      setIdx((v) => v + 1);
    }, FEEDBACK_MS);
  }

  const minutos = String(Math.floor(secsLeft / 60)).padStart(2, "0");
  const segundos = String(secsLeft % 60).padStart(2, "0");
  const timerColor = secsLeft <= 15 ? "#ff4444" : "#00e676";

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.timer, { color: timerColor }]}>
          {minutos}:{segundos}
        </Text>
        <Text style={styles.fase}>
          Fase: {Math.min(idx + 1, STROOP_ITEMS.length)}/{STROOP_ITEMS.length}
        </Text>
      </View>

      {fase === "running" && (
        <View style={styles.progresoWrap}>
          <View style={styles.progresoLabelRow}>
            <Text style={styles.progresoLabel}>PROGRESO</Text>
            <Text style={styles.progresoLabel}>{progresoPct}%</Text>
          </View>
          <View style={styles.barraFondo}>
            <View style={[styles.barraLlenado, { width: `${progresoPct}%` }]} />
          </View>
        </View>
      )}

      <Text style={styles.instruccion}>
        Instrucciones: Selecciona el color del texto, no la palabra.
      </Text>

      <View style={styles.estimuloWrap}>
        {fase === "intro" && (
          <Pressable style={styles.btnIniciar} onPress={iniciarCountdown}>
            <Text style={styles.btnIniciarText}>[ INICIAR TEST ]</Text>
          </Pressable>
        )}

        {fase === "countdown" && (
          <Text
            style={[
              styles.countdownText,
              {
                color:
                  countdownTxt === "¡YA!"
                    ? "#00e676"
                    : countdownTxt === "2"
                      ? "#ffaa00"
                      : countdownTxt === "3"
                        ? "#7b2fff"
                        : "#ff4444",
              },
            ]}
          >
            {countdownTxt}
          </Text>
        )}

        {fase === "running" && item && (
          <Text style={[styles.est, { color: item.ink }]}>{item.word}</Text>
        )}

        {fase === "finished" && (
          <Text style={styles.mensajeFinal}>{mensajeFinal}</Text>
        )}
      </View>

      {fase === "running" && (
        <View style={styles.colors}>
          {COLOR_BUTTONS.map((btn) => {
            const estado = feedback[btn.value];
            return (
              <Pressable
                key={btn.value}
                style={[
                  styles.colorBtn,
                  estado === "correcto" && styles.colorBtnCorrecto,
                  estado === "incorrecto" && styles.colorBtnIncorrecto,
                ]}
                onPress={() => responder(btn.value)}
              >
                <Text style={styles.colorBtnText}>{btn.label}</Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>ACIERTOS</Text>
          <Text style={[styles.statValue, { color: "#00e676" }]}>
            {aciertos}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>ERRORES</Text>
          <Text style={[styles.statValue, { color: "#F43F5E" }]}>
            {errores}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>RT PROM.</Text>
          <Text style={[styles.statValue, { color: "#7b2fff" }]}>
            {avgRt ? `${avgRt} ms` : "—"}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
    padding: 20,
    paddingTop: 60,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  timer: {
    fontFamily: "VT323",
    fontSize: 22,
    fontWeight: "bold",
  },
  fase: {
    fontFamily: "VT323",
    color: "#F8FAFC",
    fontSize: 18,
  },
  progresoWrap: { marginBottom: 14 },
  progresoLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  progresoLabel: {
    fontFamily: "VT323",
    color: "#94A3B8",
    fontSize: 13,
    letterSpacing: 1,
  },
  barraFondo: {
    width: "100%",
    height: 6,
    backgroundColor: "rgba(56,189,248,0.13)",
    borderRadius: 3,
    overflow: "hidden",
  },
  barraLlenado: {
    height: "100%",
    backgroundColor: "#38BDF8",
    borderRadius: 3,
  },
  instruccion: {
    fontFamily: "VT323",
    color: "#94A3B8",
    fontSize: 15,
    textAlign: "center",
    letterSpacing: 0.5,
    lineHeight: 22,
    marginBottom: 20,
  },
  estimuloWrap: {
    flex: 1,
    minHeight: 160,
    alignItems: "center",
    justifyContent: "center",
  },
  est: {
    fontFamily: "VT323",
    fontSize: 56,
    letterSpacing: 4,
    textAlign: "center",
  },
  countdownText: {
    fontFamily: "VT323",
    fontSize: 90,
    fontWeight: "bold",
  },
  mensajeFinal: {
    fontFamily: "VT323",
    color: "#00e676",
    fontSize: 20,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  btnIniciar: {
    borderWidth: 1,
    borderColor: "#00e676",
    borderRadius: 4,
    paddingVertical: 12,
    paddingHorizontal: 28,
  },
  btnIniciarText: {
    fontFamily: "VT323",
    color: "#00e676",
    fontSize: 22,
    letterSpacing: 3,
  },
  colors: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  colorBtn: {
    width: "48%",
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.27)",
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  colorBtnCorrecto: {
    borderColor: "#00e676",
    backgroundColor: "rgba(0,230,118,0.12)",
  },
  colorBtnIncorrecto: {
    borderColor: "#F43F5E",
    backgroundColor: "rgba(244,63,94,0.12)",
  },
  colorBtnText: {
    fontFamily: "VT323",
    color: "#F8FAFC",
    fontSize: 18,
    letterSpacing: 2,
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  stat: {
    alignItems: "center",
  },
  statLabel: {
    fontFamily: "VT323",
    color: "#F8FAFC",
    fontSize: 12,
    letterSpacing: 1,
  },
  statValue: {
    fontFamily: "VT323",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 2,
  },
});

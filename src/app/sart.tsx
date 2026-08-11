//  Calca 1:1 sart.js: 6 bloques de 1-9 (54 estímulos, 6 nogo), calcado
//  180s, cada número visible 1000ms + 250ms de blanco,
//  botón único RESPONDER, el 3 hay que inhibirlo.
// ─────────────────────────────────────────────

import { useSession } from "@/context/session";
import { registrarPantallaActiva } from "@/services/comportamiento";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

const SART_TOTAL = 54;
const SART_DURATION = 180; // 3:00
const SART_STIM_MS = 1000;
const SART_BLANK_MS = 250;
const SART_NOGO = 3;
const FEEDBACK_MS = SART_BLANK_MS;

function construirSecuencia(): number[] {
  const bloque = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const arr: number[] = [];
  for (let b = 0; b < 6; b++) {
    arr.push(...[...bloque].sort(() => Math.random() - 0.5));
  }
  return arr;
}

type Fase = "intro" | "countdown" | "running" | "finished";

export default function TestSart() {
  const { setSart } = useSession();

  const [fase, setFase] = useState<Fase>("intro");
  const [countdownTxt, setCountdownTxt] = useState("3");
  const [secsLeft, setSecsLeft] = useState(SART_DURATION);
  const [idx, setIdx] = useState(0);
  const [aciertos, setAciertos] = useState(0);
  const [errores, setErrores] = useState(0); // comisiones + omisiones
  const [avgRt, setAvgRt] = useState(0);
  const [estimuloTxt, setEstimuloTxt] = useState<string>("");
  const [estimuloColor, setEstimuloColor] = useState("#F8FAFC");
  const [estimuloGrande, setEstimuloGrande] = useState(true);
  const [mensajeFinal, setMensajeFinal] = useState("");
  const [esperandoRespuesta, setEsperandoRespuesta] = useState(false);

  // Marca este test como la pantalla activa para el tracking de
  // comportamiento (equivalente a data-test="sart" en la web)
  useEffect(() => {
    registrarPantallaActiva("sart");
    return () => registrarPantallaActiva(null);
  }, []);

  const seqRef = useRef<number[]>(construirSecuencia());
  const rtStartRef = useRef(0);
  const waitingRef = useRef(false);
  const blankActiveRef = useRef(false);
  const rtsRef = useRef<number[]>([]);
  const aciertosRef = useRef(0);
  const comisionesRef = useRef(0);
  const omisionesRef = useRef(0);
  const idxRef = useRef(0);
  const secsLeftRef = useRef(SART_DURATION);
  const stimTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const barraAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    idxRef.current = idx;
  }, [idx]);
  useEffect(() => {
    secsLeftRef.current = secsLeft;
  }, [secsLeft]);

  const mostrarSiguiente = useCallback(() => {
    if (idxRef.current >= SART_TOTAL) {
      terminarTest();
      return;
    }

    const num = seqRef.current[idxRef.current];
    blankActiveRef.current = false;
    setEsperandoRespuesta(true);
    setEstimuloTxt(String(num));
    setEstimuloColor("#E0E0FF");
    setEstimuloGrande(true);

    // Barra que se vacía durante el tiempo del estímulo
    barraAnim.setValue(1);
    Animated.timing(barraAnim, {
      toValue: 0,
      duration: SART_STIM_MS,
      useNativeDriver: false,
    }).start();

    // waitingRef solo se activa DESPUÉS del repintado, junto con
    // rtStartRef — si se activara antes, una respuesta ultrarrápida
    // podría calcularse contra un rtStartRef todavía en 0 (o del ítem
    // anterior), produciendo un RT gigante que rompe el guardado en BD.
    requestAnimationFrame(() => {
      rtStartRef.current = Date.now();
      waitingRef.current = true;
    });

    stimTimeoutRef.current = setTimeout(() => {
      if (!waitingRef.current) return;
      waitingRef.current = false;
      setEsperandoRespuesta(false);
      setEstimuloTxt("");
      blankActiveRef.current = true;

      if (num !== SART_NOGO) {
        // Go — no respondió → omisión
        omisionesRef.current++;
        setErrores(comisionesRef.current + omisionesRef.current);
        setEstimuloGrande(false);
        setEstimuloColor("#ffaa00");
        setEstimuloTxt("— OMISIÓN");
      } else {
        // Nogo — no respondió → correcto (inhibición exitosa), sin feedback visible
        aciertosRef.current++;
        setAciertos(aciertosRef.current);
      }

      setIdx((v) => v + 1);
      setTimeout(() => {
        blankActiveRef.current = false;
        setEstimuloTxt("");
        mostrarSiguiente();
      }, SART_BLANK_MS);
    }, SART_STIM_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function responder() {
    if (!waitingRef.current || blankActiveRef.current || fase !== "running")
      return;
    waitingRef.current = false;
    setEsperandoRespuesta(false);
    if (stimTimeoutRef.current) clearTimeout(stimTimeoutRef.current);

    // Tope de seguridad: un RT humano real nunca pasa de unos pocos
    // segundos. Si por cualquier motivo rtStartRef quedó sin fijar (o
    // desfasado), esto evita mandar un valor absurdo que rompa el
    // guardado en BD (columna DECIMAL(8,2)).
    const rt = Math.min(
      Math.max(Math.round(Date.now() - rtStartRef.current), 0),
      10000,
    );
    const num = seqRef.current[idxRef.current];
    setEstimuloTxt("");
    blankActiveRef.current = true;

    if (num === SART_NOGO) {
      comisionesRef.current++;
      setErrores(comisionesRef.current + omisionesRef.current);
      setEstimuloGrande(false);
      setEstimuloColor("#ff4444");
      setEstimuloTxt("✗ COMISIÓN — era el 3");
    } else {
      aciertosRef.current++;
      setAciertos(aciertosRef.current);
      rtsRef.current.push(rt);
      const avg = Math.round(
        rtsRef.current.reduce((a, b) => a + b, 0) / rtsRef.current.length,
      );
      setAvgRt(avg);
      setEstimuloGrande(false);
      setEstimuloColor("#00e676");
      setEstimuloTxt(`✓ ${rt} ms`);
    }

    setIdx((v) => v + 1);
    setTimeout(() => {
      blankActiveRef.current = false;
      setEstimuloTxt("");
      mostrarSiguiente();
    }, FEEDBACK_MS);
  }

  const terminarTest = useCallback(() => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (stimTimeoutRef.current) clearTimeout(stimTimeoutRef.current);
    setFase("finished");

    const completed = Math.min(idxRef.current, SART_TOTAL);
    const seqCompletada = seqRef.current.slice(0, completed);
    const totalGo = seqCompletada.filter((n) => n !== SART_NOGO).length;
    const totalNogo = seqCompletada.filter((n) => n === SART_NOGO).length;

    const avg = rtsRef.current.length
      ? Math.round(
          rtsRef.current.reduce((a, b) => a + b, 0) / rtsRef.current.length,
        )
      : 0;

    let dev = 0;
    if (rtsRef.current.length > 1) {
      dev = Math.round(
        Math.sqrt(
          rtsRef.current.reduce((s, r) => s + Math.pow(r - avg, 2), 0) /
            rtsRef.current.length,
        ),
      );
    }

    const resultado = {
      errores_omision: omisionesRef.current,
      errores_comision: comisionesRef.current,
      aciertos: aciertosRef.current,
      total_go: totalGo,
      total_nogo: totalNogo,
      tasa_omision_pct: totalGo
        ? parseFloat(((omisionesRef.current / totalGo) * 100).toFixed(1))
        : 0,
      tasa_comision_pct: totalNogo
        ? parseFloat(((comisionesRef.current / totalNogo) * 100).toFixed(1))
        : 0,
      rt_promedio_ms: avg,
      rt_desviacion_ms: dev,
      duracion_total_ms: (SART_DURATION - secsLeftRef.current) * 1000,
    };

    setSart(resultado);
    setMensajeFinal("✓ TEST COMPLETADO");

    setTimeout(() => {
      router.push("./nback");
    }, 1500);
  }, [setSart]);

  useEffect(() => {
    if (fase !== "running") return;
    timerIntervalRef.current = setInterval(() => {
      setSecsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [fase]);

  // terminarTest() actualiza el estado del contexto (setSart) — no puede
  // llamarse desde dentro del updater de setSecsLeft de arriba (React no
  // permite actualizar otro componente mientras procesa ese estado). Por
  // eso se dispara aquí, en un efecto separado que reacciona al cambio.
  useEffect(() => {
    if (fase === "running" && secsLeft <= 0) {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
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
          setTimeout(mostrarSiguiente, 200);
        }, 400);
      }
    }, 800);
  }

  const minutos = String(Math.floor(secsLeft / 60)).padStart(2, "0");
  const segundos = String(secsLeft % 60).padStart(2, "0");
  const timerColor = secsLeft <= 20 ? "#ff4444" : "#00e676";

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.timer, { color: timerColor }]}>
          {minutos}:{segundos}
        </Text>
        <Text style={styles.fase}>
          {Math.min(idx + 1, SART_TOTAL)}/{SART_TOTAL}
        </Text>
      </View>

      {fase === "running" && (
        <View style={styles.barraFondo}>
          <Animated.View
            style={[
              styles.barraLlenado,
              {
                width: barraAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0%", "100%"],
                }),
              },
            ]}
          />
        </View>
      )}

      <Text style={styles.instruccion}>
        Presiona RESPONDER con cada número, excepto con el 3.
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

        {fase === "running" && (
          <Text
            style={[
              estimuloGrande ? styles.est : styles.estFeedback,
              { color: estimuloColor },
            ]}
          >
            {estimuloTxt}
          </Text>
        )}

        {fase === "finished" && (
          <Text style={styles.mensajeFinal}>{mensajeFinal}</Text>
        )}
      </View>

      {fase === "running" && (
        <Pressable
          style={[
            styles.btnResponder,
            !esperandoRespuesta && styles.btnResponderDisabled,
          ]}
          onPress={responder}
          disabled={!esperandoRespuesta}
        >
          <Text style={styles.btnResponderText}>RESPONDER</Text>
        </Pressable>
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
  timer: { fontFamily: "VT323", fontSize: 22, fontWeight: "bold" },
  fase: { fontFamily: "VT323", color: "#F8FAFC", fontSize: 18 },
  barraFondo: {
    width: "100%",
    height: 4,
    backgroundColor: "rgba(0,230,118,0.15)",
    borderRadius: 2,
    overflow: "hidden",
    marginBottom: 14,
  },
  barraLlenado: { height: "100%", backgroundColor: "#00e676", borderRadius: 2 },
  instruccion: {
    fontFamily: "VT323",
    color: "#94A3B8",
    fontSize: 15,
    textAlign: "center",
    marginBottom: 20,
  },
  estimuloWrap: {
    flex: 1,
    minHeight: 160,
    alignItems: "center",
    justifyContent: "center",
  },
  est: { fontFamily: "VT323", fontSize: 90, fontWeight: "bold" },
  estFeedback: {
    fontFamily: "VT323",
    fontSize: 20,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  countdownText: { fontFamily: "VT323", fontSize: 90, fontWeight: "bold" },
  mensajeFinal: {
    fontFamily: "VT323",
    color: "#00e676",
    fontSize: 20,
    textAlign: "center",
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
  btnResponder: {
    borderWidth: 2,
    borderColor: "#38BDF8",
    paddingVertical: 18,
    alignItems: "center",
    marginBottom: 20,
  },
  btnResponderDisabled: { opacity: 0.35 },
  btnResponderText: {
    fontFamily: "VT323",
    color: "#38BDF8",
    fontSize: 24,
    letterSpacing: 3,
    fontWeight: "bold",
  },
  stats: { flexDirection: "row", justifyContent: "space-around" },
  stat: { alignItems: "center" },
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

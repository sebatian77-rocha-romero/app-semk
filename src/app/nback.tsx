//  Calca 1:1 nback.js tambien calcado para React Native. 2 fases: práctica (1-back) y real (2-back).
//  Fase 1: 10 ítems de práctica (1-back, no cuenta para stats)
//  Fase 2: 20 ítems reales (2-back)
//  150s totales. Al terminar, guarda en la mochila Y envía
//  la sesión completa al backend (como hacía enviarResultados()).
// ─────────────────────────────────────────────

import { useSession } from "@/context/session";
import { registrarPantallaActiva } from "@/services/comportamiento";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

const LETRAS = ["A", "B", "C", "D", "F", "G", "H", "J", "K", "L"];
const PRACTICA_TOTAL = 10;
const REAL_TOTAL = 20;
const STIM_MS = 2000;
const BLANK_MS = 300;
const DURATION = 150; // 2:30

interface ItemSeq {
  letter: string;
  isMatch: boolean;
}

function letraAleatoria(excluir: string | null): string {
  let l: string;
  do {
    l = LETRAS[Math.floor(Math.random() * LETRAS.length)];
  } while (l === excluir);
  return l;
}

function construirSecuencia(
  n: number,
  total: number,
  matchRatio = 0.35,
): ItemSeq[] {
  const seq: ItemSeq[] = [];
  for (let i = 0; i < total; i++) {
    if (i >= n && Math.random() < matchRatio) {
      seq.push({ letter: seq[i - n].letter, isMatch: true });
    } else {
      const excl = i >= n ? seq[i - n].letter : null;
      seq.push({ letter: letraAleatoria(excl), isMatch: false });
    }
  }
  return seq;
}

type Fase =
  | "intro"
  | "countdown"
  | "practica"
  | "transicion"
  | "real"
  | "finished"
  | "enviando";

export default function TestNback() {
  const { setNback, enviarSesion } = useSession();

  const [fase, setFase] = useState<Fase>("intro");
  const [countdownTxt, setCountdownTxt] = useState("3");
  const [secsLeft, setSecsLeft] = useState(DURATION);
  const [idx, setIdx] = useState(0);
  const [aciertos, setAciertos] = useState(0);
  const [errores, setErrores] = useState(0); // false positives + omisiones (solo fase real)
  const [avgRt, setAvgRt] = useState(0);
  const [letraTxt, setLetraTxt] = useState("");
  const [feedbackTxt, setFeedbackTxt] = useState("");
  const [feedbackColor, setFeedbackColor] = useState("#F8FAFC");
  const [mostrandoLetra, setMostrandoLetra] = useState(false);
  const [mensajeFinal, setMensajeFinal] = useState("");
  const [esperandoRespuesta, setEsperandoRespuesta] = useState(false);

  // Marca este test como la pantalla activa para el tracking de
  // comportamiento (equivalente a data-test="nback" en la web)
  useEffect(() => {
    registrarPantallaActiva("nback");
    return () => registrarPantallaActiva(null);
  }, []);

  // n=1 durante práctica, n=2 durante fase real
  const nRef = useRef(1);
  const seqRef = useRef<ItemSeq[]>(construirSecuencia(1, PRACTICA_TOTAL, 0.4));
  const rtStartRef = useRef(0);
  const waitingRef = useRef(false);
  const blankActiveRef = useRef(false);
  const rtsRef = useRef<number[]>([]);
  const aciertosRef = useRef(0);
  const erroresRef = useRef(0); // falsos positivos, fase real
  const omisionesRef = useRef(0);
  const idxRef = useRef(0);
  const faseRef = useRef<Fase>("intro");
  const secsLeftRef = useRef(DURATION);
  const stimTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const barraAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    idxRef.current = idx;
  }, [idx]);
  useEffect(() => {
    faseRef.current = fase;
  }, [fase]);
  useEffect(() => {
    secsLeftRef.current = secsLeft;
  }, [secsLeft]);

  const totalFaseActual = () =>
    faseRef.current === "practica" ? PRACTICA_TOTAL : REAL_TOTAL;

  const mostrarSiguiente = useCallback(() => {
    const totalFase = totalFaseActual();

    if (idxRef.current >= totalFase) {
      if (faseRef.current === "practica") {
        setFeedbackTxt("PRÁCTICA TERMINADA — INICIANDO FASE REAL (2-back)");
        setFeedbackColor("#00e676");
        setMostrandoLetra(false);
        setFase("transicion");
        setTimeout(() => {
          nRef.current = 2;
          idxRef.current = 0;
          setIdx(0);
          aciertosRef.current = 0;
          erroresRef.current = 0;
          omisionesRef.current = 0;
          rtsRef.current = [];
          setAciertos(0);
          setErrores(0);
          setAvgRt(0);
          seqRef.current = construirSecuencia(2, REAL_TOTAL, 0.35);
          setFeedbackTxt("");
          setFase("real");
          faseRef.current = "real";
          mostrarSiguiente();
        }, 2000);
        return;
      } else {
        terminarTest();
        return;
      }
    }

    const item = seqRef.current[idxRef.current];
    blankActiveRef.current = false;
    setEsperandoRespuesta(true);
    setFeedbackTxt("");
    setLetraTxt(item.letter);
    setMostrandoLetra(true);

    barraAnim.setValue(1);
    Animated.timing(barraAnim, {
      toValue: 0,
      duration: STIM_MS,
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
      setMostrandoLetra(false);
      setLetraTxt("");
      blankActiveRef.current = true;

      if (
        faseRef.current === "real" &&
        idxRef.current >= nRef.current &&
        item.isMatch
      ) {
        omisionesRef.current++;
        setErrores(erroresRef.current + omisionesRef.current);
        setFeedbackColor("#ffaa00");
        setFeedbackTxt("— OMISIÓN: era coincidencia");
      }

      setIdx((v) => v + 1);
      idxRef.current++;
      setTimeout(() => {
        blankActiveRef.current = false;
        setFeedbackTxt("");
        mostrarSiguiente();
      }, BLANK_MS);
    }, STIM_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function coincidir() {
    if (
      !waitingRef.current ||
      blankActiveRef.current ||
      faseRef.current === "intro"
    )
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
    const item = seqRef.current[idxRef.current];
    const esMatch = idxRef.current >= nRef.current && item.isMatch;

    setMostrandoLetra(false);
    setLetraTxt("");
    blankActiveRef.current = true;

    if (esMatch) {
      if (faseRef.current === "real") {
        aciertosRef.current++;
        setAciertos(aciertosRef.current);
        rtsRef.current.push(rt);
        const avg = Math.round(
          rtsRef.current.reduce((a, b) => a + b, 0) / rtsRef.current.length,
        );
        setAvgRt(avg);
      }
      setFeedbackColor("#00e676");
      setFeedbackTxt(`✓ CORRECTO — ${rt} ms`);
    } else {
      if (faseRef.current === "real") {
        erroresRef.current++;
        setErrores(erroresRef.current + omisionesRef.current);
      }
      setFeedbackColor("#ff4444");
      setFeedbackTxt("✗ FALSO POSITIVO");
    }

    setIdx((v) => v + 1);
    idxRef.current++;
    setTimeout(() => {
      blankActiveRef.current = false;
      setFeedbackTxt("");
      mostrarSiguiente();
    }, BLANK_MS);
  }

  const terminarTest = useCallback(() => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (stimTimeoutRef.current) clearTimeout(stimTimeoutRef.current);
    setFase("finished");

    try {
      const completed = Math.min(idxRef.current, seqRef.current.length);
      const seqCompletada = seqRef.current.slice(0, completed);
      const totalTargets = seqCompletada.filter((i) => i.isMatch).length;
      const totalLures = seqCompletada.length - totalTargets;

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

      const pctAciertos = totalTargets
        ? parseFloat(((aciertosRef.current / totalTargets) * 100).toFixed(1))
        : 0;

      const resultado = {
        nivel_n: nRef.current, // refleja la fase realmente alcanzada, no un valor fijo
        pct_aciertos: pctAciertos,
        aciertos: aciertosRef.current,
        errores_omision: omisionesRef.current,
        errores_comision: erroresRef.current,
        total_targets: totalTargets,
        total_lures: totalLures,
        rt_promedio_ms: avg,
        rt_desviacion_ms: dev,
        duracion_total_ms: (DURATION - secsLeftRef.current) * 1000,
      };

      setNback(resultado);
      setMensajeFinal("✓ BATERÍA COMPLETA — ENVIANDO RESULTADOS...");
      setFase("enviando");

      // Enviar la sesión completa YA, pasando el resultado directo
      // (evita depender de que el estado de React ya se haya actualizado)
      enviarSesion({ nback: resultado })
        .then((respuesta) => {
          if (respuesta.ok) {
            setMensajeFinal("✓ RESULTADOS GUARDADOS");
          } else {
            // Mostramos el motivo REAL (antes solo se veía un mensaje
            // genérico y la razón se perdía en console.warn, imposible
            // de ver sin conectar un depurador).
            setMensajeFinal(
              `⚠ No se pudo guardar: ${respuesta.message || "error desconocido"}`,
            );
            console.warn("[SEMK] Error al enviar sesión:", respuesta.message);
          }
          setTimeout(() => {
            router.push("./resultados");
          }, 2500);
        })
        .catch((err) => {
          // Por si enviarSesion llegara a rechazar la promesa en vez de
          // resolver con {ok:false} — no debería pasar, pero así no se
          // queda la pantalla trabada sin explicación.
          console.error("[SEMK] Excepción al enviar sesión:", err);
          setMensajeFinal(`⚠ Error inesperado: ${String(err?.message || err)}`);
          setTimeout(() => {
            router.push("./resultados");
          }, 2500);
        });
    } catch (err: any) {
      // Si algo truena calculando el resultado ANTES de intentar mandarlo,
      // esto evita que la pantalla se quede muda en "finished" sin decir
      // nada — ahora se ve el error real en pantalla.
      console.error("[SEMK] Error calculando resultado de N-Back:", err);
      setMensajeFinal(
        `⚠ Error al calcular resultados: ${String(err?.message || err)}`,
      );
      setFase("enviando");
      setTimeout(() => {
        router.push("./resultados");
      }, 2500);
    }
  }, [setNback, enviarSesion]);

  function iniciarTimerGeneral() {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    timerIntervalRef.current = setInterval(() => {
      setSecsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
  }

  // terminarTest() actualiza el estado del contexto (setNback) y dispara
  // enviarSesion() — no puede llamarse desde dentro del updater de
  // setSecsLeft de arriba (React no permite actualizar otro componente
  // mientras procesa ese estado). Por eso se dispara aquí, en un efecto
  // separado que reacciona al cambio.
  useEffect(() => {
    if ((fase === "practica" || fase === "real") && secsLeft <= 0) {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      terminarTest();
    }
  }, [secsLeft, fase, terminarTest]);

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, []);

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
          setFase("practica");
          faseRef.current = "practica";
          iniciarTimerGeneral();
          setTimeout(mostrarSiguiente, 500);
        }, 400);
      }
    }, 800);
  }

  const minutos = String(Math.floor(secsLeft / 60)).padStart(2, "0");
  const segundos = String(secsLeft % 60).padStart(2, "0");
  const timerColor = secsLeft <= 20 ? "#ff4444" : "#7b2fff";
  const totalFase = fase === "practica" ? PRACTICA_TOTAL : REAL_TOTAL;
  const enTest = fase === "practica" || fase === "real";

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.timer, { color: timerColor }]}>
          {minutos}:{segundos}
        </Text>
        {enTest && (
          <Text style={styles.fase}>
            {fase === "practica" ? "PRÁCTICA" : "2-BACK"} ·{" "}
            {Math.min(idx + 1, totalFase)}/{totalFase}
          </Text>
        )}
      </View>

      {enTest && (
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
        Presiona COINCIDEN si la letra actual es igual a la de hace 2 turnos.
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

        {enTest && mostrandoLetra && <Text style={styles.est}>{letraTxt}</Text>}

        {enTest && !mostrandoLetra && !!feedbackTxt && (
          <Text style={[styles.estFeedback, { color: feedbackColor }]}>
            {feedbackTxt}
          </Text>
        )}

        {fase === "transicion" && (
          <Text style={[styles.estFeedback, { color: "#00e676" }]}>
            {feedbackTxt}
          </Text>
        )}

        {(fase === "finished" || fase === "enviando") && (
          <Text style={styles.mensajeFinal}>{mensajeFinal}</Text>
        )}
      </View>

      {enTest && (
        <Pressable
          style={[
            styles.btnCoincidir,
            !esperandoRespuesta && styles.btnCoincidirDisabled,
          ]}
          onPress={coincidir}
          disabled={!esperandoRespuesta}
        >
          <Text style={styles.btnCoincidirText}>COINCIDEN</Text>
        </Pressable>
      )}

      {fase === "real" && (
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
      )}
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
  fase: {
    fontFamily: "VT323",
    color: "#F8FAFC",
    fontSize: 16,
    letterSpacing: 1,
  },
  barraFondo: {
    width: "100%",
    height: 4,
    backgroundColor: "rgba(123,47,255,0.18)",
    borderRadius: 2,
    overflow: "hidden",
    marginBottom: 14,
  },
  barraLlenado: { height: "100%", backgroundColor: "#7b2fff", borderRadius: 2 },
  instruccion: {
    fontFamily: "VT323",
    color: "#94A3B8",
    fontSize: 15,
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 21,
  },
  estimuloWrap: {
    flex: 1,
    minHeight: 160,
    alignItems: "center",
    justifyContent: "center",
  },
  est: {
    fontFamily: "VT323",
    color: "#7b2fff",
    fontSize: 100,
    fontWeight: "bold",
  },
  estFeedback: {
    fontFamily: "VT323",
    fontSize: 18,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  countdownText: { fontFamily: "VT323", fontSize: 90, fontWeight: "bold" },
  mensajeFinal: {
    fontFamily: "VT323",
    color: "#00e676",
    fontSize: 18,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  btnIniciar: {
    borderWidth: 1,
    borderColor: "#7b2fff",
    borderRadius: 4,
    paddingVertical: 12,
    paddingHorizontal: 28,
  },
  btnIniciarText: {
    fontFamily: "VT323",
    color: "#7b2fff",
    fontSize: 22,
    letterSpacing: 3,
  },
  btnCoincidir: {
    borderWidth: 2,
    borderColor: "#7b2fff",
    paddingVertical: 18,
    alignItems: "center",
    marginBottom: 20,
  },
  btnCoincidirDisabled: { opacity: 0.35 },
  btnCoincidirText: {
    fontFamily: "VT323",
    color: "#7b2fff",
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

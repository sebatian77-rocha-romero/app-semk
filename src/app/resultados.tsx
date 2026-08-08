// ─────────────────────────────────────────────
//  src/app/resultados.tsx
//  Calca 1:1 resultados.js: en vez de leer sessionStorage,
//  lee directo de la mochila (SessionContext) — los datos ya
//  están ahí porque el envío al backend pasó en test-nback.tsx.
// ─────────────────────────────────────────────

import { API_ENDPOINTS } from "@/constants/api";
import { useSession } from "@/context/session";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useMemo, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import BtnVolver from "./../components/Btnvolver";

// ── Ícono según la dimensión más afectada (equivalente a iconoDimension() en resultados.js) ──
function iconoDimension(
  dim: string | null,
): keyof typeof MaterialCommunityIcons.glyphMap {
  if (!dim) return "hexagon-outline";
  if (dim.includes("Stroop")) return "target";
  if (dim.includes("SART")) return "timer-outline";
  if (dim.includes("N-Back")) return "brain";
  return "hexagon-outline";
}

// ── Clasificación del Stroop (igual que clasificarStroop() en resultados.js) ──
// Combina el efecto (interferencia) Y la tasa de error: una tasa de
// error alta invalida el resultado sin importar el efecto, y un efecto
// negativo (RT incongruente < RT congruente) es un patrón atípico, no
// un signo de buen control inhibitorio. Sin esto, un caso con 37.5% de
// error y efecto -2094ms se clasificaba como "ÓPTIMO".
type ClasifStroop = "ÓPTIMO" | "MODERADO" | "BAJO";

function clasificarStroop(
  ef: number,
  tasaError: number,
  acCong?: number,
  acIncong?: number,
): ClasifStroop {
  if (tasaError > 25) return "BAJO";
  if (tasaError > 15) return ef < 150 ? "MODERADO" : "BAJO";
  if (ef < 0) return "MODERADO";

  const datosInsuficientes = !acCong || !acIncong;
  if (datosInsuficientes) return ef < 200 ? "MODERADO" : "BAJO";

  if (ef < 150) return "ÓPTIMO";
  if (ef < 200) return "MODERADO";
  return "BAJO";
}

// ── Parsear la respuesta de la IA (tolerante a fences ```json), igual que en resultados.js ──
interface RetroEstructurada {
  resumen?: string;
  explicacion_dimension?: string;
  recomendaciones?: { titulo: string; texto: string }[];
}

function parsearRespuestaIA(texto: string): RetroEstructurada {
  let limpio = texto.trim();
  limpio = limpio
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/, "")
    .replace(/```\s*$/, "");
  return JSON.parse(limpio);
}

const COLORS = {
  cyan: "#38BDF8",
  pink: "#F43F5E",
  text: "#F8FAFC",
  dim: "#94A3B8",
  violet: "#7B2FFF",
  green: "#00E676",
  amber: "#FFB300",
  red: "#FF5252",
};

function Chip({
  label,
  variant,
}: {
  label: string;
  variant?: "violet" | "green";
}) {
  return (
    <View
      style={[
        styles.chip,
        variant === "violet" && styles.chipViolet,
        variant === "green" && styles.chipGreen,
      ]}
    >
      <Text
        style={[
          styles.chipText,
          variant === "violet" && { color: COLORS.cyan },
          variant === "green" && { color: COLORS.pink },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

function Badge({
  label,
  tipo,
}: {
  label: string;
  tipo: "good" | "warn" | "bad";
}) {
  const color =
    tipo === "good" ? COLORS.cyan : tipo === "warn" ? COLORS.amber : COLORS.red;
  return (
    <View
      style={[
        styles.badge,
        { borderColor: color, backgroundColor: color + "14" },
      ]}
    >
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

function MetricRow({
  label,
  value,
  tipo,
}: {
  label: string;
  value: string;
  tipo?: "g" | "y" | "r";
}) {
  const color =
    tipo === "g"
      ? COLORS.cyan
      : tipo === "y"
        ? COLORS.amber
        : tipo === "r"
          ? COLORS.red
          : COLORS.text;
  return (
    <View style={styles.metricRow}>
      <Text style={styles.mk}>{label}</Text>
      <Text style={[styles.mv, { color }]}>{value}</Text>
    </View>
  );
}

function BarraComparativa({
  label,
  ms,
  maxMs,
  color,
}: {
  label: string;
  ms: number;
  maxMs: number;
  color: string;
}) {
  const anim = useMemo(() => new Animated.Value(0), []);
  React.useEffect(() => {
    Animated.timing(anim, {
      toValue: ms ? Math.min(ms / maxMs, 1) : 0,
      duration: 900,
      useNativeDriver: false,
    }).start();
  }, [ms, maxMs]);

  return (
    <View style={styles.barRow}>
      <Text style={styles.barLabel}>{label}</Text>
      <View style={styles.barBg}>
        <Animated.View
          style={[
            styles.barFill,
            {
              backgroundColor: color,
              width: anim.interpolate({
                inputRange: [0, 1],
                outputRange: ["0%", "100%"],
              }),
            },
          ]}
        >
          <Text style={styles.barFillText}>{ms ? `${ms} ms` : "—"}</Text>
        </Animated.View>
      </View>
    </View>
  );
}

export default function Resultados() {
  const { usuario, academico, dispositivo, stroop, sart, nback } = useSession();

  // ── Retroalimentación IA: ahora estructurada (resumen + dimensión + recos) ──
  type IaEstado = "idle" | "cargando" | "generada" | "error";
  const [iaEstado, setIaEstado] = useState<IaEstado>("idle");
  const [iaResumen, setIaResumen] = useState("");
  const [iaDimExpl, setIaDimExpl] = useState("");
  const [iaRecos, setIaRecos] = useState<{ titulo: string; texto: string }[]>(
    [],
  );
  const iaFade = useRef(new Animated.Value(0)).current;

  // ── Nombre y chips ──
  const nombreCompleto =
    [usuario?.nombre, usuario?.p_apellido, usuario?.s_apellido]
      .filter(Boolean)
      .join(" ") || "Participante";

  const appTop = dispositivo?.apps_distractoras?.[0];

  // ── Score global (igual que renderScore()) ──
  const score = useMemo(() => {
    let s = 0;
    if (stroop) {
      const clasif = clasificarStroop(
        stroop.efecto_stroop_ms,
        stroop.tasa_error_pct,
        stroop.aciertos_congruente,
        stroop.aciertos_incongruente,
      );
      s += clasif === "ÓPTIMO" ? 33 : clasif === "MODERADO" ? 22 : 11;
    }
    if (sart) {
      const t = sart.errores_comision + sart.errores_omision;
      s += t <= 2 ? 33 : t <= 5 ? 22 : 11;
    }
    if (nback)
      s += nback.pct_aciertos >= 75 ? 34 : nback.pct_aciertos >= 60 ? 23 : 12;
    return s;
  }, [stroop, sart, nback]);

  const scoreColor =
    score >= 80 ? COLORS.green : score >= 55 ? COLORS.amber : COLORS.red;

  // ── Badges ──
  const badgeStroop = stroop
    ? (() => {
        const clasif = clasificarStroop(
          stroop.efecto_stroop_ms,
          stroop.tasa_error_pct,
          stroop.aciertos_congruente,
          stroop.aciertos_incongruente,
        );
        return clasif === "ÓPTIMO"
          ? { label: "ÓPTIMO", tipo: "good" as const }
          : clasif === "MODERADO"
            ? { label: "MODERADO", tipo: "warn" as const }
            : { label: "BAJO", tipo: "bad" as const };
      })()
    : null;

  const badgeSart = sart
    ? (() => {
        const tot = sart.errores_comision + sart.errores_omision;
        return tot <= 2
          ? { label: "ÓPTIMO", tipo: "good" as const }
          : tot <= 5
            ? { label: "MODERADO", tipo: "warn" as const }
            : { label: "BAJO", tipo: "bad" as const };
      })()
    : null;

  const badgeNback = nback
    ? nback.pct_aciertos >= 75
      ? { label: "ÓPTIMO", tipo: "good" as const }
      : nback.pct_aciertos >= 60
        ? { label: "MODERADO", tipo: "warn" as const }
        : { label: "BAJO", tipo: "bad" as const }
    : null;

  // ── Interpretaciones (igual que renderInterpretaciones()) ──
  const interpStroop = stroop
    ? (() => {
        const ef = stroop.efecto_stroop_ms;
        const err = stroop.tasa_error_pct;
        const clasif = clasificarStroop(
          ef,
          err,
          stroop.aciertos_congruente,
          stroop.aciertos_incongruente,
        );
        if (err > 25)
          return `Tasa de error alta (${err}%). Los resultados de RT no son confiables como medida de control inhibitorio; probablemente hubo respuestas apresuradas o al azar.`;
        if (ef < 0)
          return `Patrón atípico: respondiste más rápido en los ensayos incongruentes que en los congruentes (efecto ${ef} ms). Esto no indica buen control inhibitorio, sino un resultado inusual que conviene repetir.`;
        if (clasif === "ÓPTIMO")
          return "Excelente control inhibitorio. Ignoras distractores con facilidad.";
        if (clasif === "MODERADO")
          return `Interferencia moderada (${ef} ms). Algo de dificultad para ignorar información irrelevante.`;
        return `Interferencia alta (${ef} ms). El cerebro tarda considerablemente más ante estímulos conflictivos.`;
      })()
    : "—";

  const interpSart = sart
    ? sart.errores_comision <= 2 && sart.rt_desviacion_ms < 60
      ? "Atención sostenida estable. Mantuviste el foco de forma consistente durante el test."
      : sart.errores_comision > 3 || sart.rt_desviacion_ms > 80
        ? `Dificultad para mantener foco prolongado. Alta variabilidad (±${sart.rt_desviacion_ms} ms) y ${sart.errores_comision} respuestas impulsivas.`
        : "Atención sostenida moderada. Algunos lapsos de concentración durante el test."
    : "—";

  const interpNback = nback
    ? nback.pct_aciertos >= 75
      ? "Memoria de trabajo dentro del rango esperado. Buen manejo de información simultánea."
      : nback.pct_aciertos >= 60
        ? `Memoria de trabajo moderada (${nback.pct_aciertos}%). Cierta dificultad para actualizar información en tiempo real.`
        : `Memoria de trabajo baja (${nback.pct_aciertos}%). El 2-back resultó exigente, lo cual se asocia con alta exposición a contenido de formato corto.`
    : "—";

  // Nombre de la dimensión con mayor oportunidad de mejora (igual que
  // la variable global dimension_mas_afectada de resultados.js), se
  // reutiliza tanto en la tarjeta de interpretación como en el prompt
  // y la caja destacada de la retroalimentación IA.
  const dimensionMasAfectada = useMemo(() => {
    if (!stroop || !sart || !nback) return null;
    const mapa: [string, number][] = [
      [
        "Atención selectiva (Stroop)",
        (() => {
          const clasif = clasificarStroop(  
            stroop.efecto_stroop_ms,
            stroop.tasa_error_pct,
            stroop.aciertos_congruente,
            stroop.aciertos_incongruente,
          );
          return clasif === "BAJO" ? 0 : clasif === "MODERADO" ? 1 : 2;
        })(),
      ],
      [
        "Atención sostenida (SART)",
        sart.errores_comision + sart.errores_omision > 5
          ? 0
          : sart.errores_comision + sart.errores_omision > 2
            ? 1
            : 2,
      ],
      [
        "Memoria de trabajo (N-Back)",
        nback.pct_aciertos < 60 ? 0 : nback.pct_aciertos < 75 ? 1 : 2,
      ],
    ];
    const peor = [...mapa].sort((a, b) => a[1] - b[1])[0];
    return peor[0];
  }, [stroop, sart, nback]);

  const interpPeor = dimensionMasAfectada
    ? `${dimensionMasAfectada} — presenta mayor oportunidad de mejora según los resultados obtenidos.`
    : "—";

  // ── Barras comparativas ──
  const maxRT = Math.max(
    stroop?.rt_incongruente_ms || 0,
    sart?.rt_promedio_ms || 0,
    nback?.rt_promedio_ms || 0,
    700,
  );

  // ── Retroalimentación IA (calca 1:1 generarRetro() de resultados.js) ──
  // Ahora se le pide a la IA un JSON estructurado {resumen,
  // explicacion_dimension, recomendaciones[]} en vez de texto libre,
  // para poder renderizar la caja de dimensión + tarjetas de
  // recomendación igual que en la web.
  async function generarRetro() {
    setIaEstado("cargando");
    setIaResumen("");
    setIaDimExpl("");
    setIaRecos([]);
    iaFade.setValue(0);

    const prompt = `Eres un psicólogo educativo de la Universidad Tecnológica de Durango. Un estudiante acaba de completar una evaluación cognitiva. Sus resultados son:

Test Stroop (atención selectiva): efecto de ${stroop?.efecto_stroop_ms ?? "—"} ms (esperado 120-150 ms), tasa de error ${stroop?.tasa_error_pct ?? "—"}%.
Test SART (atención sostenida): ${sart?.errores_comision ?? 0} comisiones, ${sart?.errores_omision ?? 0} omisiones, variabilidad ±${sart?.rt_desviacion_ms ?? "—"} ms.
Test N-Back 2-back (memoria de trabajo): ${nback?.pct_aciertos ?? "—"}% de aciertos (umbral esperado 75%).
Perfil: ${dispositivo?.horas_celular ?? "—"} horas de celular al día. App principal: ${appTop ?? "—"}.

La dimensión con mayor oportunidad de mejora, ya calculada a partir de los datos, es: "${dimensionMasAfectada || "no determinada"}". Da esa dimensión por correcta, no la vuelvas a evaluar tú.

Responde ÚNICAMENTE con un objeto JSON válido, sin texto adicional antes ni después, sin markdown ni backticks, con exactamente esta estructura:
{
  "resumen": "1 párrafo corto (3-4 líneas), lenguaje simple, sin números técnicos, explicando en general qué dicen los resultados",
  "explicacion_dimension": "1 párrafo corto (2-3 líneas) explicando por qué esa dimensión específica importa para el rendimiento académico diario",
  "recomendaciones": [
    {"titulo": "título de 3-5 palabras", "texto": "1-2 oraciones con una recomendación concreta y práctica"},
    {"titulo": "título de 3-5 palabras", "texto": "1-2 oraciones con otra recomendación concreta y práctica, distinta de la primera"}
  ]
}

Tono: empático, directo, motivador. Habla de tú. Sin diagnóstico clínico. Sin tecnicismos.`;

    try {
      const res = await fetch(API_ENDPOINTS.retroalimentacion, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      const texto: string = data.texto || "";

      let estructurado: RetroEstructurada;
      try {
        estructurado = parsearRespuestaIA(texto);
      } catch (parseErr) {
        // Fallback: si la IA no devolvió JSON válido, mostramos el
        // texto plano en el resumen (sin caja de dimensión ni recos).
        console.warn(
          "[SEMK] La IA no devolvió JSON válido, mostrando texto plano.",
          parseErr,
        );
        setIaResumen(texto || "No se pudo generar la retroalimentación.");
        setIaEstado("generada");
        Animated.timing(iaFade, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }).start();
        return;
      }

      setIaResumen(estructurado.resumen || "");
      setIaDimExpl(estructurado.explicacion_dimension || "");
      setIaRecos(estructurado.recomendaciones || []);
      setIaEstado("generada");
      Animated.timing(iaFade, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    } catch (err) {
      console.error("[SEMK] Error IA:", err);
      setIaResumen(
        "Error al conectar con la IA. Verifica tu conexión e intenta de nuevo.",
      );
      setIaEstado("error");
    }
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* ── Header + score ── */}
        <View style={styles.headerRow}>
          <Text style={styles.pageTitle}>RESULTADOS</Text>
          <View style={styles.puntajeBox}>
            <Text style={styles.puntajeLabel}>SCORE</Text>
            <Text style={[styles.puntajeValor, { color: scoreColor }]}>
              {score}
            </Text>
            <Text style={styles.puntajeSub}>/ 100</Text>
          </View>
        </View>

        {/* ── Usuario ── */}
        <Text style={styles.userName}>{nombreCompleto}</Text>
        <View style={styles.chipsRow}>
          {academico?.carrera ? <Chip label={academico.carrera} /> : null}
          {academico?.grado ? (
            <Chip label={`Grado ${academico.grado}`} />
          ) : null}
          {dispositivo?.horas_celular ? (
            <Chip
              label={`${dispositivo.horas_celular} hrs/día celular`}
              variant="violet"
            />
          ) : null}
          {appTop ? <Chip label={appTop} variant="green" /> : null}
          {dispositivo?.dispositivo ? (
            <Chip label={dispositivo.dispositivo} />
          ) : null}
        </View>

        <View style={styles.linea} />

        {/* ── Cards de cada test ── */}
        <View style={styles.cRes}>
          <View style={styles.resultCard}>
            <Text style={[styles.cardTitulo, { color: COLORS.cyan }]}>
              TEST STROOP
            </Text>
            {stroop ? (
              <>
                <MetricRow
                  label="RT congruente"
                  value={`${stroop.rt_congruente_ms} ms`}
                  tipo="g"
                />
                <MetricRow
                  label="RT incongruente"
                  value={`${stroop.rt_incongruente_ms} ms`}
                  tipo="y"
                />
                <MetricRow
                  label="Efecto Stroop"
                  value={`${stroop.efecto_stroop_ms} ms`}
                />
                <MetricRow
                  label="Tasa de error"
                  value={`${stroop.tasa_error_pct}%`}
                />
                {badgeStroop && (
                  <Badge label={badgeStroop.label} tipo={badgeStroop.tipo} />
                )}
              </>
            ) : (
              <Text style={styles.sinDatos}>—</Text>
            )}
          </View>

          <View style={styles.resultCard}>
            <Text style={[styles.cardTitulo, { color: COLORS.red }]}>
              TEST SART
            </Text>
            {sart ? (
              <>
                <MetricRow
                  label="Comisiones"
                  value={String(sart.errores_comision)}
                  tipo="r"
                />
                <MetricRow
                  label="Omisiones"
                  value={String(sart.errores_omision)}
                  tipo="y"
                />
                <MetricRow
                  label="RT promedio"
                  value={`${sart.rt_promedio_ms} ms`}
                  tipo="g"
                />
                <MetricRow
                  label="Variabilidad"
                  value={`±${sart.rt_desviacion_ms} ms`}
                />
                {badgeSart && (
                  <Badge label={badgeSart.label} tipo={badgeSart.tipo} />
                )}
              </>
            ) : (
              <Text style={styles.sinDatos}>—</Text>
            )}
          </View>

          <View style={styles.resultCard}>
            <Text style={[styles.cardTitulo, { color: COLORS.green }]}>
              TEST N-BACK
            </Text>
            {nback ? (
              <>
                <MetricRow
                  label="% aciertos"
                  value={`${nback.pct_aciertos}%`}
                />
                <MetricRow
                  label="RT promedio"
                  value={`${nback.rt_promedio_ms} ms`}
                  tipo="y"
                />
                <MetricRow
                  label="Omisiones"
                  value={String(nback.errores_omision)}
                  tipo="y"
                />
                <MetricRow
                  label="Falsos positivos"
                  value={String(nback.errores_comision)}
                />
                {badgeNback && (
                  <Badge label={badgeNback.label} tipo={badgeNback.tipo} />
                )}
              </>
            ) : (
              <Text style={styles.sinDatos}>—</Text>
            )}
          </View>
        </View>

        {/* ── Gráfica comparativa ── */}
        <View style={styles.graficaCard}>
          <Text style={styles.graficaTitulo}>
            TIEMPO DE REACCIÓN COMPARATIVO
          </Text>
          <BarraComparativa
            label="STROOP CONG."
            ms={stroop?.rt_congruente_ms || 0}
            maxMs={maxRT}
            color="rgba(56,189,248,0.6)"
          />
          <BarraComparativa
            label="STROOP INCONG."
            ms={stroop?.rt_incongruente_ms || 0}
            maxMs={maxRT}
            color="rgba(56,189,248,0.6)"
          />
          <BarraComparativa
            label="SART PROM."
            ms={sart?.rt_promedio_ms || 0}
            maxMs={maxRT}
            color="rgba(244,63,94,0.5)"
          />
          <BarraComparativa
            label="N-BACK PROM."
            ms={nback?.rt_promedio_ms || 0}
            maxMs={maxRT}
            color="rgba(244,63,94,0.5)"
          />
        </View>

        {/* ── Interpretación ── */}
        <Text style={styles.subtitulo}>INTERPRETACIÓN</Text>
        <View style={styles.interpGrid}>
          <View style={styles.interpCard}>
            <Text style={styles.interpLabel}>ATENCIÓN SELECTIVA</Text>
            <Text style={styles.interpVal}>{interpStroop}</Text>
          </View>
          <View style={styles.interpCard}>
            <Text style={styles.interpLabel}>ATENCIÓN SOSTENIDA</Text>
            <Text style={styles.interpVal}>{interpSart}</Text>
          </View>
          <View style={styles.interpCard}>
            <Text style={styles.interpLabel}>MEMORIA DE TRABAJO</Text>
            <Text style={styles.interpVal}>{interpNback}</Text>
          </View>
          <View style={styles.interpCard}>
            <Text style={styles.interpLabel}>MÁS AFECTADA</Text>
            <Text style={styles.interpVal}>{interpPeor}</Text>
          </View>
        </View>

        {/* ── Retroalimentación IA ── */}
        <Text style={styles.subtitulo}>RETROALIMENTACIÓN IA</Text>
        <View style={styles.iaCard}>
          <View style={styles.iaHeader}>
            <View style={styles.iaIcon}>
              <Text style={{ color: COLORS.green, fontSize: 18 }}>⬡</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.iaTitulo}>ANÁLISIS PERSONALIZADO</Text>
              <Text style={styles.iaSubtitulo}>
                Generado con base en tu perfil cognitivo y hábitos de uso
                digital
              </Text>
            </View>
          </View>

          <Text
            style={[styles.iaBody, iaEstado === "idle" && styles.iaBodyMuted]}
          >
            {iaEstado === "idle"
              ? "Pulsa el botón para recibir tu retroalimentación."
              : iaEstado === "cargando"
                ? "Procesando tu perfil cognitivo…"
                : iaResumen}
          </Text>

          {/* ── Caja de dimensión más afectada (aparece cuando la IA responde con JSON estructurado) ── */}
          {iaEstado === "generada" && iaDimExpl ? (
            <Animated.View style={[styles.iaDimensionBox, { opacity: iaFade }]}>
              <View style={styles.iaDimensionIcon}>
                <MaterialCommunityIcons
                  name={iconoDimension(dimensionMasAfectada)}
                  size={20}
                  color={COLORS.violet}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.iaDimensionLabel}>
                  DIMENSIÓN CON MAYOR OPORTUNIDAD DE MEJORA
                </Text>
                <Text style={styles.iaDimensionNombre}>
                  {dimensionMasAfectada}
                </Text>
                <Text style={styles.iaDimensionExpl}>{iaDimExpl}</Text>
              </View>
            </Animated.View>
          ) : null}

          {/* ── Tarjetas de recomendaciones ── */}
          {iaEstado === "generada" && iaRecos.length > 0 ? (
            <Animated.View style={[styles.iaRecoGrid, { opacity: iaFade }]}>
              {iaRecos.map((r, idx) => (
                <View key={idx} style={styles.iaRecoCard}>
                  <View style={styles.iaRecoNum}>
                    <Text style={styles.iaRecoNumText}>{idx + 1}</Text>
                  </View>
                  <Text style={styles.iaRecoTitulo}>{r.titulo}</Text>
                  <Text style={styles.iaRecoTexto}>{r.texto}</Text>
                </View>
              ))}
            </Animated.View>
          ) : null}

          <Pressable
            style={[
              styles.iaBtn,
              iaEstado === "cargando" && styles.iaBtnDisabled,
            ]}
            onPress={generarRetro}
            disabled={iaEstado === "cargando"}
          >
            <Text style={styles.iaBtnText}>
              {iaEstado === "cargando"
                ? "[ ANALIZANDO... ]"
                : iaEstado === "generada"
                  ? "[ REGENERAR ]"
                  : iaEstado === "error"
                    ? "[ INTENTAR DE NUEVO ]"
                    : "[ GENERAR RETROALIMENTACIÓN ]"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.privacyNote}>
          <Text style={styles.privacyText}>
            DATOS USADOS EXCLUSIVAMENTE CON FINES DE INVESTIGACIÓN ACADÉMICA ·
            UTD 2026
          </Text>
        </View>

        <BtnVolver />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  scrollContent: { padding: 18, paddingTop: 50, paddingBottom: 60 },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cyan,
    paddingBottom: 14,
    marginBottom: 12,
  },
  pageTitle: {
    fontFamily: "VT323",
    color: COLORS.cyan,
    fontSize: 44,
    letterSpacing: 1,
  },
  puntajeBox: {
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.cyan,
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  puntajeLabel: {
    fontFamily: "VT323",
    fontSize: 11,
    color: COLORS.dim,
    letterSpacing: 2,
  },
  puntajeValor: { fontFamily: "VT323", fontSize: 34, lineHeight: 36 },
  puntajeSub: { fontFamily: "VT323", fontSize: 11, color: COLORS.dim },

  userName: {
    fontFamily: "VT323",
    fontSize: 20,
    color: COLORS.text,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    borderWidth: 1,
    borderColor: COLORS.dim,
    borderRadius: 2,
    paddingVertical: 3,
    paddingHorizontal: 10,
  },
  chipViolet: {
    borderColor: COLORS.cyan,
    backgroundColor: "rgba(56,189,248,0.08)",
  },
  chipGreen: {
    borderColor: COLORS.pink,
    backgroundColor: "rgba(244,63,94,0.08)",
  },
  chipText: {
    fontFamily: "VT323",
    fontSize: 13,
    color: COLORS.dim,
    letterSpacing: 1,
  },

  linea: {
    height: 1,
    backgroundColor: COLORS.cyan,
    marginBottom: 18,
    opacity: 0.5,
  },

  cRes: { gap: 12, marginBottom: 20 },
  resultCard: {
    backgroundColor: "rgba(15,23,42,0.6)",
    borderWidth: 1,
    borderColor: COLORS.dim,
    borderRadius: 4,
    padding: 14,
    gap: 6,
  },
  cardTitulo: {
    fontFamily: "VT323",
    fontSize: 20,
    letterSpacing: 1,
    marginBottom: 4,
  },
  sinDatos: { color: COLORS.dim, fontFamily: "VT323" },

  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.04)",
  },
  mk: { fontFamily: "VT323", color: COLORS.dim, fontSize: 15 },
  mv: { fontFamily: "VT323", fontSize: 15, fontWeight: "600" },

  badge: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 2,
    paddingVertical: 2,
    paddingHorizontal: 10,
    marginTop: 4,
  },
  badgeText: { fontFamily: "VT323", fontSize: 12, letterSpacing: 2 },

  graficaCard: {
    backgroundColor: "rgba(15,23,42,0.6)",
    borderWidth: 1,
    borderColor: COLORS.dim,
    borderRadius: 4,
    padding: 16,
    marginBottom: 20,
  },
  graficaTitulo: {
    fontFamily: "VT323",
    fontSize: 15,
    letterSpacing: 2,
    color: COLORS.text,
    marginBottom: 14,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  barLabel: { fontFamily: "VT323", fontSize: 12, color: COLORS.dim, width: 90 },
  barBg: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 2,
    height: 22,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  barFill: {
    height: "100%",
    borderRadius: 2,
    justifyContent: "center",
    alignItems: "flex-end",
    paddingRight: 6,
  },
  barFillText: { fontFamily: "VT323", fontSize: 12, color: "#a8e6f8" },

  subtitulo: {
    fontFamily: "VT323",
    fontSize: 15,
    letterSpacing: 3,
    color: COLORS.cyan,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.cyan,
    paddingLeft: 10,
    marginBottom: 10,
    marginTop: 6,
  },
  interpGrid: { gap: 10, marginBottom: 20 },
  interpCard: {
    backgroundColor: "rgba(15,23,42,0.6)",
    borderWidth: 1,
    borderColor: COLORS.dim,
    borderRadius: 4,
    padding: 14,
  },
  interpLabel: {
    fontFamily: "VT323",
    fontSize: 16,
    color: COLORS.violet,
    letterSpacing: 1,
    marginBottom: 4,
  },
  interpVal: {
    fontFamily: "VT323",
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 20,
  },

  iaCard: {
    backgroundColor: "rgba(15,23,42,0.6)",
    borderWidth: 1,
    borderColor: COLORS.green,
    borderRadius: 4,
    padding: 18,
    marginBottom: 20,
  },
  iaHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  iaIcon: {
    width: 36,
    height: 36,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.green,
    backgroundColor: "rgba(0,230,118,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  iaTitulo: {
    fontFamily: "VT323",
    fontSize: 16,
    color: COLORS.green,
    letterSpacing: 1,
  },
  iaSubtitulo: { fontFamily: "VT323", fontSize: 12, color: COLORS.dim },
  iaBody: {
    fontFamily: "VT323",
    fontSize: 15,
    color: COLORS.text,
    lineHeight: 22,
    borderLeftWidth: 2,
    borderLeftColor: "rgba(0,230,118,0.3)",
    paddingLeft: 12,
    marginBottom: 14,
  },
  iaBodyMuted: {
    color: COLORS.dim,
    fontStyle: "italic",
    borderLeftColor: COLORS.dim,
  },
  iaBtn: {
    borderWidth: 1,
    borderColor: COLORS.green,
    borderRadius: 4,
    paddingVertical: 10,
    alignItems: "center",
  },
  iaBtnDisabled: { opacity: 0.5 },
  iaBtnText: {
    fontFamily: "VT323",
    color: COLORS.green,
    fontSize: 15,
    letterSpacing: 2,
  },

  iaDimensionBox: {
    flexDirection: "row",
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.violet,
    borderRadius: 6,
    backgroundColor: "rgba(123,47,255,0.08)",
    padding: 14,
    marginBottom: 16,
  },
  iaDimensionIcon: {
    width: 36,
    height: 36,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.violet,
    backgroundColor: "rgba(123,47,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  iaDimensionLabel: {
    fontFamily: "VT323",
    fontSize: 11,
    color: COLORS.dim,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  iaDimensionNombre: {
    fontFamily: "VT323",
    fontSize: 18,
    color: COLORS.violet,
    marginBottom: 6,
  },
  iaDimensionExpl: {
    fontFamily: "VT323",
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 19,
  },

  iaRecoGrid: {
    gap: 10,
    marginBottom: 16,
  },
  iaRecoCard: {
    borderWidth: 1,
    borderColor: COLORS.green,
    borderRadius: 6,
    backgroundColor: "rgba(0,230,118,0.05)",
    padding: 14,
  },
  iaRecoNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.green,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  iaRecoNumText: {
    fontFamily: "VT323",
    fontSize: 13,
    color: "#0F172A",
    fontWeight: "bold",
  },
  iaRecoTitulo: {
    fontFamily: "VT323",
    fontSize: 16,
    color: COLORS.green,
    marginBottom: 4,
  },
  iaRecoTexto: {
    fontFamily: "VT323",
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 19,
  },

  privacyNote: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    borderRadius: 4,
    padding: 12,
  },
  privacyText: {
    fontFamily: "VT323",
    fontSize: 11,
    color: COLORS.dim,
    textAlign: "center",
    letterSpacing: 1,
    lineHeight: 18,
  },
});

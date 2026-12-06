import { useCallback, useEffect, useRef, useState } from "react"
import {
  Car,
  ChevronDown,
  Lock,
  MousePointer2,
  SlidersHorizontal,
  Sparkles,
  Layers,
} from "lucide-react"
import "../../styles/background-settings.css"
import { useBackgroundSettings } from "../../contexts/BackgroundSettingsContext"

export function BackgroundSettingsPanel() {
  const { settings, effective, setMode, setFlag } = useBackgroundSettings()

  const eff = effective(false)
  const staticMode = settings.mode === "static"
  const reducedMode = eff.mode === "reduced"

  // panelOpen adalah state LOKAL — tidak disimpan ke context atau localStorage,
  // jadi panel selalu tertutup setelah muat ulang / pindah rute, dan hanya
  // terbuka karena aku mengklik tombol.
  const [panelOpen, setPanelOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  const toggleRadio = useCallback(
    (mode: "dynamic" | "static") => {
      if (settings.mode === mode) return
      setMode(mode)
    },
    [settings.mode, setMode]
  )

  const toggleFlag = useCallback(
    (flag: "car" | "motion" | "parallax") => {
      setFlag(flag)
    },
    [setFlag]
  )

  // Tutup panel dengan Escape.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && panelOpen) {
        setPanelOpen(false)
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [panelOpen])

  // Tutup panel saat klik di luar area tombol + panel.
  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      if (!panelOpen) return
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        const toggle = document.querySelector(".bgset-toggle")
        if (!toggle || !toggle.contains(event.target as Node)) {
          setPanelOpen(false)
        }
      }
    }
    document.addEventListener("mousedown", onMouseDown)
    return () => document.removeEventListener("mousedown", onMouseDown)
  }, [panelOpen])

  const labelFor = (flag: "car" | "motion" | "parallax"): string => {
    if (flag === "car") return "Mobil lewat"
    if (flag === "motion") return "Animasi latar"
    return "Ikuti kursor"
  }

  const hintFor = (flag: "car" | "motion" | "parallax"): string => {
    if (flag === "car") return "Hanya di latar UNISKA"
    if (flag === "motion") return "Awan, bendera, pohon, burung, CCTV"
    return "Latar bergeser mengikuti mouse"
  }

  return (
    <div className="bgset">
      <button
        type="button"
        onClick={() => setPanelOpen(!panelOpen)}
        aria-expanded={panelOpen}
        aria-controls="bgset-panel"
        className="bgset-toggle nav-link group flex items-center gap-3 rounded-xl border py-2.5 pl-3 pr-3 text-sm font-medium"
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        <span className="flex-1 truncate text-left">Tampilan Latar</span>
        <span
          id="bgset-chip"
          className="bgset-chip"
          data-mode={reducedMode ? "static" : settings.mode}
        >
          {reducedMode
            ? "Dikurangi"
            : settings.mode === "static"
              ? "Statis"
              : "Dinamis"}
        </span>
        <span
          id="bgset-chevron"
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${
            panelOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        >
          <ChevronDown size={16} />
        </span>
      </button>

      <div
        id="bgset-panel"
        ref={panelRef}
        className="bgset-panel glass-card"
        hidden={!panelOpen}
        role="group"
        aria-label="Pengaturan latar dashboard"
      >
        <div className="bgset-seg" role="radiogroup" aria-label="Mode latar">
          <button
            type="button"
            role="radio"
            data-mode="dynamic"
            aria-checked={settings.mode === "dynamic" ? "true" : "false"}
            onClick={() => toggleRadio("dynamic")}
          >
            <Sparkles size={16} aria-hidden="true" />
            <span>Dinamis</span>
          </button>
          <button
            type="button"
            role="radio"
            data-mode="static"
            aria-checked={settings.mode === "static" ? "true" : "false"}
            onClick={() => toggleRadio("static")}
          >
            <Layers size={16} aria-hidden="true" />
            <span>Statis</span>
          </button>
        </div>

        <p className="bgset-hint">
          Dinamis: latar bergerak. Statis: gambar diam, paling ringan untuk
          alur kerja.
        </p>

        {(["car", "motion", "parallax"] as const).map((flag) => (
          <div
            key={flag}
            className="bgset-row"
            aria-disabled={staticMode ? "true" : undefined}
          >
            <span className="bgset-ico">
              {flag === "car" ? (
                <Car size={16} aria-hidden="true" />
              ) : flag === "motion" ? (
                <Sparkles size={16} aria-hidden="true" />
              ) : (
                <MousePointer2 size={16} aria-hidden="true" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <b>{labelFor(flag as "car" | "motion" | "parallax")}</b>
              <small>{hintFor(flag as "car" | "motion" | "parallax")}</small>
            </span>
            <button
              type="button"
              role="switch"
              data-flag={flag}
              aria-label={labelFor(flag as "car" | "motion" | "parallax")}
              aria-checked={settings[flag] ? "true" : "false"}
              disabled={staticMode}
              onClick={() => toggleFlag(flag as "car" | "motion" | "parallax")}
              className="bgset-switch"
            />
          </div>
        ))}

        {reducedMode && (
          <p className="bgset-hint">
            Perangkat Anda meminta gerak dikurangi, jadi semua latar diam.
          </p>
        )}

        <div className="bgset-lock">
          <Lock size={16} aria-hidden="true" />
          <p className="bgset-hint">
            Berlaku untuk halaman dashboard. Landing, Login, Register, dan 404
            selalu dinamis.
          </p>
        </div>
      </div>
    </div>
  )
}

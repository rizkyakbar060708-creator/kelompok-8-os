import { useState } from "react"
import { createPortal } from "react-dom"
import {
  Car,
  Droplet,
  Lock,
  Layers,
  MousePointer2,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react"

import "../../styles/background-settings.css"
import Modal from "./Modal"
import { useBackgroundSettings } from "../../contexts/BackgroundSettingsContext"

type PresetName = "hemat" | "standar" | "tinggi" | "ultra"

const PRESETS: readonly {
  name: PresetName
  label: string
  note: string
  pips: number
}[] = [
  { name: "hemat", label: "Hemat", note: "Paling ringan", pips: 1 },
  { name: "standar", label: "Standar", note: "Bawaan", pips: 2 },
  { name: "tinggi", label: "Tinggi", note: "Latar bergerak", pips: 3 },
  { name: "ultra", label: "Ultra", note: "Semua efek", pips: 4 },
]

export function SettingsMenu() {
  const {
    settings,
    effective,
    setMode,
    setFlag,
    setSaver,
    level,
    applyPreset,
    reset,
  } = useBackgroundSettings()

  const eff = effective(false)
  const staticMode = settings.mode === "static"
  const reducedMode = eff.mode === "reduced"
  const blurOn = !settings.saver
  const currentLevel = level()

  const [open, setOpen] = useState(false)

  const isPresetActive = (name: PresetName) => currentLevel === name

  return (
    <div className="pref">
      {/* SATU-SATUNAHA baris tambahan di sidebar: "Pengaturan" yang buka dialog. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="pref-modal"
        className="pref-btn nav-link group flex items-center gap-3 rounded-xl border py-2.5 pl-3 pr-3 text-sm font-medium"
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        <span className="flex-1 truncate text-left">Pengaturan</span>
        <span
          id="pref-chip"
          className="pref-chip"
          data-level={currentLevel}
        >
          {currentLevel === "kustom" ? "Custom" : currentLevel.charAt(0).toUpperCase() + currentLevel.slice(1)}
        </span>
      </button>

      {/* Dialog buka/tutup tidak disimpan: selalu tertutup saat dimuat, buka hanya lewat klik di atas.
          Render lewat portal ke document.body agar position: fixed di .modal-overlay tidak terkurung
          oleh <aside> yang punya CSS transform. Tombol "Pengaturan" tetap di sidebar. */}
      {createPortal(
        <Modal open={open} onClose={() => setOpen(false)} title="Pengaturan">
          <section>
            <p className="pref-sec">Kualitas grafik</p>
            <div
              className="pref-presets"
              role="radiogroup"
              aria-label="Kualitas grafik"
            >
              {PRESETS.map(({ name, label, note, pips }) => (
                <button
                  key={name}
                  type="button"
                  role="radio"
                  data-preset={name}
                  aria-checked={isPresetActive(name) ? "true" : "false"}
                  onClick={() => applyPreset(name)}
                  className="pref-preset"
                >
                  <b>{label}</b>
                  <span className="pref-pips" aria-hidden="true">
                    {[1, 2, 3, 4].map((i) => (
                      <i key={i} className={i <= pips ? "on" : ""} />
                    ))}
                  </span>
                  <small>{note}</small>
                </button>
              ))}
              {/* Kartu Custom ke-5: lebar penuh, bagian dari radiogroup yang sama. */}
              <button
                type="button"
                role="radio"
                data-preset="custom"
                aria-checked={currentLevel === "kustom" ? "true" : "false"}
                onClick={() => applyPreset("kustom")}
                className="pref-custom"
              >
                <span className="pref-custom-ico">
                  <SlidersHorizontal size={16} aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0">
                  <b>Custom</b>
                  <small>
                    Atur sendiri di bagian Detail. Pilihanmu disimpan dan bisa
                    dipilih lagi.
                  </small>
                </div>
              </button>
            </div>
            <p
              id="pref-note"
              className="bgset-hint"
              style={{ marginTop: 0.5 }}
              aria-live="polite"
            >
              {currentLevel === "kustom"
                ? "Pilihanmu sendiri. Ubah di bagian Detail; disimpan dan bisa dipilih lagi kapan saja."
                : PRESETS.find((p) => p.name === currentLevel)?.note ?? ""}
            </p>
          </section>

          <section className="space-y-2.5">
            <p className="pref-sec">Detail</p>
            <div className="bgset-seg" role="radiogroup" aria-label="Mode latar">
              <button
                type="button"
                role="radio"
                data-mode="dynamic"
                aria-checked={settings.mode === "dynamic" ? "true" : "false"}
                onClick={() => setMode("dynamic")}
              >
                <Sparkles size={16} aria-hidden="true" />
                <span>Dinamis</span>
              </button>
              <button
                type="button"
                role="radio"
                data-mode="static"
                aria-checked={settings.mode === "static" ? "true" : "false"}
                onClick={() => setMode("static")}
              >
                <Layers size={16} aria-hidden="true" />
                <span>Statis</span>
              </button>
            </div>

            {["car", "motion", "parallax"].map((flag) => {
              const isCar = flag === "car"
              const isMotion = flag === "motion"
              return (
                <div
                  key={flag}
                  className="bgset-row"
                  aria-disabled={staticMode ? "true" : undefined}
                >
                  <span className="bgset-ico">
                    {isCar ? (
                      <Car size={16} aria-hidden="true" />
                    ) : isMotion ? (
                      <Sparkles size={16} aria-hidden="true" />
                    ) : (
                      <MousePointer2 size={16} aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b>
                      {isCar ? "Mobil lewat" : isMotion ? "Animasi latar" : "Ikuti kursor"}
                    </b>
                    <small>
                      {isCar
                        ? "Hanya di latar UNISKA"
                        : isMotion
                          ? "Awan, bendera, pohon, burung, CCTV"
                          : "Latar bergeser mengikuti mouse"}
                    </small>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    data-flag={flag}
                    aria-label={
                      isCar
                        ? "Mobil lewat"
                        : isMotion
                          ? "Animasi latar"
                          : "Ikuti kursor"
                    }
                    aria-checked={
                      settings[flag as "car" | "motion" | "parallax"]
                        ? "true"
                        : "false"
                    }
                    disabled={staticMode}
                    onClick={() => setFlag(flag as "car" | "motion" | "parallax")}
                    className="bgset-switch"
                  />
                </div>
              )
            })}

            <div className="bgset-row">
              <span className="bgset-ico">
                <Droplet size={16} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <b>Efek kaca (blur)</b>
                <small>Matikan agar scroll lebih ringan</small>
              </span>
              <button
                type="button"
                role="switch"
                aria-label="Efek kaca (blur)"
                aria-checked={blurOn ? "true" : "false"}
                onClick={() => setSaver(!blurOn)}
                className="bgset-switch"
              />
            </div>
          </section>

          {reducedMode && (
            <p id="bgset-reduced" className="bgset-hint">
              Perangkat Anda meminta gerak dikurangi, jadi semua latar diam.
            </p>
          )}
          <div className="bgset-lock">
            <Lock size={16} aria-hidden="true" />
            <p className="bgset-hint">
              Berlaku untuk halaman dashboard. Landing, Login, Register, dan 404
              selalu dinamis dan tidak terpengaruh.
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-900/[0.06] pt-4">
            <button
              type="button"
              onClick={() => reset()}
              className="btn-secondary px-3.5 py-2 text-sm"
            >
              Atur ulang ke Standar
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn-primary px-4 py-2 text-sm"
            >
              Selesai
            </button>
          </div>
        </Modal>,
        document.body,
      )}
    </div>
  )
}

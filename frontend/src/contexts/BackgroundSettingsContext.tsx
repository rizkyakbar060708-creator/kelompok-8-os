import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"

export type BackgroundMode = "dynamic" | "static"
export type BackgroundFlag = "car" | "motion" | "parallax"

export interface BackgroundSettings {
  mode: BackgroundMode
  car: boolean
  motion: boolean
  parallax: boolean
  saver: boolean
}

export interface EffectiveBackground {
  mode: BackgroundMode | "reduced"
  car: "on" | "off"
  motion: "on" | "off"
  parallax: "on" | "off"
  locked: boolean
}

export interface BackgroundSettingsContextType {
  settings: BackgroundSettings
  reduced: boolean
  effective: (isPublic: boolean) => EffectiveBackground
  setMode: (mode: BackgroundMode) => void
  setFlag: (flag: BackgroundFlag) => void
  setSaver: (value: boolean) => void
  level: () => "hemat" | "standar" | "tinggi" | "ultra" | "kustom"
  applyPreset: (name: "hemat" | "standar" | "tinggi" | "ultra" | "kustom") => void
  reset: () => void
}

const STORAGE_KEY = "campuscare.bg.v1"

const DEFAULTS: BackgroundSettings = {
  mode: "static",
  car: true,
  motion: true,
  parallax: true,
  saver: false,
}

const BackgroundSettingsContext =
  createContext<BackgroundSettingsContextType | null>(null)

export function BackgroundSettingsProvider({
  children,
}: {
  children: ReactNode
}) {
  // Inisialisasi dari localStorage (dan matchMedia) secara malas pada render
  // pertama, sehingga tidak ada setState sinkron di dalam effect.
  const [settings, setSettings] = useState<BackgroundSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<BackgroundSettings>
        return { ...DEFAULTS, ...parsed }
      }
    } catch {
      // biarkan default
    }
    return DEFAULTS
  })

  const [reduced, setReduced] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )

  // Langganan perubahan preferensi sistem (handler dipanggil asinkron, bukan
  // sinkron di badan effect, jadi aman).
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const handler = () => setReduced(mq.matches)
    mq.addEventListener("change", handler)
    return () => mq.removeEventListener("change", handler)
  }, [])

  // Nilai EFEKTIF per halaman — satu-satunya sumber kebenaran, mirrors
  // effective() dari spec-js prototipe.
  const effective = useCallback(
    (isPublic: boolean): EffectiveBackground => {
      if (reduced) {
        return { mode: "reduced", car: "off", motion: "off", parallax: "off", locked: false }
      }
      if (isPublic) {
        return { mode: "dynamic", car: "on", motion: "on", parallax: "on", locked: true }
      }
      if (settings.mode === "static") {
        return { mode: "static", car: "off", motion: "off", parallax: "off", locked: false }
      }
      return {
        mode: "dynamic",
        car: settings.car ? "on" : "off",
        motion: settings.motion ? "on" : "off",
        parallax: settings.parallax ? "on" : "off",
        locked: false,
      }
    },
    [reduced, settings]
  )

  const level = useCallback((): "hemat" | "standar" | "tinggi" | "ultra" | "kustom" => {
    if (settings.mode === "static") return settings.saver ? "hemat" : "standar"
    if (!settings.saver && settings.car && settings.motion && settings.parallax) return "ultra"
    if (!settings.saver && settings.car && settings.motion && !settings.parallax) return "tinggi"
    return "kustom"
  }, [settings])

  const persist = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      // biarkan gagal tanpa mematikan UI
    }
  }, [settings])

  const applyPreset = useCallback(
    (name: "hemat" | "standar" | "tinggi" | "ultra" | "kustom") => {
      setSettings((prev) => {
        let next: BackgroundSettings
        switch (name) {
          case "hemat":
            next = { ...prev, mode: "static", car: false, motion: false, parallax: false, saver: true }
            break
          case "standar":
            next = { ...prev, mode: "static", car: false, motion: false, parallax: false, saver: false }
            break
          case "tinggi":
            next = { ...prev, mode: "dynamic", car: true, motion: true, parallax: false, saver: false }
            break
          case "ultra":
            next = { ...prev, mode: "dynamic", car: true, motion: true, parallax: true, saver: false }
            break
          case "kustom":
            next = prev
            break
        }
        persist()
        return next
      })
    },
    [persist]
  )

  const reset = useCallback(() => {
    setSettings(() => {
      const next = { ...DEFAULTS }
      persist()
      return next
    })
  }, [persist])

  const setMode = useCallback(
    (mode: BackgroundMode) => {
      setSettings((prev) => {
        const next = { ...prev, mode }
        persist()
        return next
      })
    },
    [persist]
  )

  const setFlag = useCallback(
    (flag: BackgroundFlag) => {
      setSettings((prev) => {
        const next = { ...prev, [flag]: !prev[flag] }
        persist()
        return next
      })
    },
    [persist]
  )

  const setSaver = useCallback(
    (value: boolean) => {
      setSettings((prev) => {
        const next = { ...prev, saver: value }
        persist()
        return next
      })
    },
    [persist]
  )

  const value: BackgroundSettingsContextType = {
    settings,
    reduced,
    effective,
    setMode,
    setFlag,
    setSaver,
    level,
    applyPreset,
    reset,
  }

  return (
    <BackgroundSettingsContext.Provider value={value}>
      {children}
    </BackgroundSettingsContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBackgroundSettings(): BackgroundSettingsContextType {
  const context = useContext(BackgroundSettingsContext)
  if (!context) {
    throw new Error(
      "useBackgroundSettings must be used inside BackgroundSettingsProvider",
    )
  }
  return context
}

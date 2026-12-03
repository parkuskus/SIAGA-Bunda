import { lazy, Suspense, useCallback, useEffect, useState } from "react"
import BottomNav from "@/shared/components/layout/BottomNav"
import BirthDialog from "@/shared/components/layout/BirthDialog"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { supabase } from "@/data/supabase"
import { hasVerifiedMfaToken } from "@/features/onboarding/authFlow"
import { db } from "@/data/db"
import { syncBbl } from "@/data/sync"
import { getCurrentUserId } from "@/data/currentUser"
import SyncStatusNotice from "@/features/sync/SyncStatusNotice"
import type { ResultEducationTopic } from "@/features/edukasi/resultTopics"
import WelcomeWalkthrough from "@/features/onboarding/WelcomeWalkthrough"
import { markWalkthroughSeen, shouldShowWalkthrough } from "@/features/onboarding/walkthroughState"

const BerandaPage = lazy(() => import("@/features/beranda/BerandaPage"))
const SkriningPage = lazy(() => import("@/features/skrining/SkriningPage"))
const EdukasiPage = lazy(() => import("@/features/edukasi/EdukasiPage"))
const PengingatPage = lazy(() => import("@/features/tracker/PengingatPage"))
const ProfilPage = lazy(() => import("@/features/profil/ProfilPage"))
const ChatbotPage = lazy(() => import("@/features/chatbot/ChatbotPage"))
const SplashScreen = lazy(() => import("@/features/onboarding/SplashScreen"))
const RegisterScreen = lazy(() => import("@/features/onboarding/RegisterScreen"))
const LoginScreen = lazy(() => import("@/features/onboarding/LoginScreen"))
const PasswordResetScreen = lazy(() => import("@/features/onboarding/PasswordResetScreen"))

type Tab = "beranda" | "skrining" | "edukasi" | "tracker" | "profil"
type Onboarding = "splash" | "register" | "login" | "reset-password" | "app"

export default function App() {
  const [tab, setTab] = useState<Tab>(() => new URLSearchParams(window.location.search).get("tab") === "tracker" ? "tracker" : "beranda")
  const [isPostpartum, setIsPostpartum] = useState(() => {
    try { return localStorage.getItem("siaga_isPostpartum") === "true" } catch { return false }
  })
  const [showBirth, setShowBirth] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const [openMentalFromEdu, setOpenMentalFromEdu] = useState(false)
  const [educationTopic, setEducationTopic] = useState<ResultEducationTopic | null>(null)
  const [educationScreen, setEducationScreen] = useState<"janin" | null>(null)
  const [onboarding, setOnboarding] = useState<Onboarding>("splash")
  const [walkthroughUserId, setWalkthroughUserId] = useState<string | null>(null)
  const [walkthroughOpen, setWalkthroughOpen] = useState(false)
  const [showBottomNav, setShowBottomNav] = useState(true)

  const enterApp = useCallback(() => {
    try { localStorage.removeItem("siaga_logged_out") } catch { /* Lanjutkan masuk bila storage browser dibatasi. */ }
    try { setIsPostpartum(localStorage.getItem("siaga_isPostpartum") === "true") } catch { /* Gunakan nilai awal bila storage browser dibatasi. */ }
    setOnboarding("app")
  }, [])
  const leaveApp = useCallback((next: Exclude<Onboarding, "app">) => {
    setWalkthroughUserId(null)
    setWalkthroughOpen(false)
    setOnboarding(next)
  }, [])
  const consumeMentalDeepLink = useCallback(() => setOpenMentalFromEdu(false), [])
  const openEducationTopic = useCallback((topic: ResultEducationTopic) => {
    setEducationTopic(topic)
    setTab("edukasi")
  }, [])
  const consumeEducationTopic = useCallback(() => setEducationTopic(null), [])
  const openFetalEducation = useCallback(() => {
    setEducationScreen("janin")
    setTab("edukasi")
  }, [])
  const consumeEducationScreen = useCallback(() => setEducationScreen(null), [])

  useEffect(() => {
    let active = true
    if (onboarding === "app") {
      void getCurrentUserId().then((userId) => {
        if (!active) return
        setWalkthroughUserId(userId)
        try {
          setWalkthroughOpen(shouldShowWalkthrough(userId, localStorage))
        } catch {
          setWalkthroughOpen(true)
        }
      })
    }
    return () => { active = false }
  }, [onboarding])

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        leaveApp("reset-password")
        return
      }
      if ((event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") && session?.user) {
        if (event === "INITIAL_SESSION" && new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery") {
          leaveApp("reset-password")
          return
        }
        if (!hasVerifiedMfaToken(session.access_token)) {
          try { localStorage.setItem("siaga_logged_out", "true") } catch { /* RLS tetap menolak sesi tanpa MFA. */ }
          leaveApp("splash")
          queueMicrotask(() => { void supabase.auth.signOut({ scope: "local" }) })
          return
        }
        try {
          if (localStorage.getItem("siaga_demo_user_id") !== "demo-dummy") {
            localStorage.removeItem("siaga_logged_out")
            localStorage.setItem("siaga_active_user_id", session.user.id)
          }
        } catch { /* Sesi Auth tetap dapat dibuka tanpa localStorage. */ }
        setOnboarding("app")
      }
      if (event === "SIGNED_OUT") {
        try { localStorage.setItem("siaga_logged_out", "true") } catch { /* Auth tetap keluar meski penanda lokal gagal. */ }
        leaveApp("splash")
      }
    })
    return () => subscription.unsubscribe()
  }, [leaveApp])

  // persist isPostpartum & cek 42 hari nifas selesai → buka kunci hamil lagi
  useEffect(() => {
    try { localStorage.setItem("siaga_isPostpartum", String(isPostpartum)) } catch { /* Status tetap hidup di state aplikasi. */ }
  }, [isPostpartum])

  useEffect(() => {
    // jika nifas sudah lewat 42 hari, otomatis izinkan kembali ke hamil (tapi jangan paksa, biarkan user tap Kembali)
    try {
      const bd = localStorage.getItem("siaga_birth_date")
      if (isPostpartum && bd) {
        const diff = Math.floor((Date.now() - new Date(bd).getTime()) / 86400000)
        if (diff > 42) {
          // biarkan tetap postpartum sampai user konfirmasi, tapi Skrining akan unlock hamil
        }
      }
    } catch { /* Profil lokal bisa tidak tersedia pada mode privat. */ }
  }, [isPostpartum])

  const uk = 28
  const progress = 70
  const countdown = 82
  const hplLabel = "19 Nov 2026"

  if (onboarding === "splash") {
    return (
      <Suspense fallback={null}>
        <SplashScreen
          onAutoMasuk={enterApp}
          onDaftar={() => leaveApp("register")}
          onMasuk={() => leaveApp("login")}
        />
      </Suspense>
    )
  }
  if (onboarding === "register") {
    return <Suspense fallback={null}><RegisterScreen onBack={() => leaveApp("splash")} onSuccess={enterApp} onToLogin={() => leaveApp("login")} /></Suspense>
  }
  if (onboarding === "login") {
    return <Suspense fallback={null}><LoginScreen onBack={() => leaveApp("splash")} onSuccess={enterApp} onPasswordRecovery={() => leaveApp("reset-password")} onToRegister={() => leaveApp("register")} /></Suspense>
  }
  if (onboarding === "reset-password") {
    return <Suspense fallback={null}><PasswordResetScreen onBack={() => leaveApp("login")} /></Suspense>
  }

  return (
    <Suspense fallback={null}>
    <div className="min-h-[100dvh] bg-[#FFFCF6] text-[#2E3436]">
      <main className={`mx-auto max-w-[480px] px-4 pt-5 ${showBottomNav ? "pb-28" : "pb-0"}`}>
        <SyncStatusNotice />
        <div className="w-full">
          {tab === "beranda" && (
            <BerandaPage
              uk={uk}
              progress={progress}
              countdown={countdown}
              isPostpartum={isPostpartum}
              setIsPostpartum={setIsPostpartum}
              setShowBirth={setShowBirth}
              setTab={setTab}
              setShowBottomNav={setShowBottomNav}
              onOpenFetalEducation={openFetalEducation}
            />
          )}
          {tab === "skrining" && <SkriningPage setTab={setTab} setShowBirth={setShowBirth} isPostpartum={isPostpartum} setShowBottomNav={setShowBottomNav} initialForm={openMentalFromEdu ? "mental" : null} onInitialFormConsumed={consumeMentalDeepLink} onOpenEducationTopic={openEducationTopic} onOpenChat={() => setShowChat(true)} />}
          {tab === "edukasi" && <EdukasiPage initialTopic={educationTopic} initialScreen={educationScreen} onTopicConsumed={consumeEducationTopic} onScreenConsumed={consumeEducationScreen} onOpenSkriningMental={() => { setOpenMentalFromEdu(true); setTab("skrining") }} />}
          {tab === "tracker" && <PengingatPage setShowBottomNav={setShowBottomNav} />}
          {tab === "profil" && <ProfilPage uk={uk} hplLabel={hplLabel} setShowBottomNav={setShowBottomNav} />}
        </div>
      </main>

      {showBottomNav && <BottomNav active={tab} onChange={setTab} />}

      {/* ponytail: tombol KIRA membuka sheet tanpa mengubah navigasi bawah */}
      {showBottomNav && (
        <button
          aria-label="Tanya KIRA"
          onClick={() => setShowChat(true)}
          className="fixed bottom-24 right-[max(1rem,calc(50%-240px+1rem))] z-40 flex min-h-16 items-center gap-1 rounded-full bg-[#4A6E54] py-1 pl-1 pr-4 text-white shadow-lg ring-2 ring-white transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#DB2777] active:scale-95"
        >
          <img src="/logo-KIRA.webp" alt="" className="size-14 shrink-0 rounded-full object-contain" />
          <span className="text-sm font-bold">Tanya KIRA</span>
        </button>
      )}

      <Dialog open={showChat} onOpenChange={setShowChat}>
        <DialogContent showCloseButton={false} className="fixed inset-x-auto bottom-0 left-1/2 top-auto flex h-[min(88dvh,760px)] min-h-[420px] w-full max-w-[480px] -translate-x-1/2 translate-y-0 flex-col gap-0 overflow-hidden rounded-t-[28px] rounded-b-none border-0 bg-[#FFFCF6] p-0 ring-0 sm:max-w-[480px]">
          <ChatbotPage onClose={() => setShowChat(false)} />
        </DialogContent>
      </Dialog>

      <BirthDialog
        open={showBirth}
        onOpenChange={setShowBirth}
        onSave={async ({ tanggal, jam, bb, pb }) => {
          const iso = new Date(`${tanggal}T${jam || "00:00"}`).toISOString()
          try { localStorage.setItem("siaga_birth_date", iso) } catch { /* Pencatatan lokal utama tetap dilanjutkan. */ }
          const uid = await getCurrentUserId()
          const baby = {
            id: uid, userId: uid, nama: "Bayi 1", dataLahir: tanggal,
            beratLahirGr: bb, panjangLahirCm: pb, createdAt: iso,
          }
          await db.bblProfiles.put(baby)
          if (await syncBbl(baby) === "failed") throw new Error("Data bayi tersimpan di perangkat, tetapi antrean sinkronisasi gagal. Coba simpan lagi.")
          await db.nifasScreenings.put({ id: `birth-${Date.now()}`, userId: uid, hariKe: 0, parameterVital: { bb, pb, tanggal, jam }, status: "lahir", createdAt: iso } as never)
          setIsPostpartum(true)
          setShowBirth(false)
          setTab("beranda")
        }}
      />
      {walkthroughUserId && <WelcomeWalkthrough open={walkthroughOpen} isPostpartum={isPostpartum} activeTab={tab} onNavigate={setTab} onFinish={() => {
        try { markWalkthroughSeen(walkthroughUserId, localStorage) } catch { /* Akses storage mungkin dibatasi browser. */ }
        setWalkthroughOpen(false)
      }} />}
    </div>
    </Suspense>
  )
}

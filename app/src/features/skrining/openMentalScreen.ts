export function openMentalScreen(setTab: (tab: "skrining") => void, setOpenMentalForm: (open: boolean) => void) {
  setOpenMentalForm(true)
  setTab("skrining")
}

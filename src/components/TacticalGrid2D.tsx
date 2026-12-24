import { WORKSTATIONS } from '../data/workstations'
import { MonitorScreen } from './MonitorScreen'
import { FounderDossierPanel } from './MonitorWidgets'

interface TacticalGrid2DProps {
  focusedIndex: number | null
  sfxEnabled: boolean
  onSelectMonitor: (index: number) => void
}

export function TacticalGrid2D({
  focusedIndex,
  sfxEnabled,
  onSelectMonitor,
}: TacticalGrid2DProps) {
  return (
    <div className="min-h-full overflow-y-auto bg-[#06090B] px-5 pt-22 pb-32 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="vision-glass rounded-[28px] p-6">
          <div className="text-xs font-medium text-white/55">
            Harix Industries · Spatial Bento Overview
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Engineering Consoles — Harish Neralla
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-white/70">
            All 5 spatial system displays with live interactive modules, architecture breakdown, and repository links.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {WORKSTATIONS.map((station, idx) => (
            <div key={station.id} className="h-[500px]">
              <MonitorScreen
                station={station}
                isFocused={focusedIndex === idx}
                is2DMode
                sfxEnabled={sfxEnabled}
                onFocus={() => onSelectMonitor(idx)}
              />
            </div>
          ))}

          {/* Founder Dossier Bento Card */}
          <div className="vision-glass flex h-[500px] flex-col overflow-hidden rounded-[26px] p-6">
            <div className="mb-3 flex items-center justify-between border-b border-white/15 pb-3">
              <span className="text-sm font-semibold text-white">
                Founder Dossier · Harish Neralla
              </span>
              <span className="rounded-full bg-white/14 px-3 py-0.5 text-[11px] font-medium text-white/90">
                SRM IST · 9.78 CGPA
              </span>
            </div>
            <div className="holo-scroll flex-1 overflow-y-auto pr-1">
              <FounderDossierPanel sfxEnabled={sfxEnabled} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

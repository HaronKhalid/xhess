import { useState } from 'react'
import { AnalysisView } from './components/AnalysisView'
import { GamesView } from './components/GamesView'
import { PlayView } from './components/PlayView'
import { START } from './core/moves'
import { useAnalysis } from './useAnalysis'
import { playerName, usePlay } from './usePlay'

const TABS = ['Play', 'Analyse', 'Games'] as const

export function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Play')
  const play = usePlay()
  const analysis = useAnalysis(tab === 'Analyse')
  return (
    <>
      <header>
        <h1>♞ Open Chess</h1>
        <nav>{TABS.map((t) => <button key={t} aria-current={t === tab ? 'page' : undefined} onClick={() => setTab(t)}>{t}</button>)}</nav>
      </header>
      <main>
        {tab === 'Play' && <PlayView play={play} onReview={(g) => {
          const record = {
            id: g.id, startFen: START, moves: g.moves, white: playerName(g, 'w'), black: playerName(g, 'b'),
            result: g.outcome?.result ?? '*',
          }
          analysis.load(record)
          void analysis.startReview(record, 14)
          setTab('Analyse')
        }} />}
        {tab === 'Analyse' && <AnalysisView a={analysis} />}
        {tab === 'Games' && <GamesView onOpen={(g) => { analysis.load(g); setTab('Analyse') }} />}
      </main>
    </>
  )
}

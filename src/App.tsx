import { lazy, Suspense } from 'react'
import { useGameStore } from './ui/store'
import TitleScreen from './ui/title/TitleScreen'
import { GAME_TITLE, LOADING_TEXT } from './ui/title/titleCopy'
import StatusBar from './ui/StatusBar'
import QuotaLedger from './ui/QuotaLedger'
import CrewPanel from './ui/CrewPanel'
import MarketPanel from './ui/MarketPanel'
import FortPanel from './ui/FortPanel'
import VillagePanel from './ui/VillagePanel'
import DialoguePanel from './ui/DialoguePanel'
import SettlementModal from './ui/SettlementModal'
import EventLog from './ui/EventLog'
import GoalOverlay from './ui/GoalOverlay'
import { COMMAND_COLUMN_WIDTH, palette } from './ui/theme'
import EventToasts from './ui/EventToasts'
import OrnamentFrame from './ui/Ornament'
import ViewHint from './ui/ViewHint'
import PositionStrip from './ui/PositionStrip'
import ObjectivePanel from './ui/ObjectivePanel'
import ObjectiveBanner from './ui/ObjectiveBanner'
import ActionPrompt from './ui/ActionPrompt'
import DestinationList from './ui/DestinationList'
import FlightSkipButton from './ui/FlightSkipButton'
import CoachMark from './ui/CoachMark'
import { ledgerDisclosed, destinationsDisclosed, EARNED_TRUST_FLAG } from './game-engine/acts/openingObjectives'
import { marketDisclosed } from './game-engine/acts/openingDisclosure'

// three.js is now the only renderer; Phaser is gone. Kept lazy so the 3D
// chunk stays out of the initial payload.
const ThreeContainer = lazy(() => import('./ui/ThreeContainer'))
const Map2DContainer = lazy(() => import('./ui/Map2DContainer'))

/** ?view=2d swaps the 3D renderer for the plain 2D map. */
const VIEW_PARAM = 'view'
const VIEW_2D = '2d'
const GameContainer =
  new URLSearchParams(window.location.search).get(VIEW_PARAM) === VIEW_2D ? Map2DContainer : ThreeContainer

/**
 * The map IS the screen.
 *
 * The 3D view fills the entire viewport and the interface floats over it as
 * translucent panes, rather than the map living in a box beside a sidebar.
 * Arrakis is the subject; the panels are instruments read against it.
 */
export default function App() {
  // 03-opening-experience.md "Title and run setup": "The title screen
  // appears before the renderer begins advancing campaign time." Gating by
  // NOT MOUNTING GameContainer at all (rather than pausing it once mounted)
  // is the strongest form of that: GameDriver/GameLoop never tick, and
  // ThreeContainer's wireCommands()/initLoop() never run, until the store's
  // `screen` flips to 'game' inside loadGame()/newGame() (ui/store.ts).
  const screen = useGameStore(s => s.screen)
  // 03 "Progressive disclosure": "Tribute ledger — Thufir explains the first
  // demand." Read as the ledger CONVERSATION completing (game-engine/acts/
  // openingObjectives.ts's ledgerDisclosed — also covers every pre-W3c save,
  // see its own doc). Gated here rather than inside QuotaLedger itself:
  // OrnamentFrame renders its border/corner chrome around whatever child it
  // is given, including null, so gating inside QuotaLedger would still draw
  // an empty carved box in the command column pre-disclosure.
  const showLedger = useGameStore(s => ledgerDisclosed(s.world))
  const showDestinations = useGameStore(s => destinationsDisclosed(s.world))
  // 03 "Progressive disclosure": "Crew panel — First pledge creates a
  // crew." The flag is sticky past a later crew dissolution; the count
  // covers a migrated legacy save that already has crews but never ran the
  // pledge command that would have set the flag.
  const showCrewPanel = useGameStore(
    s => s.world.flags[EARNED_TRUST_FLAG] === true || s.world.troopGroups.length > 0,
  )
  // 03 "Progressive disclosure": "Market | Smuggler den is discovered and
  // entered" — gated the same way as the three surfaces above, rather than
  // left to MarketPanel's own render-null (OrnamentFrame's empty chrome
  // would still show at Arrakeen before the den is ever found).
  const showMarket = useGameStore(s => marketDisclosed(s.world))
  if (screen === 'title') return <TitleScreen />

  return (
    <div style={styles.root}>
      {/* Full-bleed 3D view, underneath everything */}
      <div style={styles.stage}>
        <Suspense fallback={<div style={styles.fallback}>{LOADING_TEXT}</div>}>
          <GameContainer />
        </Suspense>
      </div>

      {/* Title, floating top-left over the sand */}
      <div style={styles.title}>{GAME_TITLE}</div>
      <PositionStrip />
      <ObjectivePanel />
      {/* Both centre-band surfaces are ROOT-LEVEL SIBLINGS, deliberately
          outside the command column below: that column sets
          `backdropFilter: blur(7px)`, which per CSS makes it the containing
          block for any `position: fixed` descendant — the exact defect that
          left ConfirmModal centred on the 340px sidebar instead of the
          screen (measured at x=2744 on a 3067px display). Their vertical
          budget against EventToasts is ui/centreBand.ts's. */}
      <ObjectiveBanner />
      <ActionPrompt />
      <CoachMark />

      {/* Command column, floating right. Scrolls independently of the map. */}
      <div style={styles.column}>
        <OrnamentFrame plain><StatusBar /></OrnamentFrame>
        {showLedger && <OrnamentFrame><QuotaLedger /></OrnamentFrame>}
        {showDestinations && <OrnamentFrame><DestinationList /></OrnamentFrame>}
        {showCrewPanel && <OrnamentFrame><CrewPanel /></OrnamentFrame>}
        {showMarket && <OrnamentFrame><MarketPanel /></OrnamentFrame>}
        <OrnamentFrame><FortPanel /></OrnamentFrame>
        <OrnamentFrame plain><VillagePanel /></OrnamentFrame>
        <OrnamentFrame plain><EventLog /></OrnamentFrame>
      </div>

      <ViewHint />
      <FlightSkipButton />

      {/* Messages over the middle of the scene — see ui/toastPolicy.ts. */}
      <EventToasts />

      <DialoguePanel />
      <SettlementModal />
      <GoalOverlay />
    </div>
  )
}

/** Tight opaque halo plus a wide soft one — legible over sand or sky. */
const HALO = [
  '0 0 2px rgba(8,5,2,0.95)',
  '0 1px 3px rgba(8,5,2,0.9)',
  '0 2px 12px rgba(8,5,2,0.75)',
].join(', ')

const styles = {
  root: {
    flex: 1,
    width: '100%',
    height: '100vh',
    position: 'relative' as const,
    background: palette.ink,
    overflow: 'hidden',
  },
  // Absolutely positioned so the canvas covers the viewport edge to edge and
  // the overlays do not steal any of it via flex layout.
  stage: {
    position: 'absolute' as const,
    inset: 0,
    display: 'flex',
  },
  title: {
    position: 'absolute' as const,
    top: 14,
    left: 20,
    color: palette.amberGlass,
    fontSize: 15,
    fontWeight: 700 as const,
    letterSpacing: '0.42em',
    textTransform: 'uppercase' as const,
    // Gold on a night sky is easy; gold on noon sand is not, and a single soft
    // shadow left the title invisible over bright dunes. A tight opaque halo
    // plus a wider soft one keeps it readable against anything.
    textShadow: HALO,
    pointerEvents: 'none' as const,
  },
  column: {
    position: 'absolute' as const,
    top: 0,
    right: 0,
    bottom: 0,
    width: COMMAND_COLUMN_WIDTH,
    display: 'flex',
    flexDirection: 'column' as const,
    overflowY: 'auto' as const,
    // Translucent so the desert stays visible behind the instruments, with a
    // blur so text never has to fight dune detail for legibility.
    background: 'rgba(13, 9, 6, 0.82)',
    backdropFilter: 'blur(7px)',
    WebkitBackdropFilter: 'blur(7px)',
    borderLeft: `1px solid ${palette.line}`,
    boxShadow: '-14px 0 34px rgba(0,0,0,0.45)',
  },
  fallback: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: palette.amberGlass,
    background: palette.panel,
    fontSize: 13,
    letterSpacing: '0.14em',
    textTransform: 'uppercase' as const,
  },
}

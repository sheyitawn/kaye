import type { Diagram as DiagramSpec } from '../content/schema'
import { Inline } from '../ui/Rich'
import { Bars, type BarsParams } from './Bars'
import { ForgettingCurve, type ForgettingParams } from './ForgettingCurve'
import { Flow, type FlowParams } from './Flow'
import { CornellPage, type CornellParams, type RegionMark } from './CornellPage'
import { IntervalPreview } from './IntervalPreview'
import { BlockDay, type BlockDayParams } from './BlockDay'
import { Plot, type PlotParams } from './Plot'
import { BlockDiagram, type BlockDiagramParams } from './BlockDiagram'
import { VesselFrame, type VesselFrameParams } from './VesselFrame'
import { Drive, type DriveParams } from './Drive'
import { Hull, type HullParams } from './Hull'
import { Stow } from './Stow'
import type { StowSpec } from '../engine/stow'
import { Wheel, type WheelParams } from './Wheel'
import { Convolve, type ConvolveParams } from './Convolve'
import { Mixer, type MixerParams } from './Mixer'
import { Portrait, type PortraitParams } from './Portrait'
import { Poles, type PolesParams } from './Poles'
import { Arrows, type ArrowsParams } from './Arrows'
import { Grid, type GridParams } from './Grid'
import { System, type SystemParams } from './System'
import { Eliminate, type EliminateParams } from './Eliminate'
import { Minors } from './Minors'
import { Four } from './Four'
import type { FourSetup } from '../engine/solve'
import { InOut, type InOutParams } from './InOut'
import { Network, type NetworkParams } from './Network'
import { Bent, type BentParams } from './Bent'
import { Ask, type AskParams } from './Ask'
import { Fix, type FixParams } from './Fix'
import { Fan, type FanParams } from './Fan'
import { Dial, type DialParams } from './Dial'
import { Swing, type SwingParams } from './Swing'
import { Helm, type HelmParams } from './Helm'
import { Voyage, type VoyageParams } from './Voyage'
import { Comb, type CombParams } from './Comb'
import { Swarm, type SwarmParams } from './Swarm'
import { Vote, type VoteParams } from './Vote'
import { Tags, type TagsParams } from './Tags'
import { Spin, type SpinParams } from './Spin'
import { Overlay, type OverlayParams } from './Overlay'
import { Relax, type RelaxParams } from './Relax'
import { Pattern, type PatternParams } from './Pattern'
import { Dock, type DockParams } from './Dock'
import { Kicks, type KicksParams } from './Kicks'
import { Loads, type LoadsParams } from './Loads'
import { Crosses, type CrossesParams } from './Crosses'
import { Stand, type StandParams } from './Stand'
import { Ghost, type GhostParams } from './Ghost'
import { Parts, type PartsParams } from './Parts'
import { Lane, type LaneParams } from './Lane'
import { Wobble, type WobbleParams } from './Wobble'
import { Causes, type CausesParams } from './Causes'
import { Scan, type ScanParams } from './Scan'
import { Stamp, type StampParams } from './Stamp'
import { Ring, type RingParams } from './Ring'
import { Gates, type GatesParams } from './Gates'
import { Stories, type StoriesParams } from './Stories'
import { Harbour, type HarbourParams } from './Harbour'
import { Gridmap, type GridmapParams } from './Gridmap'
import { Hatch, type HatchParams } from './Hatch'
import { Posts, type PostsParams } from './Posts'
import { Slam, type SlamParams } from './Slam'
import { Web, type WebParams } from './Web'
import { Policy, type PolicyParams } from './Policy'
import { Coast, type CoastParams } from './Coast'
import { Places, type PlacesParams } from './Places'
import { Follow, type FollowParams } from './Follow'
import { Circle, type CircleParams } from './Circle'
import { Slant, type SlantParams } from './Slant'
import { Aim, type AimParams } from './Aim'
import { Drift, type DriftParams } from './Drift'
import { Curves, type CurvesParams } from './Curves'
import { Chase, type ChaseParams } from './Chase'
import { Share, type ShareParams } from './Share'
import { Crests, type CrestsParams } from './Crests'
import { Meet, type MeetParams } from './Meet'
import { Sector, type SectorParams } from './Sector'
import { Navlights, type NavlightsParams } from './Navlights'
import { Horn, type HornParams } from './Horn'
import { Cone, type ConeParams } from './Cone'
import { Fanout, type FanoutParams } from './Fanout'
import { Verdict, type VerdictParams } from './Verdict'
import { Cuts, type CutsParams } from './Cuts'
import { Cutoff, type CutoffParams } from './Cutoff'
import { Mixups } from './Mixups'
import { Softmax, type SoftmaxParams } from './Softmax'
import { Folds, type FoldsParams } from './Folds'
import { Piles } from './Piles'
import { Descent, type DescentParams } from './Descent'
import { Price, type PriceParams } from './Price'
import { Huddle } from './Huddle'
import { Islands, type IslandsParams } from './Islands'
import { Unroll, type UnrollParams } from './Unroll'
import { Tint, type TintParams } from './Tint'
import { Bandit } from './Bandit'
import { Neuron, type NeuronParams } from './Neuron'
import { Nudge } from './Nudge'
import { Hinges } from './Hinges'
import { Blame } from './Blame'
import { Playground, type PlaygroundParams } from './Playground'
import { Race, type RaceParams } from './Race'
import { Dropout, type DropoutParams } from './Dropout'
import { Kernel, type KernelParams } from './Kernel'
import { Pool, type PoolParams } from './Pool'
import { Layers } from './Layers'
import { Sight, type SightParams } from './Sight'
import { Boxes } from './Boxes'
import { Nms, type NmsParams } from './Nms'
import { Ranked, type RankedParams } from './Ranked'
import { Cells, type CellsParams } from './Cells'
import { Far, type FarParams } from './Far'
import { Look, type LookParams } from './Look'
import { Badge, type BadgeParams } from './Badge'
import { Mask, type MaskParams } from './Mask'
import { Augment } from './Augment'
import { Attend, type AttendParams } from './Attend'
import { Noise, type NoiseParams } from './Noise'
import { Squeeze, type SqueezeParams } from './Squeeze'
import { Learner, type LearnerParams } from './Learner'
import { Shapes, type ShapesParams } from './Shapes'
import type { BlameSetup, HingesSetup, NudgeSetup } from '../engine/netPics'
import type { BoxesSetup, LayersSetup } from '../engine/see'
import type { AugmentSetup } from '../engine/seeMore'
import { Spotted, type SpottedParams } from './Spotted'
import { Modes } from './Modes'
import { Programs } from './Programs'
import { Qos, type QosParams } from './Qos'
import { Watchdog, type WatchdogParams } from './Watchdog'
import { Meal } from './Meal'
import { Packet } from './Packet'
import { Hunt } from './Hunt'
import { Needs, type NeedsParams } from './Needs'
import { Heap, type HeapParams } from './Heap'
import { Claim } from './Claim'
import { Lurker, type LurkerParams } from './Lurker'
import { Allot, type AllotParams } from './Allot'
import { People, type PeopleParams } from './People'
import { Shuffle, type ShuffleParams } from './Shuffle'
import { Shelf, type ShelfParams } from './Shelf'
import { Forest } from './Forest'
import type { ClaimSetup, ForestSetup } from '../engine/studies'
import { Gut, type GutParams } from './Gut'
import { Wall } from './Wall'
import { Orders } from './Orders'
import { Culprit } from './Culprit'
import { Unfold, type UnfoldParams } from './Unfold'
import type { CulpritSetup, OrdersSetup, WallSetup } from '../engine/gut'
import { Starch, type StarchParams } from './Starch'
import { Snip } from './Snip'
import { Pancreas } from './Pancreas'
import { Granule, type GranuleParams } from './Granule'
import { Acid, type AcidParams } from './Acid'
import { Ladder } from './Ladder'
import type { LadderSetup } from '../engine/fat'
import { Boat, type BoatParams } from './Boat'
import { Panel, type PanelParams } from './Panel'
import { Fold } from './Fold'
import { Cleave } from './Cleave'
import { Barrel } from './Barrel'
import { Tape } from './Tape'
import type { BarrelSetup, CleaveSetup, FoldSetup, TapeSetup } from '../engine/protein'
import type { RoadsSetup, RotaSetup, WorksSetup } from '../engine/fuel'
import { Roads } from './Roads'
import { Rota } from './Rota'
import type { DaySetup, PlanSetup } from '../engine/energy'
import { Day } from './Day'
import { Plan } from './Plan'
import { Tank, type TankParams } from './Tank'
import { Works } from './Works'
import type { BathSetup, CuffSetup, JugSetup, ToteSetup } from '../engine/water'
import type { PotSetup, SocketsSetup, SwitchesSetup } from '../engine/small'
import { Pot } from './Pot'
import { Sockets } from './Sockets'
import { Struts, type StrutsParams } from './Struts'
import { Switches } from './Switches'
import { Bath } from './Bath'
import { Cuff } from './Cuff'
import { Jug } from './Jug'
import { Seas, type SeasParams } from './Seas'
import { Tote } from './Tote'
import type { PancreasSetup, SnipSetup } from '../engine/sugar'
import type { HuntSetup, MealSetup, PacketSetup } from '../engine/food'
import { Faulttree } from './Faulttree'
import { Risk, type RiskParams } from './Risk'
import { Envelope, type EnvelopeParams } from './Envelope'
import { Stopper, type StopperParams } from './Stopper'
import { Narrow, type NarrowParams } from './Narrow'
import { Logbook } from './Logbook'
import { Drill, type DrillParams } from './Drill'
import { Guardian, type GuardianParams } from './Guardian'
import { Gaze, type GazeParams } from './Gaze'
import type { FaultTreeSetup, LogbookSetup, ModesSetup, ProgramsSetup } from '../engine/trust'
import type { MixupsSetup, PilesSetup, HuddleSetup, BanditSetup } from '../engine/machinePics'
import { Trials, type TrialsParams } from './Trials'
import { Conn, type ConnParams } from './Conn'
import { Pilot, type PilotParams } from './Pilot'
import { Schedule, type ScheduleParams } from './Schedule'
import { Blocks, type BlocksParams } from './Blocks'
import { Springs, type SpringsParams } from './Springs'
import { Toss, type TossParams } from './Toss'
import { Suspects, type SuspectsParams } from './Suspects'
import { Fleet, type FleetParams } from './Fleet'
import { Clues, type CluesParams } from './Clues'
import { Rounds, type RoundsParams } from './Rounds'
import { Seabed, type SeabedParams } from './Seabed'
import { Ping, type PingParams } from './Ping'
import { Bits, type BitsParams } from './Bits'
import { Lost, type LostParams } from './Lost'
import { Gate, type GateParams } from './Gate'
import { Banana, type BananaParams } from './Banana'
import { Beacons, type BeaconsParams } from './Beacons'
import { Ribbon, type RibbonParams } from './Ribbon'
import { Mould, type MouldParams } from './Mould'
import { Bode, type BodeParams } from './Bode'
import { Nyquist, type NyquistParams } from './Nyquist'
import { Locus, type LocusParams } from './Locus'
import { Expo, type ExpoParams } from './Expo'
import { Route, type RouteParams } from './Route'
import { Sweep, type SweepParams } from './Sweep'
import { Bump, type BumpParams } from './Bump'
import { Track, type TrackParams } from './Track'
import { YourCall, type YourCallParams } from './YourCall'
import { Hall, type HallParams } from './Hall'
import { Bells, type BellsParams } from './Bells'
import { Cycle, type CycleParams } from './Cycle'
import { State, type StateParams } from './State'
import { Meld, type MeldParams } from './Meld'
import { Refit, type RefitParams } from './Refit'
import { Bend, type BendParams } from './Bend'
import { Stacks, type StacksParams } from './Stacks'
import { Settle, type SettleParams } from './Settle'
import { Rain, type RainParams } from './Rain'
import { Sums, type SumsParams } from './Sums'
import { Stake, type StakeParams } from './Stake'
import { Cover, type CoverParams } from './Cover'
import { Wander, type WanderParams } from './Wander'
import { Pages } from './Pages'
import type { PagesSetup } from '../engine/wander'
import { Metro, type MetroParams } from './Metro'
import { Trace, type TraceParams } from './Trace'
import { Cargo, type CargoParams } from './Cargo'
import { Gibbs, type GibbsParams } from './Gibbs'
import { Streams, type StreamsParams } from './Streams'
import { Field, type FieldParams } from './Field'
import { Cloud, type CloudParams } from './Cloud'
import { Quads, type QuadsParams } from './Quads'
import { Carpet, type CarpetParams } from './Carpet'
import { Learn, type LearnParams } from './Learn'
import { Smear, type SmearParams } from './Smear'
import { Stretch, type StretchParams } from './Stretch'
import { Columns, type ColumnsParams } from './Columns'
import { Density, type DensityParams } from './Density'
import { Histogram, type HistogramParams } from './Histogram'
import { Through, type ThroughParams } from './Through'
import { Arrivals, type ArrivalsParams } from './Arrivals'
import { Centres, type CentresParams } from './Centres'
import { Likely } from './Likely'
import { Estimate, type EstimateParams } from './Estimate'
import { Addup } from './Addup'
import type { LikelySetup, AddupSetup } from '../engine/curves'
import { Stack } from './Stack'
import { Dist, type DistParams } from './Dist'
import { Sample } from './Sample'
import { Balance, type BalanceParams } from './Balance'
import { Carry } from './Carry'
import { Squares } from './Squares'
import { Joint } from './Joint'
import type { StackSetup, SampleSetup, CarrySetup, SquaresSetup, JointSetup } from '../engine/numbers'
import { Pebbles } from './Pebbles'
import { Crowd, type CrowdParams } from './Crowd'
import { Tree } from './Tree'
import { Mosaic, type MosaicParams } from './Mosaic'
import { Belief } from './Belief'
import { Choose } from './Choose'
import { Pascal } from './Pascal'
import { Rooms, type RoomsParams } from './Rooms'
import { Doors } from './Doors'
import { Tries } from './Tries'
import { Tally } from './Tally'
import type { PebbleSetup, TreeSetup, BeliefSetup, ChooseSetup, PascalSetup, DoorsSetup, TriesSetup, TallySetup } from '../engine/chance'
import { Slope, type SlopeParams } from './Slope'
import { Area, type AreaParams } from './Area'
import { Near } from './Near'
import { Hill, type HillParams } from './Hill'
import { Slices } from './Slices'
import { Patch } from './Patch'
import { Venn } from './Venn'
import { Rule } from './Rule'
import type { NearSetup, SlicesSetup, PatchSetup, VennSetup, RuleSetup } from '../engine/calc'
import { Eigen } from './Eigen'
import { Orbit, type OrbitParams } from './Orbit'
import { Complex, type ComplexParams } from './Complex'
import { Chain, type ChainParams } from './Chain'
import { Energy, type EnergyParams } from './Energy'
import { Svd } from './Svd'
import { Pixels } from './Pixels'
import type { EigenSetup, PixelsSetup, SvdSetup } from '../engine/stay'
import { Fit, type FitParams } from './Fit'
import { Shadow } from './Shadow'
import { Fuse, type FuseParams } from './Fuse'
import { Gram, type GramParams } from './Gram'
import { Axes, type AxesParams } from './Axes'
import { Overlap } from './Overlap'
import { Corners, type CornersParams } from './Corners'
import type { OverlapSetup, ShadowSetup } from '../engine/nearest'
import { Multiply, type MultiplyParams } from './Multiply'
import { Space, type SpaceParams } from './Space'

/** Renders a diagram by widget name with its parameters from content. */
export function Diagram({
  spec,
  interactive,
  onRegion,
  marks,
}: {
  spec: DiagramSpec
  interactive?: boolean
  onRegion?: (id: string) => void
  marks?: Record<string, RegionMark>
}) {
  const p = spec.params as Record<string, unknown>
  let body
  switch (spec.widget) {
    case 'bars':
      body = <Bars params={p as BarsParams} />
      break
    case 'forgetting-curve':
      body = <ForgettingCurve params={p as ForgettingParams} interactive={interactive} />
      break
    case 'flow':
      body = <Flow params={p as FlowParams} />
      break
    case 'cornell-page':
      body = <CornellPage params={p as CornellParams} onRegion={onRegion} marks={marks} />
      break
    case 'interval-preview':
      body = <IntervalPreview />
      break
    case 'block-day':
      body = <BlockDay params={p as BlockDayParams} />
      break
    case 'plot':
      body = <Plot params={p as unknown as PlotParams} />
      break
    case 'block-diagram':
      body = <BlockDiagram params={p as BlockDiagramParams} onRegion={onRegion} marks={marks} />
      break
    case 'vessel-frame':
      body = <VesselFrame params={p as VesselFrameParams} />
      break
    case 'drive':
      body = <Drive params={p as DriveParams} />
      break
    case 'hull':
      body = <Hull params={p as HullParams} onRegion={onRegion} marks={marks} />
      break
    case 'stow':
      body = <Stow params={p as Partial<StowSpec>} />
      break
    case 'wheel':
      body = <Wheel params={p as WheelParams} />
      break
    case 'convolve':
      body = <Convolve params={p as unknown as ConvolveParams} />
      break
    case 'mixer':
      body = <Mixer params={p as unknown as MixerParams} />
      break
    case 'portrait':
      body = <Portrait params={p as unknown as PortraitParams} />
      break
    case 'poles':
      body = <Poles params={p as PolesParams} />
      break
    case 'arrows':
      body = <Arrows params={p as unknown as ArrowsParams} />
      break
    case 'grid':
      body = <Grid params={p as GridParams} />
      break
    case 'multiply':
      body = <Multiply params={p as unknown as MultiplyParams} />
      break
    case 'space':
      body = <Space params={p as unknown as SpaceParams} />
      break
    case 'system':
      body = <System params={p as unknown as SystemParams} />
      break
    case 'eliminate':
      body = <Eliminate params={p as unknown as EliminateParams} />
      break
    case 'minors':
      body = <Minors params={p as { a: number[][] }} />
      break
    case 'four':
      body = <Four params={p as unknown as FourSetup} />
      break
    case 'inout':
      body = <InOut params={p as unknown as InOutParams} />
      break
    case 'fit':
      body = <Fit params={p as unknown as FitParams} />
      break
    case 'shadow':
      body = <Shadow params={p as unknown as ShadowSetup} />
      break
    case 'fuse':
      body = <Fuse params={p as unknown as FuseParams} />
      break
    case 'gram':
      body = <Gram params={p as unknown as GramParams} />
      break
    case 'axes':
      body = <Axes params={p as unknown as AxesParams} />
      break
    case 'overlap':
      body = <Overlap params={p as unknown as OverlapSetup} />
      break
    case 'corners':
      body = <Corners params={p as unknown as CornersParams} />
      break
    case 'eigen':
      body = <Eigen params={p as unknown as EigenSetup} />
      break
    case 'orbit':
      body = <Orbit params={p as unknown as OrbitParams} />
      break
    case 'complex':
      body = <Complex params={p as unknown as ComplexParams} />
      break
    case 'chain':
      body = <Chain params={p as unknown as ChainParams} />
      break
    case 'energy':
      body = <Energy params={p as unknown as EnergyParams} />
      break
    case 'svd':
      body = <Svd params={p as unknown as SvdSetup} />
      break
    case 'pixels':
      body = <Pixels params={p as unknown as PixelsSetup} />
      break
    case 'slope':
      body = <Slope params={p as unknown as SlopeParams} />
      break
    case 'area':
      body = <Area params={p as unknown as AreaParams} />
      break
    case 'near':
      body = <Near params={p as unknown as NearSetup} />
      break
    case 'hill':
      body = <Hill params={p as unknown as HillParams} />
      break
    case 'slices':
      body = <Slices params={p as unknown as SlicesSetup} />
      break
    case 'patch':
      body = <Patch params={p as unknown as PatchSetup} />
      break
    case 'venn':
      body = <Venn params={p as unknown as VennSetup} />
      break
    case 'rule':
      body = <Rule params={p as unknown as RuleSetup} />
      break
    case 'pebbles':
      body = <Pebbles params={p as unknown as PebbleSetup} />
      break
    case 'crowd':
      body = <Crowd params={p as unknown as CrowdParams} />
      break
    case 'tree':
      body = <Tree params={p as unknown as TreeSetup} />
      break
    case 'mosaic':
      body = <Mosaic params={p as unknown as MosaicParams} />
      break
    case 'belief':
      body = <Belief params={p as unknown as BeliefSetup} />
      break
    case 'choose':
      body = <Choose params={p as unknown as ChooseSetup} />
      break
    case 'pascal':
      body = <Pascal params={p as unknown as PascalSetup} />
      break
    case 'rooms':
      body = <Rooms params={p as unknown as RoomsParams} />
      break
    case 'doors':
      body = <Doors params={p as unknown as DoorsSetup} />
      break
    case 'tries':
      body = <Tries params={p as unknown as TriesSetup} />
      break
    case 'tally':
      body = <Tally params={p as unknown as TallySetup} />
      break
    case 'stack':
      body = <Stack params={p as unknown as StackSetup} />
      break
    case 'dist':
      body = <Dist params={p as unknown as DistParams} />
      break
    case 'sample':
      body = <Sample params={p as unknown as SampleSetup} />
      break
    case 'balance':
      body = <Balance params={p as unknown as BalanceParams} />
      break
    case 'carry':
      body = <Carry params={p as unknown as CarrySetup} />
      break
    case 'squares':
      body = <Squares params={p as unknown as SquaresSetup} />
      break
    case 'joint':
      body = <Joint params={p as unknown as JointSetup} />
      break
    case 'density':
      body = <Density params={p as unknown as DensityParams} />
      break
    case 'histogram':
      body = <Histogram params={p as unknown as HistogramParams} />
      break
    case 'through':
      body = <Through params={p as unknown as ThroughParams} />
      break
    case 'arrivals':
      body = <Arrivals params={p as unknown as ArrivalsParams} />
      break
    case 'centres':
      body = <Centres params={p as unknown as CentresParams} />
      break
    case 'likely':
      body = <Likely params={p as unknown as LikelySetup} />
      break
    case 'estimate':
      body = <Estimate params={p as unknown as EstimateParams} />
      break
    case 'addup':
      body = <Addup params={p as unknown as AddupSetup} />
      break
    case 'cloud':
      body = <Cloud params={p as unknown as CloudParams} />
      break
    case 'quads':
      body = <Quads params={p as unknown as QuadsParams} />
      break
    case 'carpet':
      body = <Carpet params={p as unknown as CarpetParams} />
      break
    case 'learn':
      body = <Learn params={p as unknown as LearnParams} />
      break
    case 'smear':
      body = <Smear params={p as unknown as SmearParams} />
      break
    case 'stretch':
      body = <Stretch params={p as unknown as StretchParams} />
      break
    case 'columns':
      body = <Columns params={p as unknown as ColumnsParams} />
      break
    case 'bend':
      body = <Bend params={p as unknown as BendParams} />
      break
    case 'stacks':
      body = <Stacks params={p as unknown as StacksParams} />
      break
    case 'settle':
      body = <Settle params={p as unknown as SettleParams} />
      break
    case 'rain':
      body = <Rain params={p as unknown as RainParams} />
      break
    case 'sums':
      body = <Sums params={p as unknown as SumsParams} />
      break
    case 'stake':
      body = <Stake params={p as unknown as StakeParams} />
      break
    case 'cover':
      body = <Cover params={p as unknown as CoverParams} />
      break
    case 'wander':
      body = <Wander params={p as unknown as WanderParams} />
      break
    case 'pages':
      body = <Pages params={p as unknown as PagesSetup} />
      break
    case 'metro':
      body = <Metro params={p as unknown as MetroParams} />
      break
    case 'trace':
      body = <Trace params={p as unknown as TraceParams} />
      break
    case 'cargo':
      body = <Cargo params={p as unknown as CargoParams} />
      break
    case 'gibbs':
      body = <Gibbs params={p as unknown as GibbsParams} />
      break
    case 'streams':
      body = <Streams params={p as unknown as StreamsParams} />
      break
    case 'field':
      body = <Field params={p as unknown as FieldParams} />
      break
    case 'track':
      body = <Track params={p as unknown as TrackParams} />
      break
    case 'yourcall':
      body = <YourCall params={p as unknown as YourCallParams} />
      break
    case 'hall':
      body = <Hall params={p as unknown as HallParams} />
      break
    case 'bells':
      body = <Bells params={p as unknown as BellsParams} />
      break
    case 'cycle':
      body = <Cycle params={p as unknown as CycleParams} />
      break
    case 'state':
      body = <State params={p as unknown as StateParams} />
      break
    case 'meld':
      body = <Meld params={p as unknown as MeldParams} />
      break
    case 'refit':
      body = <Refit params={p as unknown as RefitParams} />
      break
    case 'bode':
      body = <Bode params={p as unknown as BodeParams} />
      break
    case 'nyquist':
      body = <Nyquist params={p as unknown as NyquistParams} />
      break
    case 'locus':
      body = <Locus params={p as unknown as LocusParams} />
      break
    case 'expo':
      body = <Expo params={p as unknown as ExpoParams} />
      break
    case 'route':
      body = <Route params={p as unknown as RouteParams} />
      break
    case 'sweep':
      body = <Sweep params={p as unknown as SweepParams} />
      break
    case 'bump':
      body = <Bump params={p as unknown as BumpParams} />
      break
    case 'clues':
      body = <Clues params={p as unknown as CluesParams} />
      break
    case 'rounds':
      body = <Rounds params={p as unknown as RoundsParams} />
      break
    case 'seabed':
      body = <Seabed params={p as unknown as SeabedParams} />
      break
    case 'ping':
      body = <Ping params={p as unknown as PingParams} />
      break
    case 'bits':
      body = <Bits params={p as unknown as BitsParams} />
      break
    case 'lost':
      body = <Lost params={p as unknown as LostParams} />
      break
    case 'gate':
      body = <Gate params={p as unknown as GateParams} />
      break
    case 'banana':
      body = <Banana params={p as unknown as BananaParams} />
      break
    case 'beacons':
      body = <Beacons params={p as unknown as BeaconsParams} />
      break
    case 'ribbon':
      body = <Ribbon params={p as unknown as RibbonParams} />
      break
    case 'mould':
      body = <Mould params={p as unknown as MouldParams} />
      break
    case 'pilot':
      body = <Pilot params={p as unknown as PilotParams} />
      break
    case 'schedule':
      body = <Schedule params={p as unknown as ScheduleParams} />
      break
    case 'blocks':
      body = <Blocks params={p as unknown as BlocksParams} />
      break
    case 'springs':
      body = <Springs params={p as unknown as SpringsParams} />
      break
    case 'toss':
      body = <Toss params={p as unknown as TossParams} />
      break
    case 'suspects':
      body = <Suspects params={p as unknown as SuspectsParams} />
      break
    case 'fleet':
      body = <Fleet params={p as unknown as FleetParams} />
      break
    case 'ask':
      body = <Ask params={p as unknown as AskParams} />
      break
    case 'bent':
      body = <Bent params={p as unknown as BentParams} />
      break
    case 'fix':
      body = <Fix params={p as unknown as FixParams} />
      break
    case 'fan':
      body = <Fan params={p as unknown as FanParams} />
      break
    case 'dial':
      body = <Dial params={p as unknown as DialParams} />
      break
    case 'swing':
      body = <Swing params={p as unknown as SwingParams} />
      break
    case 'helm':
      body = <Helm params={p as unknown as HelmParams} />
      break
    case 'voyage':
      body = <Voyage params={p as unknown as VoyageParams} />
      break
    case 'comb':
      body = <Comb params={p as unknown as CombParams} />
      break
    case 'swarm':
      body = <Swarm params={p as unknown as SwarmParams} />
      break
    case 'vote':
      body = <Vote params={p as unknown as VoteParams} />
      break
    case 'tags':
      body = <Tags params={p as unknown as TagsParams} />
      break
    case 'spin':
      body = <Spin params={p as unknown as SpinParams} />
      break
    case 'overlay':
      body = <Overlay params={p as unknown as OverlayParams} />
      break
    case 'relax':
      body = <Relax params={p as unknown as RelaxParams} />
      break
    case 'pattern':
      body = <Pattern params={p as unknown as PatternParams} />
      break
    case 'dock':
      body = <Dock params={p as unknown as DockParams} />
      break
    case 'kicks':
      body = <Kicks params={p as unknown as KicksParams} />
      break
    case 'loads':
      body = <Loads params={p as unknown as LoadsParams} />
      break
    case 'crosses':
      body = <Crosses params={p as unknown as CrossesParams} />
      break
    case 'stand':
      body = <Stand params={p as unknown as StandParams} />
      break
    case 'ghost':
      body = <Ghost params={p as unknown as GhostParams} />
      break
    case 'parts':
      body = <Parts params={p as unknown as PartsParams} />
      break
    case 'lane':
      body = <Lane params={p as unknown as LaneParams} />
      break
    case 'wobble':
      body = <Wobble params={p as unknown as WobbleParams} />
      break
    case 'causes':
      body = <Causes params={p as unknown as CausesParams} />
      break
    case 'scan':
      body = <Scan params={p as unknown as ScanParams} />
      break
    case 'stamp':
      body = <Stamp params={p as unknown as StampParams} />
      break
    case 'ring':
      body = <Ring params={p as unknown as RingParams} />
      break
    case 'gates':
      body = <Gates params={p as unknown as GatesParams} />
      break
    case 'stories':
      body = <Stories params={p as unknown as StoriesParams} />
      break
    case 'harbour':
      body = <Harbour params={p as unknown as HarbourParams} />
      break
    case 'gridmap':
      body = <Gridmap params={p as unknown as GridmapParams} />
      break
    case 'hatch':
      body = <Hatch params={p as unknown as HatchParams} />
      break
    case 'posts':
      body = <Posts params={p as unknown as PostsParams} />
      break
    case 'slam':
      body = <Slam params={p as unknown as SlamParams} />
      break
    case 'web':
      body = <Web params={p as unknown as WebParams} />
      break
    case 'policy':
      body = <Policy params={p as unknown as PolicyParams} />
      break
    case 'coast':
      body = <Coast params={p as unknown as CoastParams} />
      break
    case 'places':
      body = <Places params={p as unknown as PlacesParams} />
      break
    case 'follow':
      body = <Follow params={p as unknown as FollowParams} />
      break
    case 'circle':
      body = <Circle params={p as unknown as CircleParams} />
      break
    case 'slant':
      body = <Slant params={p as unknown as SlantParams} />
      break
    case 'aim':
      body = <Aim params={p as unknown as AimParams} />
      break
    case 'drift':
      body = <Drift params={p as unknown as DriftParams} />
      break
    case 'curves':
      body = <Curves params={p as unknown as CurvesParams} />
      break
    case 'chase':
      body = <Chase params={p as unknown as ChaseParams} />
      break
    case 'share':
      body = <Share params={p as unknown as ShareParams} />
      break
    case 'crests':
      body = <Crests params={p as unknown as CrestsParams} />
      break
    case 'meet':
      body = <Meet params={p as unknown as MeetParams} />
      break
    case 'sector':
      body = <Sector params={p as unknown as SectorParams} />
      break
    case 'navlights':
      body = <Navlights params={p as unknown as NavlightsParams} />
      break
    case 'horn':
      body = <Horn params={p as unknown as HornParams} />
      break
    case 'cone':
      body = <Cone params={p as unknown as ConeParams} />
      break
    case 'fanout':
      body = <Fanout params={p as unknown as FanoutParams} />
      break
    case 'trials':
      body = <Trials params={p as unknown as TrialsParams} />
      break
    case 'conn':
      body = <Conn params={p as unknown as ConnParams} />
      break
    case 'verdict':
      body = <Verdict params={p as unknown as VerdictParams} />
      break
    case 'cuts':
      body = <Cuts params={p as unknown as CutsParams} />
      break
    case 'cutoff':
      body = <Cutoff params={p as unknown as CutoffParams} />
      break
    case 'mixups':
      body = <Mixups params={p as unknown as MixupsSetup} />
      break
    case 'softmax':
      body = <Softmax params={p as unknown as SoftmaxParams} />
      break
    case 'folds':
      body = <Folds params={p as unknown as FoldsParams} />
      break
    case 'piles':
      body = <Piles params={p as unknown as PilesSetup} />
      break
    case 'descent':
      body = <Descent params={p as unknown as DescentParams} />
      break
    case 'price':
      body = <Price params={p as unknown as PriceParams} />
      break
    case 'huddle':
      body = <Huddle params={p as unknown as HuddleSetup} />
      break
    case 'islands':
      body = <Islands params={p as unknown as IslandsParams} />
      break
    case 'unroll':
      body = <Unroll params={p as unknown as UnrollParams} />
      break
    case 'tint':
      body = <Tint params={p as unknown as TintParams} />
      break
    case 'bandit':
      body = <Bandit params={p as unknown as BanditSetup} />
      break
    case 'neuron':
      body = <Neuron params={p as unknown as NeuronParams} />
      break
    case 'nudge':
      body = <Nudge params={p as unknown as NudgeSetup} />
      break
    case 'hinges':
      body = <Hinges params={p as unknown as HingesSetup} />
      break
    case 'blame':
      body = <Blame params={p as unknown as BlameSetup} />
      break
    case 'playground':
      body = <Playground params={p as unknown as PlaygroundParams} />
      break
    case 'race':
      body = <Race params={p as unknown as RaceParams} />
      break
    case 'dropout':
      body = <Dropout params={p as unknown as DropoutParams} />
      break
    case 'kernel':
      body = <Kernel params={p as unknown as KernelParams} />
      break
    case 'pool':
      body = <Pool params={p as unknown as PoolParams} />
      break
    case 'layers':
      body = <Layers params={p as unknown as LayersSetup} />
      break
    case 'sight':
      body = <Sight params={p as unknown as SightParams} />
      break
    case 'boxes':
      body = <Boxes params={p as unknown as BoxesSetup} />
      break
    case 'nms':
      body = <Nms params={p as unknown as NmsParams} />
      break
    case 'ranked':
      body = <Ranked params={p as unknown as RankedParams} />
      break
    case 'cells':
      body = <Cells params={p as unknown as CellsParams} />
      break
    case 'far':
      body = <Far params={p as unknown as FarParams} />
      break
    case 'look':
      body = <Look params={p as unknown as LookParams} />
      break
    case 'badge':
      body = <Badge params={p as unknown as BadgeParams} />
      break
    case 'mask':
      body = <Mask params={p as unknown as MaskParams} />
      break
    case 'augment':
      body = <Augment params={p as unknown as AugmentSetup} />
      break
    case 'attend':
      body = <Attend params={p as unknown as AttendParams} />
      break
    case 'noise':
      body = <Noise params={p as unknown as NoiseParams} />
      break
    case 'squeeze':
      body = <Squeeze params={p as unknown as SqueezeParams} />
      break
    case 'learner':
      body = <Learner params={p as unknown as LearnerParams} />
      break
    case 'shapes':
      body = <Shapes params={p as unknown as ShapesParams} />
      break
    case 'spotted':
      body = <Spotted params={p as unknown as SpottedParams} />
      break
    case 'modes':
      body = <Modes params={p as unknown as ModesSetup} />
      break
    case 'programs':
      body = <Programs params={p as unknown as ProgramsSetup} />
      break
    case 'qos':
      body = <Qos params={p as unknown as QosParams} />
      break
    case 'watchdog':
      body = <Watchdog params={p as unknown as WatchdogParams} />
      break
    case 'meal':
      body = <Meal params={p as unknown as MealSetup} />
      break
    case 'packet':
      body = <Packet params={p as unknown as PacketSetup} />
      break
    case 'hunt':
      body = <Hunt params={p as unknown as HuntSetup} />
      break
    case 'needs':
      body = <Needs params={p as unknown as NeedsParams} />
      break
    case 'heap':
      body = <Heap params={p as unknown as HeapParams} />
      break
    case 'claim':
      body = <Claim params={p as unknown as ClaimSetup} />
      break
    case 'lurker':
      body = <Lurker params={p as unknown as LurkerParams} />
      break
    case 'allot':
      body = <Allot params={p as unknown as AllotParams} />
      break
    case 'people':
      body = <People params={p as unknown as PeopleParams} />
      break
    case 'shuffle':
      body = <Shuffle params={p as unknown as ShuffleParams} />
      break
    case 'shelf':
      body = <Shelf params={p as unknown as ShelfParams} />
      break
    case 'forest':
      body = <Forest params={p as unknown as ForestSetup} />
      break
    case 'gut':
      body = <Gut params={p as unknown as GutParams} />
      break
    case 'wall':
      body = <Wall params={p as unknown as WallSetup} />
      break
    case 'orders':
      body = <Orders params={p as unknown as OrdersSetup} />
      break
    case 'culprit':
      body = <Culprit params={p as unknown as CulpritSetup} />
      break
    case 'unfold':
      body = <Unfold params={p as unknown as UnfoldParams} />
      break
    case 'starch':
      body = <Starch params={p as unknown as StarchParams} />
      break
    case 'snip':
      body = <Snip params={p as unknown as SnipSetup} />
      break
    case 'pancreas':
      body = <Pancreas params={p as unknown as PancreasSetup} />
      break
    case 'granule':
      body = <Granule params={p as unknown as GranuleParams} />
      break
    case 'acid':
      body = <Acid params={p as unknown as AcidParams} />
      break
    case 'ladder':
      body = <Ladder params={p as unknown as LadderSetup} />
      break
    case 'boat':
      body = <Boat params={p as unknown as BoatParams} />
      break
    case 'panel':
      body = <Panel params={p as unknown as PanelParams} />
      break
    case 'fold':
      body = <Fold params={p as unknown as FoldSetup} />
      break
    case 'cleave':
      body = <Cleave params={p as unknown as CleaveSetup} />
      break
    case 'barrel':
      body = <Barrel params={p as unknown as BarrelSetup} />
      break
    case 'tape':
      body = <Tape params={p as unknown as TapeSetup} />
      break
    case 'works':
      body = <Works params={p as unknown as WorksSetup} />
      break
    case 'roads':
      body = <Roads params={p as unknown as RoadsSetup} />
      break
    case 'rota':
      body = <Rota params={p as unknown as RotaSetup} />
      break
    case 'day':
      body = <Day params={p as unknown as DaySetup} />
      break
    case 'tank':
      body = <Tank params={p as unknown as TankParams} />
      break
    case 'plan':
      body = <Plan params={p as unknown as PlanSetup} />
      break
    case 'bath':
      body = <Bath params={p as unknown as BathSetup} />
      break
    case 'seas':
      body = <Seas params={p as unknown as SeasParams} />
      break
    case 'cuff':
      body = <Cuff params={p as unknown as CuffSetup} />
      break
    case 'jug':
      body = <Jug params={p as unknown as JugSetup} />
      break
    case 'tote':
      body = <Tote params={p as unknown as ToteSetup} />
      break
    case 'switches':
      body = <Switches params={p as unknown as SwitchesSetup} />
      break
    case 'sockets':
      body = <Sockets params={p as unknown as SocketsSetup} />
      break
    case 'pot':
      body = <Pot params={p as unknown as PotSetup} />
      break
    case 'struts':
      body = <Struts params={p as unknown as StrutsParams} />
      break
    case 'faulttree':
      body = <Faulttree params={p as unknown as FaultTreeSetup} />
      break
    case 'risk':
      body = <Risk params={p as unknown as RiskParams} />
      break
    case 'envelope':
      body = <Envelope params={p as unknown as EnvelopeParams} />
      break
    case 'stopper':
      body = <Stopper params={p as unknown as StopperParams} />
      break
    case 'narrow':
      body = <Narrow params={p as unknown as NarrowParams} />
      break
    case 'logbook':
      body = <Logbook params={p as unknown as LogbookSetup} />
      break
    case 'drill':
      body = <Drill params={p as unknown as DrillParams} />
      break
    case 'guardian':
      body = <Guardian params={p as unknown as GuardianParams} />
      break
    case 'gaze':
      body = <Gaze params={p as unknown as GazeParams} />
      break
    case 'network':
      body = <Network params={p as unknown as NetworkParams} />
      break
    default:
      body = <div className="muted small center">The “{spec.widget}” diagram arrives in a later phase.</div>
  }
  return (
    <figure className="diagram" style={{ margin: '16px 0 4px' }}>
      {body}
      {spec.caption && <figcaption className="caption">
          <Inline text={spec.caption} />
        </figcaption>}
    </figure>
  )
}

import { RectangleBlock, type Canvas } from '@2flexible/2flex'
import { NinetyDegreeElbowBlock } from '../../blocks/90-degree-elbow/90-degree-elbow'
import { BoilerDrumBlock } from '../../blocks/boiler-drum/boiler-drum'
import { CappedExhaustPipeBlock } from '../../blocks/capped-exhaust-pipe/capped-exhaust-pipe'
import { CentrifugalBlowerBlock } from '../../blocks/centrifugal-blower/centrifugal-blower'
import { GearedValveBlock } from '../../blocks/geared-valve/geared-valve'
import { GreenHandwheelValveBlock } from '../../blocks/green-handwheel-valve/green-handwheel-valve'
import { InlineGaugeBlock } from '../../blocks/inline-gauge/inline-gauge'
import { PressureRegulatorBlock } from '../../blocks/pressure-regulator/pressure-regulator'
import { RedHandwheelValveBlock } from '../../blocks/red-handwheel-valve/red-handwheel-valve'
import { SideOutletBlowerBlock } from '../../blocks/side-outlet-blower/side-outlet-blower'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { TaperedStackBlock } from '../../blocks/tapered-stack/tapered-stack'
import { TeeJunctionBlock } from '../../blocks/tee-junction/tee-junction'
import { TopCylinderOutputBlock } from '../../blocks/top-cylinder-output/top-cylinder-output'
import { type PipeJoinBlock } from '../../blocks/utilities/PipeEndpoints'
import { VerticalDrumBlock } from '../../blocks/vertical-drum/vertical-drum'

import { addDeaerator, addDeaeratorOutletPipes } from './BoilerDeaerator'
import { addFeedwaterEquipment, addFeedwaterLinkPipes } from './BoilerFeedwater'
import { addSteamEquipment, addSteamLinkPipes } from './BoilerSteam'
import {
    addFuelEquipment,
    addBurnerFuelPipes,
    addGasRegulatorInlet,
} from './BoilerFuel'
import {
    addDraftEquipment,
    addExhaustEquipment,
    addExhaustLinkPipes,
} from './BoilerExhaust'
import { connectBoilerScada } from './BoilerScadaConnections'
import { addAnnotations } from './BoilerScadaAnnotations'

/** Design width of the assembled Boiler SCADA screen. */
export const SCADA_WIDTH = 2752

/** Design height of the assembled Boiler SCADA screen. */
export const SCADA_HEIGHT = 1536

const absolute = 'absolute'
/** Equipment and pipe runs in the assembled Boiler SCADA screen. */
export interface BoilerScada {
    root: RectangleBlock
    drum: BoilerDrumBlock
    deaerator: VerticalDrumBlock
    burner: TopCylinderOutputBlock
    stack: TaperedStackBlock
    pipes: StraightPipeBlock[]
}

/** Builds the assembled boiler equipment and joins its pipework. */
export const createBoilerScada = (canvas?: Canvas): BoilerScada => {
    const root = new RectangleBlock({
        name: 'boiler-plant',
        position: absolute,
        width: SCADA_WIDTH,
        height: SCADA_HEIGHT,
        // the scene is see through, the canvas it is drawn on shows through
        // where the template does not draw
        backgroundColor: 'transparent',
    })
    const equipment = new Map<string, PipeJoinBlock>()
    const pipes: StraightPipeBlock[] = []
    const add = <T extends PipeJoinBlock>(block: T): T => {
        equipment.set(block.name(), block)
        root.addChild(block)
        if (block instanceof StraightPipeBlock) pipes.push(block)
        return block
    }

    const deaerator = addDeaerator(add)
    addFeedwaterEquipment(add)
    const drum = addSteamEquipment(add)
    addDraftEquipment(add)
    addFuelEquipment(add)
    const { stack, burner } = addExhaustEquipment(add)

    // Add connecting runs after the main equipment to preserve drawing order.
    addBurnerFuelPipes(add)
    addFeedwaterLinkPipes(add)
    addDeaeratorOutletPipes(add)
    addSteamLinkPipes(add)
    addExhaustLinkPipes(add)
    addGasRegulatorInlet(add)

    connectBoilerScada(equipment)
    addAnnotations(root, equipment)
    if (canvas) {
        canvas.registerBlocks(
            StraightPipeBlock,
            NinetyDegreeElbowBlock,
            TeeJunctionBlock,
            GreenHandwheelValveBlock,
            VerticalDrumBlock,
            CentrifugalBlowerBlock,
            InlineGaugeBlock,
            RedHandwheelValveBlock,
            BoilerDrumBlock,
            CappedExhaustPipeBlock,
            SideOutletBlowerBlock,
            GearedValveBlock,
            PressureRegulatorBlock,
            TaperedStackBlock,
            TopCylinderOutputBlock
        )
        canvas.add(root)
    }
    return { root, drum, deaerator, burner, stack, pipes }
}

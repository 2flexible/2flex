import { NinetyDegreeElbowBlock } from '../../blocks/90-degree-elbow/90-degree-elbow'
import { GearedValveBlock } from '../../blocks/geared-valve/geared-valve'
import { GreenHandwheelValveBlock } from '../../blocks/green-handwheel-valve/green-handwheel-valve'
import { PressureRegulatorBlock } from '../../blocks/pressure-regulator/pressure-regulator'
import { RedHandwheelValveBlock } from '../../blocks/red-handwheel-valve/red-handwheel-valve'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { TeeJunctionBlock } from '../../blocks/tee-junction/tee-junction'
import {
    type AddEquipment,
    fixed,
    currentFitting,
    currentPipe,
} from './BoilerScadaEquipment'

export function addFuelEquipment(add: AddEquipment) {
    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'gas-incoming',
            x: 290,
            y: 1355.5,
            width: 165.33720930232562,
            height: 49,
            rotate: 0,
        })
    )

    add(
        new GearedValveBlock({
            ...fixed,
            name: 'gas-service-valve',
            x: 453.8811369509044,
            y: 1322.326873385013,
            width: 136.23772609819122,
            height: 82.61627906976744,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'gas-service-header',
            x: 588.6627906976744,
            y: 1355.5,
            width: 119.10721523400355,
            height: 49,
            rotate: 0,
        })
    )

    add(
        new GreenHandwheelValveBlock({
            ...fixed,
            name: 'gas-isolation',
            x: 707.5213001159374,
            y: 1311.0842955458493,
            width: 94.95739976812533,
            height: 93.71882498854107,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'gas-isolation-header',
            x: 802.2299940683222,
            y: 1355.5,
            width: 130.10333926501107,
            height: 49,
            rotate: 1.7476390439148403e-15,
        })
    )

    add(
        new TeeJunctionBlock({
            ...currentFitting,
            name: 'gas-train-tee',
            x: 932.2,
            y: 1323.3343558282209,
            width: 94.33333333333334,
            height: 81.39110429447852,
            rotate: 3.141592653589793,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'pilot-riser',
            x: 944.6185106762404,
            y: 1266.1031732529277,
            width: 70.76297864751928,
            height: 44,
            rotate: -1.5707963267948966,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'pilot-feed-turn',
            x: 957.8253968253969,
            y: 1168.3883505958347,
            width: 78.80423280423281,
            height: 84.4579945799458,
            rotate: 0,
        })
    )

    add(
        new PressureRegulatorBlock({
            ...fixed,
            name: 'gas-regulator',
            x: 1036.2256355932204,
            y: 1253.1038135593221,
            width: 193.54872881355934,
            height: 159.29025423728814,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'gas-regulator-outlet',
            x: 1229.4247881355934,
            y: 1354,
            width: 13.345217796084398,
            height: 52,
            rotate: 0,
        })
    )

    add(
        new GreenHandwheelValveBlock({
            ...fixed,
            name: 'gas-burner-valve',
            x: 1242.5213001159373,
            y: 1311.0842955458493,
            width: 94.95739976812533,
            height: 93.71882498854107,
            rotate: 0,
        })
    )

    add(
        new GearedValveBlock({
            ...fixed,
            name: 'pilot-regulator',
            x: 1113.8811369509044,
            y: 1133.9022158507664,
            width: 136.23772609819122,
            height: 82.61627906976744,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'pilot-regulator-inlet',
            x: 1036.4550264550264,
            y: 1167.8253424657535,
            width: 78.88218284729919,
            height: 47.5,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'pilot-burner-inlet',
            x: 1248.6627906976744,
            y: 1155.5753424657535,
            width: 128.45561818299166,
            height: 72,
            rotate: 0,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'gas-burner-turn',
            x: 1448.3137783944906,
            y: 1320.060975609756,
            width: 75.22222222222223,
            height: 82.6219512195122,
            rotate: 3.141592653589793,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'oil-incoming',
            x: 290,
            y: 1438.5,
            width: 264.3372093023256,
            height: 49,
            rotate: 0,
        })
    )

    add(
        new GearedValveBlock({
            ...fixed,
            name: 'oil-service-valve',
            x: 552.8811369509044,
            y: 1405.326873385013,
            width: 136.23772609819122,
            height: 82.61627906976744,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'oil-service-header',
            x: 687.6627906976744,
            y: 1438.5,
            width: 125.67441860465124,
            height: 49,
            rotate: 0,
        })
    )

    add(
        new GearedValveBlock({
            ...fixed,
            name: 'oil-isolation',
            x: 811.8811369509044,
            y: 1405.326873385013,
            width: 136.23772609819122,
            height: 82.61627906976744,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'oil-isolation-header',
            x: 946.6627906976745,
            y: 1438.5,
            width: 173.90772212283832,
            height: 49,
            rotate: 0,
        })
    )

    add(
        new RedHandwheelValveBlock({
            ...fixed,
            name: 'oil-burner-valve',
            x: 1120.3349358974358,
            y: 1407.0897435897436,
            width: 95.3301282051282,
            height: 80.72435897435898,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'oil-burner-header',
            x: 1215.4294871794873,
            y: 1439.25,
            width: 286.1749269677114,
            height: 47.5,
            rotate: 7.945268925285207e-16,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'oil-burner-turn',
            x: 1501.421874464659,
            y: 1401.728997289973,
            width: 82.3862433862434,
            height: 84.4579945799458,
            rotate: 3.141592653589793,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'oil-burner-inlet',
            x: 1513.020666708289,
            y: 1329.748747076512,
            width: 95.20982292014742,
            height: 49,
            rotate: -1.5707963267948943,
        })
    )
}

export function addBurnerFuelPipes(add: AddEquipment) {
    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'gas-burner-inlet',
            x: 1495.5997883436312,
            y: 1289.4133812228533,
            width: 13.539091212829817,
            height: 48,
            rotate: -1.57079632679488,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'gas-burner-header',
            x: 1337.229994068322,
            y: 1356.5,
            width: 111.25045099283511,
            height: 47,
            rotate: -2.043800033294927e-15,
        })
    )
}

export function addGasRegulatorInlet(add: AddEquipment) {
    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'gas-regulator-inlet',
            x: 1026.4,
            y: 1354,
            width: 10.17521186440672,
            height: 52,
            rotate: -2.2345841882525697e-14,
        })
    )
}

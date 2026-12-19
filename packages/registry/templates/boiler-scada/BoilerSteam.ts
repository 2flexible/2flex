import { NinetyDegreeElbowBlock } from '../../blocks/90-degree-elbow/90-degree-elbow'
import { BoilerDrumBlock } from '../../blocks/boiler-drum/boiler-drum'
import { GreenHandwheelValveBlock } from '../../blocks/green-handwheel-valve/green-handwheel-valve'
import { RedHandwheelValveBlock } from '../../blocks/red-handwheel-valve/red-handwheel-valve'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { TeeJunctionBlock } from '../../blocks/tee-junction/tee-junction'
import {
    type AddEquipment,
    fixed,
    currentFitting,
    currentPipe,
} from './BoilerScadaEquipment'

export function addSteamEquipment(add: AddEquipment) {
    add(
        new GreenHandwheelValveBlock({
            ...fixed,
            name: 'steam-isolation-valve',
            x: 769.9505193588395,
            y: 222.40270026153306,
            width: 106.58483647442638,
            height: 105.19459947693386,
            rotate: -1.5707963267948966,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'outer-steam-left-turn',
            x: 603.7539682539682,
            y: 16.227642276422763,
            width: 111.04232804232805,
            height: 123.0149051490515,
            rotate: 0,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'steam-inner-left-turn',
            x: 831.8730158730159,
            y: 130.8048780487805,
            width: 57.31216931216932,
            height: 88.13008130081302,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'deaerator-steam-riser',
            x: 546.2683185200497,
            y: 196.79265708970647,
            width: 177.46336295990073,
            height: 62,
            rotate: -1.5707963267948966,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'steam-main-header',
            x: 714.5502645502644,
            y: 16.50000000000005,
            width: 699.6826435434812,
            height: 67,
            rotate: 1.421730036100748e-16,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'feedwater-return-header',
            x: 730.282208588957,
            y: 630.9999999999999,
            width: 170.2998019930535,
            height: 58,
            rotate: 0,
        })
    )

    add(
        new TeeJunctionBlock({
            ...currentFitting,
            name: 'feedwater-steam-tee',
            x: 891.5818181818182,
            y: 124.7239263803681,
            width: 90.04545454545455,
            height: 99.66257668711656,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'bypass-return-riser',
            x: 690.320739188987,
            y: 445.381714798743,
            width: 491.358521622026,
            height: 49,
            rotate: -1.5707963267948966,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'bypass-branch-outlet',
            x: 862.9771360780826,
            y: 762,
            width: 1.171012070065558,
            height: 56,
            rotate: 0,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'feedwater-return-turn',
            x: 900.3518518518518,
            y: 582.7452574525745,
            width: 103.87830687830689,
            height: 106.49051490514906,
            rotate: 3.141592653589793,
        })
    )

    add(
        new RedHandwheelValveBlock({
            ...fixed,
            name: 'drum-feedwater-valve',
            x: 1081.3621794871794,
            y: 416.6773644664578,
            width: 97.27564102564104,
            height: 82.37179487179488,
            rotate: 0,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'drum-feedwater-turn',
            x: 947.7857142857143,
            y: 446.00506928196745,
            width: 96.71428571428572,
            height: 100.98238482384825,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'drum-feedwater-inlet',
            x: 1178.3974358974356,
            y: 438.72864651773983,
            width: 29.633290359547345,
            height: 70,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'steam-pressure-header',
            x: 981.5,
            y: 129.25,
            width: 446.80443285807314,
            height: 51.5,
            rotate: 0,
        })
    )

    const drum = add(
        new BoilerDrumBlock({
            ...fixed,
            name: 'boiler-drum',
            x: 1205,
            y: 205,
            width: 1085,
            height: 745,
            rotate: 0,
            topLeftPort: true,
            topRightPort: true,
            upperLeftPort: true,
            upperRightPort: true,
            lowerLeftPort: true,
            lowerRightPort: true,
            waveDuration: 4200,
            phase: 0.0860476190477909,
            level: 51.2,
        })
    )

    add(
        new TeeJunctionBlock({
            ...currentFitting,
            name: 'steam-header-merge',
            x: 1448.406054906781,
            y: 89.17722160252835,
            width: 92.18939393939394,
            height: 132.88343558282207,
            rotate: 1.5707963267948966,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'outer-steam-right-turn',
            x: 1449.8467292319572,
            y: -6.997289972899736,
            width: 75.22222222222223,
            height: 146.88346883468836,
            rotate: 1.5707963267948966,
        })
    )
    return drum
}

export function addSteamLinkPipes(add: AddEquipment) {
    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'steam-valve-inlet',
            x: 845.2520838695128,
            y: 303.26117477860384,
            width: 5.495832260974282,
            height: 55,
            rotate: -1.570796326794938,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'steam-valve-outlet',
            x: 846.4090683484486,
            y: 198.6458097003319,
            width: 3.18186330310283,
            height: 43.5,
            rotate: -1.5707963267948966,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'steam-inner-tee-inlet',
            x: 889.0582010582011,
            y: 128,
            width: 2.6508898508898255,
            height: 54,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'steam-drum-neck',
            x: 1516.6633443511307,
            y: 160.49436049058252,
            width: 7.82205431449853,
            height: 90,
            rotate: 1.5707963267948966,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'deaerator-steam-neck',
            x: 554.0996784565916,
            y: 376.5487288135593,
            width: 1.3500569931438804,
            height: 82,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'steam-main-drop',
            x: 1517.6915432255516,
            y: 66.77171717171728,
            width: 5.765656565656528,
            height: 80,
            rotate: 1.5707963267948966,
        })
    )
}

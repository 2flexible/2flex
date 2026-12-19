import { NinetyDegreeElbowBlock } from '../../blocks/90-degree-elbow/90-degree-elbow'
import { GreenHandwheelValveBlock } from '../../blocks/green-handwheel-valve/green-handwheel-valve'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { TeeJunctionBlock } from '../../blocks/tee-junction/tee-junction'
import { VerticalDrumBlock } from '../../blocks/vertical-drum/vertical-drum'
import {
    type AddEquipment,
    fixed,
    currentFitting,
    currentPipe,
} from './BoilerScadaEquipment'

export function addDeaerator(add: AddEquipment) {
    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'cold-water-riser',
            x: -119.7875145453433,
            y: 687.360633602805,
            width: 399.5750290906865,
            height: 62,
            rotate: 1.570796326794897,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'cold-water-top-turn',
            x: 48.75396825396825,
            y: 379.2397857241284,
            width: 111.04232804232805,
            height: 139.53929539295393,
            rotate: 0,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'cold-water-bottom-turn',
            x: 48.479900632339664,
            y: 926.763098464318,
            width: 100.2962962962963,
            height: 82.6219512195122,
            rotate: 4.71238898038469,
        })
    )

    add(
        new TeeJunctionBlock({
            ...currentFitting,
            name: 'deaerator-return-tee',
            x: 142.63181818181818,
            y: 925.239263803681,
            width: 83.61363636363636,
            height: 93.01840490797545,
            rotate: 3.141592653589793,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'deaerator-return-riser',
            x: 143.71080142658008,
            y: 859.3718443713653,
            width: 82.57839714683985,
            height: 49.5,
            rotate: -1.5707963267948966,
        })
    )

    add(
        new GreenHandwheelValveBlock({
            ...fixed,
            name: 'deaerator-return-valve',
            x: 153.87052090916444,
            y: 727.621127558036,
            width: 116.2743670630106,
            height: 114.75774488392784,
            rotate: 1.5707963267948966,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'deaerator-lower-turn',
            x: 154.76190476190476,
            y: 556.9922488631665,
            width: 107.46031746031747,
            height: 143.21138211382114,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'deaerator-return-inlet',
            x: 261.984126984127,
            y: 555.3093220338983,
            width: 13.916194559281394,
            height: 82,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'cold-water-inlet',
            x: 159.55026455026456,
            y: 376.5487288135593,
            width: 116.35005699314382,
            height: 82,
            rotate: 0,
        })
    )

    const deaerator = add(
        new VerticalDrumBlock({
            ...fixed,
            name: 'deaerator',
            x: 275,
            y: 314,
            width: 280,
            height: 375,
            rotate: 0,
            upperLeftPort: true,
            upperRightPort: true,
            lowerLeftPort: true,
            lowerRightPort: true,
            waveDuration: 4200,
            phase: 0.0860476190477909,
            level: 68.2,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'deaerator-steam-rise-turn',
            x: 555.2037037037037,
            y: 316.3183765100363,
            width: 111.04232804232805,
            height: 139.53929539295393,
            rotate: 3.141592653589793,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'deaerator-outlet-header',
            x: 657.4735449735449,
            y: 369,
            width: 127.09087220436936,
            height: 64,
            rotate: 4.472659434534414e-16,
        })
    )
    return deaerator
}

export function addDeaeratorOutletPipes(add: AddEquipment) {
    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'deaerator-outlet-rise-turn',
            x: 562.3796296296297,
            y: 497.74292636994164,
            width: 66.26719576719577,
            height: 135.86720867208675,
            rotate: 3.141592653589793,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'deaerator-outlet-upper-turn',
            x: 591.3531746031746,
            y: 368.739837398374,
            width: 66.26719576719577,
            height: 117.5067750677507,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'deaerator-outlet-neck',
            x: 554.0996784565916,
            y: 555.3093220338983,
            width: 8.426776569863478,
            height: 82,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'deaerator-outlet-riser',
            x: 604.0648511781728,
            y: 473.5083195535345,
            width: 11.870297643654226,
            height: 37,
            rotate: -1.5707963267948966,
        })
    )
}

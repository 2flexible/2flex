import { NinetyDegreeElbowBlock } from '../../blocks/90-degree-elbow/90-degree-elbow'
import { CappedExhaustPipeBlock } from '../../blocks/capped-exhaust-pipe/capped-exhaust-pipe'
import { SideOutletBlowerBlock } from '../../blocks/side-outlet-blower/side-outlet-blower'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { TaperedStackBlock } from '../../blocks/tapered-stack/tapered-stack'
import { TeeJunctionBlock } from '../../blocks/tee-junction/tee-junction'
import { TopCylinderOutputBlock } from '../../blocks/top-cylinder-output/top-cylinder-output'
import {
    type AddEquipment,
    fixed,
    currentFitting,
    currentPipe,
} from './BoilerScadaEquipment'

export function addDraftEquipment(add: AddEquipment) {
    add(
        new CappedExhaustPipeBlock({
            ...fixed,
            name: 'capped-exhaust',
            x: 2132.5153124203157,
            y: -13.642038216560508,
            width: 177,
            height: 192,
            rotate: 0,
            phase: 0.33745555555556866,
            running: true,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'exhaust-outlet-turn',
            x: 1938.4109193491176,
            y: 134.83739837398375,
            width: 157.60846560846562,
            height: 73.44173441734418,
            rotate: 0,
        })
    )

    add(
        new SideOutletBlowerBlock({
            ...fixed,
            name: 'forced-draft-fan',
            x: 1000.4062203281294,
            y: 710.7313017326633,
            width: 190,
            height: 175,
            rotate: 0,
            phase: 1.0642125984255313,
            rotationDuration: 2540,
            running: true,
        })
    )
}

export function addExhaustEquipment(add: AddEquipment) {
    const stack = add(
        new TaperedStackBlock({
            ...fixed,
            name: 'stk-01',
            x: 2520,
            y: 57,
            width: 225,
            height: 1060,
            rotate: 0,
        })
    )

    add(
        new TeeJunctionBlock({
            ...currentFitting,
            name: 'flue-upper-drum-tee',
            x: 2291.3557810129123,
            y: 396.78235538555913,
            width: 167.22727272727272,
            height: 156.13803680981596,
            rotate: 1.5707963267948966,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'drum-exhaust-inlet',
            x: 2286.969273743017,
            y: 431.2286465177398,
            width: 10.219468786905963,
            height: 85,
            rotate: -1.112453495305755e-14,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'stack-inlet',
            x: 2514.66676700488,
            y: 215,
            width: 9.771776242464512,
            height: 108,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'drum-exhaust-return',
            x: 2286.969273743017,
            y: 697.9993429697765,
            width: 10.219468786905963,
            height: 85,
            rotate: -1.112453495305755e-14,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'flue-main-riser',
            x: 2355.5978449452878,
            y: 561.2367220164853,
            width: 100.0161509974912,
            height: 94,
            rotate: 1.5707963267948966,
        })
    )

    add(
        new TeeJunctionBlock({
            ...currentFitting,
            name: 'flue-lower-drum-tee',
            x: 2291.3557810129123,
            y: 663.553051837596,
            width: 167.22727272727272,
            height: 156.13803680981596,
            rotate: 1.5707963267948966,
        })
    )

    add(
        new TeeJunctionBlock({
            ...currentFitting,
            name: 'flue-stack-outlet-tee',
            x: 2371.924241693336,
            y: 839.3173452314556,
            width: 128.63636363636365,
            height: 156.13803680981596,
            rotate: 4.71238898038469,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'stack-outlet',
            x: 2514.023098358144,
            y: 869.25,
            width: 8.025460063707214,
            height: 98,
            rotate: -1.4165772032899566e-14,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'flue-lower-riser',
            x: 2391.4805919289215,
            y: 792.1246714848883,
            width: 28.25065703022358,
            height: 94,
            rotate: 1.5707963267948966,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'burner-exhaust-rise',
            x: 2397.668653943411,
            y: 916.9599937733501,
            width: 15.874533001245027,
            height: 145,
            rotate: 1.5707963267948966,
        })
    )

    const burner = add(
        new TopCylinderOutputBlock({
            ...fixed,
            name: 'burner',
            x: 1375,
            y: 995,
            width: 1145,
            height: 315,
            rotate: 0,
            cycleDuration: 3800,
            phase: 0.19578947368440966,
            firing: true,
        })
    )
    return { stack, burner }
}

export function addExhaustLinkPipes(add: AddEquipment) {
    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'drum-exhaust-neck',
            x: 1982.1427977280666,
            y: 163.78805967757444,
            width: 1.234655940514699,
            height: 90,
            rotate: -1.5707963267948966,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'capped-exhaust-inlet',
            x: 2095.670178608377,
            y: 130,
            width: 37.089947089947145,
            height: 50,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'forced-draft-discharge',
            x: 1190.0307262569831,
            y: 699.4993429697766,
            width: 18,
            height: 82,
            rotate: 0,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'flue-stack-inlet-turn',
            x: 2362.768618856732,
            y: 228.6747967479675,
            width: 152.23544973544975,
            height: 146.88346883468836,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'flue-upper-riser',
            x: 2397.5396016197537,
            y: 336.40778223891414,
            width: 16.132637648559864,
            height: 94,
            rotate: 1.5707963267948966,
        })
    )
}

import { NinetyDegreeElbowBlock } from '../../blocks/90-degree-elbow/90-degree-elbow'
import { CentrifugalBlowerBlock } from '../../blocks/centrifugal-blower/centrifugal-blower'
import { GreenHandwheelValveBlock } from '../../blocks/green-handwheel-valve/green-handwheel-valve'
import { InlineGaugeBlock } from '../../blocks/inline-gauge/inline-gauge'
import { RedHandwheelValveBlock } from '../../blocks/red-handwheel-valve/red-handwheel-valve'
import { StraightPipeBlock } from '../../blocks/straight-pipe/straight-pipe'
import { TeeJunctionBlock } from '../../blocks/tee-junction/tee-junction'
import {
    type AddEquipment,
    fixed,
    currentFitting,
    currentPipe,
} from './BoilerScadaEquipment'

export function addFeedwaterEquipment(add: AddEquipment) {
    add(
        new TeeJunctionBlock({
            ...currentFitting,
            name: 'pump-bypass-tee',
            x: 234.35151515151514,
            y: 961.7423312883435,
            width: 98.62121212121212,
            height: 93.01840490797545,
            rotate: 0,
        })
    )

    add(
        new GreenHandwheelValveBlock({
            ...fixed,
            name: 'feedwater-isolation',
            x: 338.7386287039284,
            y: 911.2391949095419,
            width: 108.52274259214323,
            height: 107.10722855833265,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'bypass-riser',
            x: 236.66352614665493,
            y: 1077.9254309085597,
            width: 92.67294770669014,
            height: 46,
            rotate: 1.5707963267948972,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'bypass-lower-turn',
            x: 261.74438637243514,
            y: 1145.1519550909795,
            width: 80.5952380952381,
            height: 84.4579945799458,
            rotate: 4.71238898038469,
        })
    )

    add(
        new GreenHandwheelValveBlock({
            ...fixed,
            name: 'bypass-isolation',
            x: 349.5523470570789,
            y: 1134.6778525978052,
            width: 96.89530588584216,
            height: 95.63145406993986,
            rotate: 0,
        })
    )

    add(
        new CentrifugalBlowerBlock({
            ...fixed,
            name: 'fwp-01',
            x: 447.46707731520814,
            y: 902.6315789473684,
            width: 154.9342105263158,
            height: 165.26315789473685,
            rotate: 0,
            phase: 0.6041338582679225,
            rotationDuration: 2540,
            running: true,
        })
    )

    add(
        new TeeJunctionBlock({
            ...currentFitting,
            name: 'feedwater-upstream-tee',
            x: 613.6818181818182,
            y: 920.6134969325153,
            width: 107.1969696969697,
            height: 99.66257668711656,
            rotate: 3.141592653589793,
        })
    )

    add(
        new InlineGaugeBlock({
            ...fixed,
            name: 'feedwater-meter',
            x: 447.65635516249165,
            y: 1155.0212765957447,
            width: 214.79010925819438,
            height: 99.34042553191489,
            rotate: 0,
            pulseDuration: 1900,
            phase: 1.0703684210528521,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'bypass-meter-outlet',
            x: 661.9323665047975,
            y: 1176,
            width: 86.92660785417684,
            height: 58,
            rotate: 0,
        })
    )

    add(
        new CentrifugalBlowerBlock({
            ...fixed,
            name: 'fwp-02',
            x: 737.4670773152081,
            y: 902.6315789473684,
            width: 154.9342105263158,
            height: 165.26315789473685,
            rotate: 0,
            phase: 0.5587007874017949,
            rotationDuration: 2540,
            running: true,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'pump-discharge-turn',
            x: 903.4324428958575,
            y: 958.4107626790553,
            width: 107.46031746031747,
            height: 110.16260162601627,
            rotate: 1.5707963267948966,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'pump-return-turn',
            x: 904.7777777777778,
            y: 1125.081300813008,
            width: 107.46031746031747,
            height: 110.16260162601627,
            rotate: 3.141592653589793,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'pump-return-riser',
            x: 952.8701122725515,
            y: 1066.1140147115755,
            width: 58.25977545489741,
            height: 60,
            rotate: 1.5707963267948946,
        })
    )

    add(
        new TeeJunctionBlock({
            ...currentFitting,
            name: 'bypass-branch-tee',
            x: 623.4254508272913,
            y: 744.316992005949,
            width: 124.34848484848486,
            height: 89.6963190184049,
            rotate: 4.71238898038469,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'feedwater-rise',
            x: 633.1830451756832,
            y: 859.9805911879532,
            width: 69.63390964863368,
            height: 52,
            rotate: -1.5707963267948983,
        })
    )

    add(
        new GreenHandwheelValveBlock({
            ...fixed,
            name: 'bypass-control-valve',
            x: 754.7386287039284,
            y: 711.2391949095419,
            width: 108.52274259214323,
            height: 107.10722855833265,
            rotate: 0,
        })
    )

    add(
        new TeeJunctionBlock({
            ...currentFitting,
            name: 'feedwater-branch-tee',
            x: 623.4254508272913,
            y: 614.316992005949,
            width: 124.34848484848486,
            height: 89.6963190184049,
            rotate: 4.71238898038469,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'upper-valve-inlet-turn',
            x: 651.8730158730159,
            y: 512.8373983739838,
            width: 57.31216931216932,
            height: 73.44173441734418,
            rotate: 0,
        })
    )

    add(
        new RedHandwheelValveBlock({
            ...fixed,
            name: 'upper-feedwater-valve',
            x: 714.2259615384615,
            y: 481.65384615384613,
            width: 87.54807692307693,
            height: 74.13461538461539,
            rotate: 0,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'bypass-return-turn',
            x: 863.9259259259259,
            y: 715.4092140921409,
            width: 100.2962962962963,
            height: 102.81842818428186,
            rotate: 3.141592653589793,
        })
    )

    add(
        new NinetyDegreeElbowBlock({
            ...currentFitting,
            name: 'upper-valve-outlet-turn',
            x: 806.8148148148148,
            y: 479.7208672086721,
            width: 57.31216931216932,
            height: 73.44173441734418,
            rotate: 3.141592653589793,
        })
    )

    add(
        new TeeJunctionBlock({
            ...currentFitting,
            name: 'deaerator-outlet-tee',
            x: 761.4683258970069,
            y: 356.24253113961703,
            width: 137.21212121212122,
            height: 91.35736196319019,
            rotate: 1.5707963267948966,
        })
    )
}

export function addFeedwaterLinkPipes(add: AddEquipment) {
    add(
        new RedHandwheelValveBlock({
            ...fixed,
            name: 'bypass-return-valve',
            x: 748.5801282051282,
            y: 1138.8205128205127,
            width: 112.8397435897436,
            height: 95.55128205128206,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'cold-water-lower-run',
            x: 139.81707317073165,
            y: 962,
            width: 2.9329268292683253,
            height: 56,
            rotate: -3.8762248204459086e-14,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'deaerator-valve-riser',
            x: 171.412447330556,
            y: 683.5798015326105,
            width: 27.175105338887988,
            height: 60,
            rotate: -1.5707963267948966,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'pump-header-link',
            x: 226.12727272727273,
            y: 962,
            width: 8.363636363636346,
            height: 56,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'pump-isolation-inlet',
            x: 332.8333333333333,
            y: 962,
            width: 6.189530588584262,
            height: 56,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'pump-one-inlet',
            x: 446.9771360780825,
            y: 961,
            width: 1.016480610197334,
            height: 58,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'pump-one-outlet',
            x: 602.0063833117201,
            y: 960,
            width: 11.826950021613243,
            height: 60,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'pump-two-inlet',
            x: 720.7272727272729,
            y: 960,
            width: 17.266343961006896,
            height: 60,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'pump-two-outlet',
            x: 892.0063833117202,
            y: 960,
            width: 10.237519127304267,
            height: 60,
            rotate: -1.1104920665633171e-14,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'bypass-valve-inlet',
            x: 344.1463414634144,
            y: 1181.25,
            width: 5.659787038297679,
            height: 47.5,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'bypass-meter-inlet',
            x: 446.1938714982879,
            y: 1178,
            width: 1.8737619969145385,
            height: 54,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'bypass-return',
            x: 861.1410256410256,
            y: 1175.5,
            width: 43.874847374847604,
            height: 59,
            rotate: -5.1823240204267905e-15,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'bypass-branch-inlet',
            x: 730.282208588957,
            y: 761.5,
            width: 24.7406553329605,
            height: 57,
            rotate: 4.5951425373182345e-15,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'feedwater-mid-riser',
            x: 664.9984848484848,
            y: 697.1651515151515,
            width: 6.0030303030303,
            height: 54,
            rotate: -1.5707963267948966,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'drum-feedwater-riser',
            x: 956.9679817954553,
            y: 536.8704208198454,
            width: 36.06403640908934,
            height: 56,
            rotate: -1.5707963267948966,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'drum-valve-inlet',
            x: 1044.2857142857142,
            y: 447.47864651773983,
            width: 37.31684981684975,
            height: 52.5,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'upper-valve-riser',
            x: 662.5020325203252,
            y: 570.168699186992,
            width: 10.995934959349484,
            height: 43,
            rotate: -1.5707963267948966,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'upper-valve-inlet',
            x: 709.0582010582011,
            y: 511.75,
            width: 5.384106634106615,
            height: 42.5,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'upper-valve-outlet',
            x: 801.5576923076924,
            y: 511.75,
            width: 5.384106634106502,
            height: 42.5,
            rotate: 0,
        })
    )

    add(
        new StraightPipeBlock({
            ...currentPipe,
            name: 'upper-valve-return',
            x: 843.2520325203252,
            y: 453.33130081300806,
            width: 9.49593495934954,
            height: 43.5,
            rotate: -1.5707963267948846,
        })
    )
}

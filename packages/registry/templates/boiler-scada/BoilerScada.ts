/**
 * The boiler screen of the mimic board.
 *
 * The screen is a scene of blocks, every part of it is a block of its own,
 * so a project can move it, replace it or drive it with its own source.
 */
import {
    type Canvas,
    CircleBlock,
    LineBlock,
    RectangleBlock,
    TextBlock,
    type BaseBlock,
} from '@2flexible/2flex'
import { BoilerDrumBlock } from './equipment/BoilerDrumBlock'
import { BurnerBlock } from './equipment/BurnerBlock'
import { DeaeratorBlock } from './equipment/DeaeratorBlock'
import { StackBlock } from './equipment/StackBlock'
import { InstrumentBlock } from './instruments/InstrumentBlock'
import { ValueBadgeBlock } from './instruments/ValueBadgeBlock'
import { BurnerPanelBlock } from './panels/BurnerPanelBlock'
import { PidFaceplateBlock } from './panels/PidFaceplateBlock'
import { EconomizerCoilBlock } from './shapes/EconomizerCoilBlock'
import { FanBlock } from './shapes/FanBlock'
import { GaugeBlock } from './shapes/GaugeBlock'
import { type PipeRunBlock, pipeThrough } from './shapes/PipeRunBlock'
import { PumpBlock } from './shapes/PumpBlock'
import { ValveBlock } from './shapes/ValveBlock'
import { mediumColors, scadaFont, scadaTheme } from './theme'

/**
 * The width of the screen.
 */
export const SCADA_WIDTH = 1280

/**
 * The height of the screen.
 */
export const SCADA_HEIGHT = 520

export interface BoilerScadaOptions {
    /**
     * The width of the screen.
     */
    width?: number
    /**
     * The height of the screen.
     */
    height?: number
}

/**
 * The screen of the boiler.
 *
 * The handles of the screen are the blocks of it, a project writes them and
 * reads them, so the screen is driven from the outside.
 */
export interface BoilerScada {
    /**
     * The root of the screen, it is added to a canvas.
     */
    root: RectangleBlock
    /**
     * The deaerator of the boiler.
     */
    deaerator: DeaeratorBlock
    /**
     * The drum of the boiler.
     */
    drum: BoilerDrumBlock
    /**
     * The burner of the boiler.
     */
    burner: BurnerBlock
    /**
     * The stack of the boiler.
     */
    stack: StackBlock
    /**
     * The forced draft fan of the boiler.
     */
    fan: FanBlock
    /**
     * The faceplate of the level controller.
     */
    faceplate: PidFaceplateBlock
    /**
     * The panel of the burner.
     */
    burnerPanel: BurnerPanelBlock
    /**
     * The valves of the screen.
     */
    valves: Map<string, ValveBlock>
    /**
     * The instruments of the screen.
     */
    instruments: Map<string, InstrumentBlock>
    /**
     * Writes the level of the drum of the boiler.
     *
     * The level is shown in the drum, in the transmitter of it and in the
     * faceplate of the controller.
     */
    setDrumLevel(level: number): void
    /**
     * Writes the pressure of the steam of the drum.
     */
    setSteamPressure(pressure: string): void
    /**
     * Writes the load of the burner.
     */
    setFiringRate(rate: number): void
    /**
     * Opens and closes the valve of the feedwater of the drum.
     */
    setControlValveOpen(open: boolean): void
}

/**
 * Builds the screen of the boiler.
 *
 * The screen is added to the canvas when the canvas is given, so the screen
 * can be shown on its own. Without a canvas the screen is only built, the
 * caller adds it where it belongs.
 *
 * @param canvas - The canvas the screen is added to.
 * @param options - The options of the screen.
 * @returns The screen and the handles of its blocks.
 */
export const createBoilerScada = (
    canvas?: Canvas,
    options: BoilerScadaOptions = {}
): BoilerScada => {
    const width = options.width ?? SCADA_WIDTH
    const height = options.height ?? SCADA_HEIGHT

    // the background of the screen
    const root = new RectangleBlock({
        x: 0,
        y: 0,
        width,
        height,
        backgroundColor: scadaTheme.background,
        position: 'absolute',
    })

    // the bar at the top of the screen
    root.addChild(
        new RectangleBlock({
            x: 0,
            y: 0,
            width,
            height: 9,
            backgroundColor: '#12181f',
            position: 'absolute',
        })
    )
    root.addChild(
        new RectangleBlock({
            x: 0,
            y: 0,
            width: 178,
            height: 9,
            backgroundColor: mediumColors.coldWater,
            position: 'absolute',
        })
    )

    const valves = new Map<string, ValveBlock>()
    const instruments = new Map<string, InstrumentBlock>()

    /**
     * Adds a block to the screen.
     */
    const add = <T extends BaseBlock>(block: T): T => {
        root.addChild(block)
        return block
    }

    /**
     * Adds a label to the screen.
     */
    const label = (
        text: string,
        x: number,
        y: number,
        color: string = scadaTheme.text,
        size: number = 13
    ): TextBlock =>
        add(
            new TextBlock({
                x,
                y,
                text,
                color,
                fontFamily: scadaFont,
                fontSize: size,
                position: 'absolute',
            })
        )

    /**
     * Adds an instrument to the screen.
     */
    const instrument = (
        tag: string,
        value: string,
        unit: string,
        x: number,
        y: number,
        width = 70,
        color?: string
    ): InstrumentBlock => {
        const tile = add(
            new InstrumentBlock({
                x,
                y,
                width,
                height: 38,
                tag,
                value,
                unit,
                valueColor: color,
                backgroundColor: 'rgba(14, 18, 24, 0.82)',
                border: [1, 'solid', 'rgba(230, 237, 245, 0.22)'],
                borderRadius: 3,
                position: 'absolute',
            })
        )
        instruments.set(tag, tile)
        return tile
    }

    // the pipes of the screen
    const pipe = (
        points: { x: number; y: number }[],
        color: string,
        flow = false
    ): PipeRunBlock =>
        add(
            pipeThrough(points, {
                color,
                flow,
                pipeWidth: 5,
                position: 'absolute',
            })
        )

    // the steam line, it leaves the drum and it heats the deaerator
    pipe(
        [
            { x: 744, y: 78 },
            { x: 744, y: 29 },
            { x: 178, y: 29 },
            { x: 178, y: 92 },
        ],
        mediumColors.steam,
        true
    )
    label('STEAM', 556, 6, scadaTheme.alarm, 14)

    // the steam line of the drum, it goes down into the drum
    pipe(
        [
            { x: 670, y: 78 },
            { x: 670, y: 44 },
            { x: 430, y: 44 },
        ],
        mediumColors.steam
    )

    // the cold water, it comes from the left and it feeds the deaerator
    pipe(
        [
            { x: 140, y: 143 },
            { x: 25, y: 143 },
            { x: 25, y: 333 },
            { x: 197, y: 333 },
        ],
        mediumColors.coldWater,
        true
    )
    label('COLD/TREAT WATER', 9, 118, mediumColors.coldWater, 14)

    // the cold water that comes back from the deaerator
    pipe(
        [
            { x: 140, y: 204 },
            { x: 73, y: 204 },
            { x: 73, y: 333 },
        ],
        mediumColors.coldWater
    )

    // the drain line of the boiler, it goes to the heat exchanger
    pipe(
        [
            { x: 112, y: 333 },
            { x: 112, y: 404 },
            { x: 200, y: 404 },
        ],
        mediumColors.coldWater
    )

    // the blowdown line of the boiler, it comes from the pumps
    pipe(
        [
            { x: 395, y: 330 },
            { x: 400, y: 330 },
            { x: 400, y: 404 },
            { x: 255, y: 404 },
        ],
        '#6b747d'
    )

    // the heat exchanger of the blowdown line
    add(
        new CircleBlock({
            x: 203,
            y: 382,
            width: 52,
            height: 44,
            backgroundColor: '#8d959e',
            border: [2, 'solid', '#5d666f'],
            position: 'absolute',
        })
    )
    // the wave of the heat exchanger
    add(
        new LineBlock({
            lineColor: '#d6dbe1',
            lineWidth: 2,
            controlPoints: [
                {
                    startX: 209,
                    startY: 404,
                    endX: 219,
                    endY: 404,
                    startControlX: 212,
                    startControlY: 396,
                    endControlX: 216,
                    endControlY: 412,
                },
                {
                    startX: 219,
                    startY: 404,
                    endX: 229,
                    endY: 404,
                    startControlX: 222,
                    startControlY: 412,
                    endControlX: 226,
                    endControlY: 396,
                },
                {
                    startX: 229,
                    startY: 404,
                    endX: 239,
                    endY: 404,
                    startControlX: 232,
                    startControlY: 396,
                    endControlX: 236,
                    endControlY: 412,
                },
                {
                    startX: 239,
                    startY: 404,
                    endX: 249,
                    endY: 404,
                    startControlX: 242,
                    startControlY: 412,
                    endControlX: 246,
                    endControlY: 396,
                },
            ],
            position: 'absolute',
        })
    )

    // the feedwater, it leaves the deaerator and it goes to the pumps
    pipe(
        [
            { x: 215, y: 150 },
            { x: 297, y: 150 },
            { x: 297, y: 335 },
        ],
        mediumColors.feedwater,
        true
    )

    // the bypass of the feedwater, it is a way around the control valve
    pipe(
        [
            { x: 297, y: 265 },
            { x: 419, y: 265 },
            { x: 419, y: 118 },
            { x: 610, y: 118 },
        ],
        mediumColors.feedwater
    )
    label('FEEDWATER', 330, 208, mediumColors.feedwater, 13)
    label('BYPASS', 228, 256, scadaTheme.text, 13)

    // the header of the pumps
    pipe(
        [
            { x: 205, y: 335 },
            { x: 400, y: 335 },
        ],
        mediumColors.feedwater,
        true
    )

    // the natural gas, it goes to the burner
    pipe(
        [
            { x: 120, y: 456 },
            { x: 453, y: 456 },
            { x: 453, y: 402 },
            { x: 628, y: 402 },
        ],
        mediumColors.fuel,
        true
    )
    label('NATURAL GAS', 25, 440, mediumColors.fuel, 13)

    // the oil, it is the second fuel of the burner
    pipe(
        [
            { x: 120, y: 487 },
            { x: 696, y: 487 },
            { x: 696, y: 434 },
        ],
        mediumColors.fuel
    )
    label('OIL', 96, 472, mediumColors.fuel, 13)

    // the branch of the oil line to the gas line
    pipe(
        [
            { x: 527, y: 456 },
            { x: 527, y: 487 },
        ],
        mediumColors.fuel
    )

    // the hot flue gas, it goes from the burner to the economizer
    pipe(
        [
            { x: 760, y: 380 },
            { x: 1115, y: 380 },
            { x: 1115, y: 262 },
        ],
        mediumColors.flueGas,
        true
    )

    // the flue gas, it leaves the economizer and it goes over the drum
    pipe(
        [
            { x: 1090, y: 137 },
            { x: 1090, y: 29 },
            { x: 378, y: 29 },
            { x: 378, y: 140 },
        ],
        mediumColors.flueGas
    )

    // the vent of the drum
    pipe(
        [
            { x: 955, y: 78 },
            { x: 955, y: 47 },
            { x: 1040, y: 47 },
        ],
        '#8d959e'
    )
    label('EXHAUST', 1064, 34, scadaTheme.text, 14)

    // the deaerator
    const deaerator = add(
        new DeaeratorBlock({
            x: 140,
            y: 88,
            width: 76,
            height: 166,
            level: 68.2,
            temperature: '92.4',
            label: 'DEAERATOR',
            position: 'absolute',
        })
    )

    // the drum of the boiler
    const drum = add(
        new BoilerDrumBlock({
            x: 610,
            y: 78,
            width: 400,
            height: 205,
            level: 51.2,
            pressure: '12.4',
            setpoint: 50,
            high: 80,
            low: 20,
            position: 'absolute',
        })
    )

    // the burner of the boiler
    const burner = add(
        new BurnerBlock({
            x: 617,
            y: 336,
            width: 250,
            height: 108,
            firing: true,
            label: 'BURNER',
            position: 'absolute',
        })
    )

    // the coil of the economizer, it heats the feedwater of the boiler
    add(
        new EconomizerCoilBlock({
            x: 1087,
            y: 180,
            width: 66,
            height: 72,
            turns: 6,
            position: 'absolute',
        })
    )
    label('ECONOMIZER', 1073, 258, scadaTheme.text, 13)

    // the stack of the boiler
    const stack = add(
        new StackBlock({
            x: 1212,
            y: 18,
            width: 46,
            height: 400,
            tag: 'STK-01',
            position: 'absolute',
        })
    )

    // the forced draft fan
    const fan = add(
        new FanBlock({
            x: 455,
            y: 270,
            width: 124,
            height: 97,
            running: true,
            label: 'FORCED DRAFT (FD) FAN',
            position: 'absolute',
        })
    )
    label('INTAKE', 452, 304, mediumColors.coldWater, 12)
    label('AIRPRETER', 520, 288, mediumColors.coldWater, 12)
    add(
        new ValueBadgeBlock({
            x: 487,
            y: 374,
            width: 78,
            height: 24,
            value: '45.2',
            unit: 'Hz',
            valueColor: '#7fd6e8',
            backgroundColor: 'rgba(14, 18, 24, 0.85)',
            border: [1, 'solid', 'rgba(230, 237, 245, 0.25)'],
            borderRadius: 3,
            position: 'absolute',
        })
    )

    // the pumps of the feedwater
    const pumpOne = add(
        new PumpBlock({
            x: 197,
            y: 292,
            width: 62,
            height: 73,
            running: true,
            duty: true,
            color: '#2f6fd0',
            label: 'FWP-01',
            position: 'absolute',
        })
    )
    const pumpTwo = add(
        new PumpBlock({
            x: 327,
            y: 292,
            width: 62,
            height: 73,
            running: false,
            color: '#8f9aa6',
            label: 'FWP-02',
            position: 'absolute',
        })
    )
    void pumpOne
    void pumpTwo

    // the valves of the screen
    const inletValve = add(
        new ValveBlock({
            x: 52,
            y: 205,
            width: 42,
            height: 60,
            open: true,
            kind: 'manual',
            medium: 'coldWater',
            position: 'absolute',
        })
    )
    valves.set('inlet', inletValve)

    const suctionValve = add(
        new ValveBlock({
            x: 137,
            y: 310,
            width: 42,
            height: 60,
            open: true,
            kind: 'actuated',
            medium: 'coldWater',
            position: 'absolute',
        })
    )
    valves.set('suction', suctionValve)

    const bypassValve = add(
        new ValveBlock({
            x: 288,
            y: 240,
            width: 34,
            height: 52,
            open: true,
            kind: 'manual',
            medium: 'feedwater',
            position: 'absolute',
        })
    )
    valves.set('bypass', bypassValve)

    const controlValve = add(
        new ValveBlock({
            x: 339,
            y: 240,
            width: 42,
            height: 62,
            open: true,
            kind: 'actuated',
            medium: 'feedwater',
            position: 'absolute',
        })
    )
    valves.set('control', controlValve)

    const isolationValve = add(
        new ValveBlock({
            x: 326,
            y: 140,
            width: 42,
            height: 62,
            open: false,
            kind: 'actuated',
            medium: 'feedwater',
            position: 'absolute',
        })
    )
    valves.set('isolation', isolationValve)

    const steamValve = add(
        new ValveBlock({
            x: 724,
            y: 34,
            width: 42,
            height: 48,
            open: true,
            kind: 'handwheel',
            medium: 'steam',
            bodyColor: mediumColors.steam,
            showLabel: false,
            position: 'absolute',
        })
    )
    valves.set('steam', steamValve)

    const exhaustValve = add(
        new ValveBlock({
            x: 1022,
            y: 24,
            width: 42,
            height: 62,
            open: true,
            kind: 'actuated',
            medium: 'flueGas',
            showLabel: false,
            position: 'absolute',
        })
    )
    valves.set('exhaust', exhaustValve)

    const gasValve = add(
        new ValveBlock({
            x: 210,
            y: 432,
            width: 40,
            height: 58,
            open: true,
            kind: 'manual',
            medium: 'fuel',
            position: 'absolute',
        })
    )
    valves.set('gas', gasValve)

    const gasValveTwo = add(
        new ValveBlock({
            x: 322,
            y: 432,
            width: 40,
            height: 58,
            open: true,
            kind: 'manual',
            medium: 'fuel',
            position: 'absolute',
        })
    )
    valves.set('gas-2', gasValveTwo)

    const oilValve = add(
        new ValveBlock({
            x: 262,
            y: 463,
            width: 40,
            height: 58,
            open: true,
            kind: 'manual',
            medium: 'fuel',
            position: 'absolute',
        })
    )
    valves.set('oil', oilValve)

    const oilValveTwo = add(
        new ValveBlock({
            x: 385,
            y: 463,
            width: 40,
            height: 58,
            open: true,
            kind: 'manual',
            medium: 'fuel',
            position: 'absolute',
        })
    )
    valves.set('oil-2', oilValveTwo)

    const drainValve = add(
        new ValveBlock({
            x: 341,
            y: 376,
            width: 40,
            height: 58,
            open: false,
            kind: 'actuated',
            medium: 'coldWater',
            position: 'absolute',
        })
    )
    valves.set('drain', drainValve)

    // the instruments of the screen
    instrument('FT-101', '12.5', 't/h', 196, 47)
    instrument('PT-104', '12.4', 'bar', 297, 50)
    instrument('PT-104', '12.4', 'bar', 447, 50)
    instrument('TT-105', '232', '°C', 855, 30)
    instrument('TT-105', '92.4', '°C', 228, 165)
    instrument('LT-101', '51.2', '%', 540, 128)
    instrument('VFBR', '48', '%', 508, 200, 62)
    instrument('VFD', 'OPEN', '', 572, 200, 56)
    instrument('IN', '195', '°C', 1140, 296, 62)
    instrument('OUT', '132', '°C', 1140, 330, 62)
    instrument('O2', '3.2', '%', 1140, 364, 62, scadaTheme.ok)

    // the gauge of the steam pressure
    add(
        new GaugeBlock({
            x: 798,
            y: 24,
            width: 40,
            height: 68,
            value: 12.4,
            min: 0,
            max: 16,
            position: 'absolute',
        })
    )

    // the faceplate of the level controller
    const faceplate = add(
        new PidFaceplateBlock({
            x: 915,
            y: 218,
            width: 150,
            height: 178,
            mode: 'auto',
            setpoint: 50,
            processValue: 51.2,
            output: 42.5,
            open: true,
            position: 'absolute',
        })
    )

    // the panel of the burner
    const burnerPanel = add(
        new BurnerPanelBlock({
            x: 742,
            y: 448,
            width: 262,
            height: 58,
            firing: true,
            pilotFlame: true,
            firingRate: 76.4,
            position: 'absolute',
        })
    )

    // the firing rate of the burner
    label('FIRING RATE', 1040, 424, scadaTheme.text, 13)
    add(
        new ValueBadgeBlock({
            x: 1042,
            y: 442,
            width: 70,
            height: 24,
            value: '76.4',
            unit: '%',
            valueColor: scadaTheme.ok,
            backgroundColor: 'rgba(14, 18, 24, 0.85)',
            border: [1, 'solid', 'rgba(230, 237, 245, 0.25)'],
            borderRadius: 3,
            position: 'absolute',
        })
    )
    label('FLAME', 896, 426, scadaTheme.ok, 12)
    label('OPEN', 570, 408, mediumColors.fuel, 13)

    // the navigation of the screen
    add(
        new RectangleBlock({
            x: 1170,
            y: 492,
            width: 104,
            height: 22,
            backgroundColor: '#1b2129',
            border: [1, 'solid', '#39424d'],
            borderRadius: 3,
            position: 'absolute',
        })
    )
    label('IN', 1180, 496, mediumColors.coldWater, 12)
    label('<', 1218, 496, scadaTheme.text, 12)
    label('>', 1252, 496, scadaTheme.text, 12)

    // the controller of the level drives the valve of the feedwater
    faceplate.set({
        onOpenChange: (open: boolean) => {
            controlValve.open(open)
        },
        onModeChange: () => {
            burnerPanel.set({ firing: true })
        },
    })

    if (canvas) canvas.add(root)

    return {
        root,
        deaerator,
        drum,
        burner,
        stack,
        fan,
        faceplate,
        burnerPanel,
        valves,
        instruments,
        setDrumLevel(level: number) {
            drum.level(level)
            instruments.get('LT-101')?.set({ value: level.toFixed(1) })
            faceplate.set({ processValue: level })
        },
        setSteamPressure(pressure: string) {
            drum.pressure(pressure)
        },
        setFiringRate(rate: number) {
            burnerPanel.firingRate(rate)
            burner.set({ firing: rate > 0 })
        },
        setControlValveOpen(open: boolean) {
            controlValve.open(open)
            faceplate.open(open)
        },
    }
}

import { RectangleBlock, TextBlock } from '@2flexible/2flex'
import { type PipeJoinBlock } from '../../blocks/utilities/PipeEndpoints'

const absolute = 'absolute'

export function addAnnotations(
    root: RectangleBlock,
    equipment: ReadonlyMap<string, PipeJoinBlock>
): void {
    const white = '#f1f1ee'
    const cyan = '#8cdeec'
    const green = '#92de95'
    const mint = '#c3e7b2'
    const amber = '#ffe1a4'
    const yellow = '#e6cd76'
    const red = '#d77865'
    const closed = '#afb0b3'
    const outline = '#111418'
    const panelBorder = '#6c7177'
    const fontFamily =
        '"Arial Narrow", "Liberation Sans Narrow", "Nimbus Sans Narrow", Arial, sans-serif'
    const metrics = new OffscreenCanvas(1, 1).getContext('2d')

    const label = (
        text: string,
        x: number,
        y: number,
        width: number,
        color = white,
        fontSize = 33,
        fontWeight: 'normal' | 'bold' = 'bold',
        strokeWidth = 0.65,
        alignment: 'center' | 'left' = 'center'
    ) => {
        let inset = 0
        if (metrics && alignment === 'center') {
            metrics.font = `${fontWeight} ${fontSize}px ${fontFamily}`
            let textWidth = 0
            for (const glyph of text)
                textWidth += metrics.measureText(glyph).width
            inset = Math.max(0, (width - textWidth) / 2)
        }
        root.addChild(
            new TextBlock({
                text,
                x: x + inset,
                y,
                width,
                height: fontSize * 1.23,
                fontSize,
                fontWeight,
                color,
                ...(strokeWidth > 0
                    ? { strokeColor: outline, strokeWidth }
                    : {}),
                fontFamily,
                position: absolute,
            })
        )
    }

    // Instrument tags use a graphite title strip and a dark measurement field.
    const badge = (
        title: string,
        value: string,
        x: number,
        y: number,
        width = 135,
        valueColor = amber
    ) => {
        const titleHeight = 39
        const height = title ? 83 : 46
        root.addChild(
            new RectangleBlock({
                x,
                y,
                width,
                height,
                position: absolute,
                backgroundColor: '#14171b',
                border: [1.8, 'solid', panelBorder],
                borderRadius: 3,
            })
        )
        if (title) {
            root.addChild(
                new RectangleBlock({
                    x: x + 2,
                    y: y + 2,
                    width: width - 4,
                    height: titleHeight - 2,
                    position: absolute,
                    backgroundColor: '#30343a',
                    borderRadius: [2, 2, 0, 0],
                })
            )
            root.addChild(
                new RectangleBlock({
                    x: x + 1,
                    y: y + titleHeight,
                    width: width - 2,
                    height: 1.5,
                    position: absolute,
                    backgroundColor: panelBorder,
                })
            )
            label(`${title}:`, x, y + 5, width, white, 28, 'normal', 0)
        }
        label(
            value,
            x,
            y + (title ? titleHeight + 6 : 5),
            width,
            valueColor,
            31,
            'bold',
            0
        )
    }

    // A leader is composed from the existing native rectangle blocks so the
    // annotation can be saved with the rest of the plant.
    const leader = (points: readonly [number, number][], color = '#a4aba9') => {
        const [start] = points
        root.addChild(
            new RectangleBlock({
                x: start[0] - 3.5,
                y: start[1] - 3.5,
                width: 7,
                height: 7,
                borderRadius: 3.5,
                backgroundColor: color,
                position: absolute,
            })
        )
        for (let index = 1; index < points.length; index++) {
            const [x1, y1] = points[index - 1]
            const [x2, y2] = points[index]
            const width = Math.hypot(x2 - x1, y2 - y1)
            root.addChild(
                new RectangleBlock({
                    x: (x1 + x2 - width) / 2,
                    y: (y1 + y2 - 1.8) / 2,
                    width,
                    height: 1.8,
                    rotationCenter: 'self',
                    rotate: Math.atan2(y2 - y1, x2 - x1),
                    position: absolute,
                    backgroundColor: color,
                })
            )
        }
    }

    const status = (
        title: string,
        value: string,
        x: number,
        y: number,
        width: number
    ) => {
        root.addChild(
            new RectangleBlock({
                x,
                y,
                width,
                height: 42,
                position: absolute,
                backgroundColor: '#15201c',
                border: [1.6, 'solid', '#45634d'],
                borderRadius: 3,
            })
        )
        label(title, x + 10, y + 5, 160, white, 27, 'bold', 0, 'left')
        label(value, x + 177, y + 5, width - 185, green, 27, 'bold', 0, 'left')
    }

    const equipmentAt = (name: string): PipeJoinBlock => {
        const block = equipment.get(name)
        if (!block)
            throw new Error(
                `[2flex] Missing boiler annotation target "${name}".`
            )
        return block
    }
    const centerX = (block: PipeJoinBlock): number =>
        block.x() + block.width() / 2
    const valveStatus = (
        name: string,
        text: 'OPEN' | 'CLOSED',
        gap = 10,
        fontSize = 33
    ) => {
        const valve = equipmentAt(name)
        label(
            text,
            centerX(valve) - 70,
            valve.y() + valve.height() + gap,
            140,
            text === 'OPEN' ? green : closed,
            fontSize
        )
    }
    const abovePipeBadge = (
        name: string,
        title: string,
        value: string,
        width = 135
    ) => {
        const pipe = equipmentAt(name)
        badge(title, value, centerX(pipe) - width / 2, pipe.y() - 95, width)
    }
    const feedwater = equipmentAt('feedwater-return-header')
    const fan = equipmentAt('forced-draft-fan')
    const fanBottom = fan.y() + fan.height()

    label('STEAM', 1210, 2, 160, red, 30)
    label('COLD / TREATED WATER', 26, 366, 295, cyan, 28)
    label('DEAERATOR', 312, 700, 200)
    label(
        'FEEDWATER',
        centerX(feedwater) - 100,
        feedwater.y() + feedwater.height() + 1,
        200,
        green,
        24
    )
    label('BYPASS', 520, 785, 140, mint)
    label('FUEL GAS', 1039, 386, 200, green)
    valveStatus('drum-feedwater-valve', 'OPEN')
    valveStatus('upper-feedwater-valve', 'CLOSED', 13)
    valveStatus('bypass-control-valve', 'OPEN', 16)
    valveStatus('feedwater-isolation', 'OPEN', 13)
    label('FWP-01', 446, 1086, 146)
    label('FWP-02', 729, 1086, 146)
    valveStatus('bypass-isolation', 'OPEN', 16)
    valveStatus('bypass-return-valve', 'CLOSED', 16)
    label('INTAKE', 922, 843, 110, cyan, 27)
    label('FORCED DRAFT', centerX(fan) - 150, fanBottom + 8, 300)
    label('(FD) FAN', centerX(fan) - 150, fanBottom + 41, 300)
    label('NATURAL GAS', 46, 1341, 221, yellow)
    label('OIL', 190, 1445, 80, yellow)
    label('REGULATOR', 1003, 1229, 159, white, 27)
    valveStatus('gas-isolation', 'OPEN', 2, 26)
    valveStatus('gas-burner-valve', 'OPEN', 2, 26)
    valveStatus('oil-burner-valve', 'CLOSED', 12, 28)
    label('BURNER', 1668, 1320, 170)
    label('FLAME', 1927, 1320, 123, green, 27)
    label('FIRING RATE', 2026, 1371, 180, white, 30)
    label('EXHAUST', 2260, 118, 160)
    label('STK-01', 2625, 1130, 125)
    label('STEAM PRESSURE:', 1498, 434, 300)
    label('DRUM LEVEL', 1500, 564, 208, cyan, 30)
    label('◀', 1855, 501, 28, red, 24)
    label('HIGH SETPOINT', 1883, 501, 215, white, 28)
    label('◀', 1805, 710, 28, green, 24)
    label('LOW SETPOINT', 1833, 710, 215, white, 28)
    for (const y of [519, 728])
        root.addChild(
            new RectangleBlock({
                x: 1415,
                y,
                width: y === 519 ? 440 : 390,
                height: 2.5,
                position: absolute,
                backgroundColor: '#b3b9bb',
            })
        )

    // Follow the reference's distinction between process readings, vessel
    // levels and operating status values.
    badge('FT-101', '12.5 t/h', 449, 142)
    badge('PT-104', '12.4 bar', 992, 176)
    badge('TT-105', '92.4°C', 515, 516, 122)
    badge('', '68.2%', 358, 475, 111, mint)
    badge('', '92.4°C', 358, 550, 111, mint)
    badge('LT-101', '51.2%', 1190, 520, 124)
    badge('VFR', '48%', 990, 630, 118)
    badge('VFD', 'OPEN', 1122, 630, 124, white)
    badge('', '45.2 Hz', centerX(fan) - 69, fanBottom + 80, 138, cyan)
    badge('', '12.4 bar', 1808, 428, 128, mint)
    badge('', '51.2%', 1700, 633, 111, cyan)
    abovePipeBadge('stack-inlet', 'IN', '195°C', 133)
    abovePipeBadge('stack-outlet', 'OUT', '132°C', 133)
    abovePipeBadge('drum-exhaust-inlet', 'IN', '195°C', 120)
    abovePipeBadge('drum-exhaust-return', 'OUT', '182°C', 120)
    badge('', 'O₂: 3.2%', 2500, 1269, 120, mint)
    badge('', '76.4%', 2041, 1408, 150, mint)

    leader([
        [632, 182],
        [584, 182],
    ])
    leader(
        [
            [1988, 1210],
            [1988, 1314],
        ],
        '#82bd95'
    )
    leader([
        [2070, 1204],
        [2116, 1260],
        [2116, 1366],
    ])
    status('BURNER 1:', 'FIRING', 1620, 1375, 380)
    status('PILOT FLAME:', 'DETECTED (UV)', 1620, 1423, 380)
}

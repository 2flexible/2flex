import { type PipeJoinBlock } from '../../blocks/utilities/PipeEndpoints'

export type AddEquipment = <T extends PipeJoinBlock>(block: T) => T

export const fixed = {
    position: 'absolute',
    rotationCenter: 'self',
    draggable: false,
    selectable: false,
    resizable: false,
    rotatable: false,
    hotLines: false,
    showPorts: true,
} as const
export const currentFitting = { ...fixed, finish: 'current' } as const
export const currentPipe = {
    ...currentFitting,
    phase: 0,
    flowDuration: 5800,
} as const

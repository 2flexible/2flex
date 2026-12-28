export const initalXY = { x: 0, y: 0 }

export const initialCorners = {
    topLeft: initalXY,
    topRight: initalXY,
    bottomLeft: initalXY,
    bottomRight: initalXY,
}

export const intiBoxCords = { x: 0, y: 0, width: 0, height: 0 }

export const HOT_LINE_BLOCK_NAME = '__hot_line_hidden'

export const OVERFLOW_X_SCROLL_BAR_BLOCK_NAME = '__overflow_x_scroll_bar_hidden'

export const OVERFLOW_Y_SCROLL_BAR_BLOCK_NAME = '__overflow_y_scroll_bar_hidden'

export const OVERFLOW_AREA_GAP = 15

export const HELPER_BLOCK_NAMES = [
    OVERFLOW_X_SCROLL_BAR_BLOCK_NAME,
    OVERFLOW_Y_SCROLL_BAR_BLOCK_NAME,
    HOT_LINE_BLOCK_NAME,
]

export const TEXT_EDITABLE_RUNNING_EVENT = 'text-editable'
export const SELECTABLE_RUNNING_EVENT = 'selecting'
export const RESIZABLE_RUNNING_EVENT = 'resizing'
export const DRAGGABLE_RUNNING_EVENT = 'dragging'
export const ROTATABLE_RUNNING_EVENT = 'rotating'
export const OVERFLOW_X_SCROLL_RUNNING_EVENT = 'overflow-x-scrolling'
export const OVERFLOW_Y_SCROLL_RUNNING_EVENT = 'overflow-y-scrolling'

export const RELATIVE_VALUE_PATTERN = /^-?\d*\.?\d+(%|rem|em|vh|vw)$/

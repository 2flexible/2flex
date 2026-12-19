import {
    type PipeJoinBlock,
    type PipePortId,
} from '../../blocks/utilities/PipeEndpoints'

/** Connects the equipment in the assembled SCADA plant. */
export function connectBoilerScada(
    equipment: ReadonlyMap<string, PipeJoinBlock>
): void {
    const join = (
        ownerName: string,
        side: PipePortId,
        targetName: string,
        targetSide: PipePortId
    ) => {
        const owner = equipment.get(ownerName)
        const target = equipment.get(targetName)
        if (!owner || !target || !owner.joinEndpoint(side, target, targetSide))
            throw new Error(
                `[2flex] Could not join the boiler plant joint "${ownerName}" at "${side}" to "${targetName}".`
            )
    }

    // Cold water and feedwater pumps.
    join('cold-water-riser', 'left', 'cold-water-top-turn', 'bottom')
    join('cold-water-riser', 'right', 'cold-water-bottom-turn', 'right')
    join('deaerator-return-riser', 'left', 'deaerator-return-tee', 'bottom')
    join('deaerator-return-riser', 'right', 'deaerator-return-valve', 'right')
    join('deaerator-return-inlet', 'left', 'deaerator-lower-turn', 'right')
    join('deaerator-return-inlet', 'right', 'deaerator', 'lower-left')
    join('cold-water-inlet', 'left', 'cold-water-top-turn', 'right')
    join('cold-water-inlet', 'right', 'deaerator', 'upper-left')
    join(
        'deaerator-outlet-header',
        'left',
        'deaerator-outlet-upper-turn',
        'right'
    )
    join('deaerator-outlet-header', 'right', 'deaerator-outlet-tee', 'bottom')
    join('bypass-riser', 'left', 'pump-bypass-tee', 'bottom')
    join('bypass-riser', 'right', 'bypass-lower-turn', 'right')
    join('bypass-meter-outlet', 'left', 'feedwater-meter', 'right')
    join('bypass-meter-outlet', 'right', 'bypass-return-valve', 'left')
    join('pump-return-riser', 'left', 'pump-discharge-turn', 'right')
    join('pump-return-riser', 'right', 'pump-return-turn', 'bottom')
    join('feedwater-rise', 'left', 'feedwater-upstream-tee', 'bottom')
    join('feedwater-rise', 'right', 'bypass-branch-tee', 'left')

    // Steam headers and drum feedwater.
    join('deaerator-steam-riser', 'left', 'deaerator-steam-rise-turn', 'bottom')
    join('deaerator-steam-riser', 'right', 'outer-steam-left-turn', 'bottom')
    join('steam-main-header', 'left', 'outer-steam-left-turn', 'right')
    join('steam-main-header', 'right', 'outer-steam-right-turn', 'bottom')
    join('feedwater-return-header', 'left', 'feedwater-branch-tee', 'bottom')
    join('feedwater-return-header', 'right', 'feedwater-return-turn', 'right')
    join('bypass-return-riser', 'left', 'bypass-return-turn', 'bottom')
    join('bypass-return-riser', 'right', 'feedwater-steam-tee', 'bottom')
    join('bypass-branch-outlet', 'left', 'bypass-control-valve', 'right')
    join('bypass-branch-outlet', 'right', 'bypass-return-turn', 'right')
    join('drum-feedwater-inlet', 'left', 'drum-feedwater-valve', 'right')
    join('drum-feedwater-inlet', 'right', 'boiler-drum', 'upper-left')
    join('steam-pressure-header', 'left', 'feedwater-steam-tee', 'right')
    join('steam-pressure-header', 'right', 'steam-header-merge', 'bottom')

    // Natural gas, pilot and oil fuel trains.
    join('gas-incoming', 'right', 'gas-service-valve', 'left')
    join('gas-service-header', 'left', 'gas-service-valve', 'right')
    join('gas-service-header', 'right', 'gas-isolation', 'left')
    join('gas-isolation-header', 'left', 'gas-isolation', 'right')
    join('gas-isolation-header', 'right', 'gas-train-tee', 'right')
    join('pilot-riser', 'left', 'gas-train-tee', 'bottom')
    join('pilot-riser', 'right', 'pilot-feed-turn', 'bottom')
    join('gas-regulator-outlet', 'left', 'gas-regulator', 'right')
    join('gas-regulator-outlet', 'right', 'gas-burner-valve', 'left')
    join('pilot-regulator-inlet', 'left', 'pilot-feed-turn', 'right')
    join('pilot-regulator-inlet', 'right', 'pilot-regulator', 'left')
    join('pilot-burner-inlet', 'left', 'pilot-regulator', 'right')
    join('pilot-burner-inlet', 'right', 'burner', 'left')
    join('oil-incoming', 'right', 'oil-service-valve', 'left')
    join('oil-service-header', 'left', 'oil-service-valve', 'right')
    join('oil-service-header', 'right', 'oil-isolation', 'left')
    join('oil-isolation-header', 'left', 'oil-isolation', 'right')
    join('oil-isolation-header', 'right', 'oil-burner-valve', 'left')
    join('oil-burner-header', 'left', 'oil-burner-valve', 'right')
    join('oil-burner-header', 'right', 'oil-burner-turn', 'right')
    join('oil-burner-inlet', 'left', 'oil-burner-turn', 'bottom')
    join('oil-burner-inlet', 'right', 'burner', 'bottom-right')

    // Flue connections and stack.
    join('drum-exhaust-inlet', 'left', 'boiler-drum', 'upper-right')
    join('drum-exhaust-inlet', 'right', 'flue-upper-drum-tee', 'bottom')
    join('stack-inlet', 'left', 'flue-stack-inlet-turn', 'right')
    join('stack-inlet', 'right', 'stk-01', 'upper-left')
    join('drum-exhaust-return', 'left', 'boiler-drum', 'lower-right')
    join('drum-exhaust-return', 'right', 'flue-lower-drum-tee', 'bottom')
    join('flue-main-riser', 'left', 'flue-upper-drum-tee', 'right')
    join('flue-main-riser', 'right', 'flue-lower-drum-tee', 'left')
    join('stack-outlet', 'left', 'flue-stack-outlet-tee', 'bottom')
    join('stack-outlet', 'right', 'stk-01', 'lower-left')
    join('flue-lower-riser', 'left', 'flue-lower-drum-tee', 'right')
    join('flue-lower-riser', 'right', 'flue-stack-outlet-tee', 'right')
    join('burner-exhaust-rise', 'left', 'flue-stack-outlet-tee', 'left')
    join('burner-exhaust-rise', 'right', 'burner', 'top')

    // Burner gas connection.
    join('gas-burner-inlet', 'left', 'gas-burner-turn', 'bottom')
    join('gas-burner-inlet', 'right', 'burner', 'bottom-left')
    join('gas-burner-header', 'left', 'gas-burner-valve', 'right')
    join('gas-burner-header', 'right', 'gas-burner-turn', 'right')

    // Feedwater circuit links.
    join('cold-water-lower-run', 'left', 'cold-water-bottom-turn', 'bottom')
    join('cold-water-lower-run', 'right', 'deaerator-return-tee', 'right')
    join('deaerator-valve-riser', 'left', 'deaerator-return-valve', 'left')
    join('deaerator-valve-riser', 'right', 'deaerator-lower-turn', 'bottom')
    join('pump-header-link', 'left', 'deaerator-return-tee', 'left')
    join('pump-header-link', 'right', 'pump-bypass-tee', 'left')
    join('pump-isolation-inlet', 'left', 'pump-bypass-tee', 'right')
    join('pump-isolation-inlet', 'right', 'feedwater-isolation', 'left')
    join('pump-one-inlet', 'left', 'feedwater-isolation', 'right')
    join('pump-one-inlet', 'right', 'fwp-01', 'left')
    join('pump-one-outlet', 'left', 'fwp-01', 'right')
    join('pump-one-outlet', 'right', 'feedwater-upstream-tee', 'right')
    join('pump-two-inlet', 'left', 'feedwater-upstream-tee', 'left')
    join('pump-two-inlet', 'right', 'fwp-02', 'left')
    join('pump-two-outlet', 'left', 'fwp-02', 'right')
    join('pump-two-outlet', 'right', 'pump-discharge-turn', 'bottom')
    join('bypass-valve-inlet', 'left', 'bypass-lower-turn', 'bottom')
    join('bypass-valve-inlet', 'right', 'bypass-isolation', 'left')
    join('bypass-meter-inlet', 'left', 'bypass-isolation', 'right')
    join('bypass-meter-inlet', 'right', 'feedwater-meter', 'left')
    join('bypass-return', 'left', 'bypass-return-valve', 'right')
    join('bypass-return', 'right', 'pump-return-turn', 'right')
    join('bypass-branch-inlet', 'left', 'bypass-branch-tee', 'bottom')
    join('bypass-branch-inlet', 'right', 'bypass-control-valve', 'left')
    join('feedwater-mid-riser', 'left', 'bypass-branch-tee', 'right')
    join('feedwater-mid-riser', 'right', 'feedwater-branch-tee', 'left')
    join('drum-feedwater-riser', 'left', 'feedwater-return-turn', 'bottom')
    join('drum-feedwater-riser', 'right', 'drum-feedwater-turn', 'bottom')
    join('drum-valve-inlet', 'left', 'drum-feedwater-turn', 'right')
    join('drum-valve-inlet', 'right', 'drum-feedwater-valve', 'left')
    join('upper-valve-riser', 'left', 'feedwater-branch-tee', 'right')
    join('upper-valve-riser', 'right', 'upper-valve-inlet-turn', 'bottom')
    join('upper-valve-inlet', 'left', 'upper-valve-inlet-turn', 'right')
    join('upper-valve-inlet', 'right', 'upper-feedwater-valve', 'left')
    join('upper-valve-outlet', 'left', 'upper-feedwater-valve', 'right')
    join('upper-valve-outlet', 'right', 'upper-valve-outlet-turn', 'right')
    join('upper-valve-return', 'left', 'upper-valve-outlet-turn', 'bottom')
    join('upper-valve-return', 'right', 'deaerator-outlet-tee', 'right')
    join('deaerator-outlet-neck', 'left', 'deaerator', 'lower-right')
    join(
        'deaerator-outlet-neck',
        'right',
        'deaerator-outlet-rise-turn',
        'right'
    )
    join(
        'deaerator-outlet-riser',
        'left',
        'deaerator-outlet-rise-turn',
        'bottom'
    )
    join(
        'deaerator-outlet-riser',
        'right',
        'deaerator-outlet-upper-turn',
        'bottom'
    )

    // Steam circuit links.
    join('steam-valve-inlet', 'left', 'deaerator-outlet-tee', 'left')
    join('steam-valve-inlet', 'right', 'steam-isolation-valve', 'left')
    join('steam-valve-outlet', 'left', 'steam-isolation-valve', 'right')
    join('steam-valve-outlet', 'right', 'steam-inner-left-turn', 'bottom')
    join('steam-inner-tee-inlet', 'left', 'steam-inner-left-turn', 'right')
    join('steam-inner-tee-inlet', 'right', 'feedwater-steam-tee', 'left')
    join('steam-drum-neck', 'left', 'steam-header-merge', 'right')
    join('steam-drum-neck', 'right', 'boiler-drum', 'top-left')
    join('deaerator-steam-neck', 'left', 'deaerator', 'upper-right')
    join('deaerator-steam-neck', 'right', 'deaerator-steam-rise-turn', 'right')
    join('steam-main-drop', 'left', 'outer-steam-right-turn', 'right')
    join('steam-main-drop', 'right', 'steam-header-merge', 'left')

    // Exhaust and draft links.
    join('drum-exhaust-neck', 'left', 'boiler-drum', 'top-right')
    join('drum-exhaust-neck', 'right', 'exhaust-outlet-turn', 'bottom')
    join('capped-exhaust-inlet', 'left', 'exhaust-outlet-turn', 'right')
    join('capped-exhaust-inlet', 'right', 'capped-exhaust', 'left')
    join('forced-draft-discharge', 'left', 'forced-draft-fan', 'right')
    join('forced-draft-discharge', 'right', 'boiler-drum', 'lower-left')
    join('flue-upper-riser', 'left', 'flue-stack-inlet-turn', 'bottom')
    join('flue-upper-riser', 'right', 'flue-upper-drum-tee', 'left')

    // Gas regulator supply.
    join('gas-regulator-inlet', 'left', 'gas-train-tee', 'left')
    join('gas-regulator-inlet', 'right', 'gas-regulator', 'left')
}

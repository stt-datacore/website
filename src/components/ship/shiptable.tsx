import React from 'react';
import { Checkbox, Dropdown, DropdownItemProps, Table } from 'semantic-ui-react';

import { GlobalContext } from '../../context/globalcontext';
import { PlayerBuffMode } from '../../model/player';
import { Ship, ShipInUse } from '../../model/ship';
import { omniSearchFilter } from '../../utils/omnisearch';
import { AllBosses, getBosses, getShipsInUse, mergeRefShips } from '../../utils/shiputils';
import { useStateWithStorage } from '../../utils/storage';
import CONFIG from '../CONFIG';
import { CrewBuffModes, RarityFilter } from '../crewtables/commonoptions';
import { ShipAbilityPicker, ShipOwnership, TraitPicker, TriggerPicker } from '../crewtables/shipoptions';
import { ShipHoverStat, ShipTarget } from '../hovering/shiphoverstat';
import { ITableConfigRow, SearchableTable } from '../searchabletable';
import { formatShipScore } from './utils';
import { BossDetails, BossScore, CrewMember } from '../../model/crew';
import { BossShip } from '../../model/boss';
import { OptionsPanelFlexColumn, OptionsPanelFlexRow } from '../stats/utils';
import { AvatarView } from '../item_presenters/avatarview';
import { CrewHoverStat } from '../hovering/crewhoverstat';
import { gradeToColor, numberToGrade, prettyObtained } from '../../utils/crewutils';
import { useNavigate } from 'react-router-dom';

type ShipTableProps = {
	pageId: string;
	customList?: Ship[];
	event_ships?: string[];
	high_bonus?: string[];
	event_ship_traits?: string[];
	mode: 'all' | 'owned';
	hideTools?: boolean
	tierLabel?: string;
	tierDescending?: boolean;
	tierColor?: boolean
};

type TestDetails = {
	division: string,
	mode: 'fbb' | 'arena',
	boss?: BossShip,
	crew: CrewMember[]
}

type ActiveDetails = {
	ship: Ship
	mode: 'fbb' | 'arena',
	boss?: string
}

type Ownership = 'owned' | 'unowned' | 'maxed' | 'unmaxed';

export const ShipTable = (props: ShipTableProps) => {
	const globalContext = React.useContext(GlobalContext);
	const navigate = useNavigate();

	const { all_ships, portal_log } = globalContext.core;
	const { playerData, playerShips } = globalContext.player;
	const { t, SHIP_TRAIT_NAMES } = globalContext.localized;
	const { mode, pageId, event_ships, high_bonus, event_ship_traits, customList, hideTools, tierLabel, tierDescending, tierColor } = props;

	const [rarityFilter, setRarityFilter] = useStateWithStorage<number[] | undefined>(`${pageId}/ship_table_filter/rarity`, undefined);
	const [grantFilter, setGrantFilter] = useStateWithStorage<string[] | undefined>(`${pageId}/ship_table_filter/grant`, undefined);
	const [abilityFilter, setAbilityFilter] = useStateWithStorage<string[]>(`${pageId}/ship_table_filter/ability`, []);
	const [traitFilter, setTraitFilter] = useStateWithStorage<string[] | undefined>(`${pageId}/ship_table_filter/trait`, undefined);
	const [onlyUsed, setOnlyUsed] = useStateWithStorage(`${pageId}/ship_table_filter/only_used`, false);
	const [ownership, setOwnership] = useStateWithStorage<Ownership | undefined>(`${pageId}/ship_table_filter/ownership`, undefined);
	const [shipsInUse, setShipsInUse] = React.useState<ShipInUse[] | undefined>(undefined);
	const [buffMode, setBuffMode] = React.useState<PlayerBuffMode>('player');
	const [showRanks, setShowRanks] = useStateWithStorage<boolean>(`${pageId}/ship_table_show_ranks`, true);
	const [ships, setShips] = React.useState<Ship[]>([]);
	const [minOpts, setMinOpts] = React.useState<DropdownItemProps[] | undefined>(undefined);
	const [minSeats, setMinSeats] = useStateWithStorage<number | undefined>(`${pageId}/ship_table_filter/min_seats`, undefined);
	const [breakoutBosses, setBreakoutBosses] = useStateWithStorage<boolean>(`${pageId}/ship_table_filter/breakout_bosses`, false);
	const [activeMode, setActiveMode] = React.useState<ActiveDetails | undefined>();

	React.useEffect(() => {
		if (!!playerData && customList !== undefined) {
			setShips(customList);
			setShipsInUse(shipsInUse);
		}
		else if (playerShips?.length && !!playerData && mode === 'owned') {
			const merged = playerShips.filter(f => f.owned);
			const shipsInUse = getShipsInUse(globalContext.player);
			setShips(merged?.filter(f => event_ships?.includes(f.symbol) ?? true).map(m => createEventShip(m)).sort((a, b) => !!event_ships?.length ? b.antimatter - a.antimatter : 0));
			setShipsInUse(shipsInUse);
		}
		else {
			const buffs = (() => {
				if (buffMode === 'max') return globalContext.maxBuffs;
				else if (!!playerShips && buffMode === 'player') return globalContext.player.buffConfig;
				return undefined;
			})();
			const coreships = mergeRefShips(all_ships, [], SHIP_TRAIT_NAMES, false, false, buffs)
				.map((ship) => {
					if (playerShips) {
						let owned = playerShips.find(f => f.symbol === ship.symbol);
						ship.level = owned?.level ?? 0;
						ship.owned = !!owned && owned?.level != 0;
					}
					return ship;
				});
			setShips(coreships?.filter(f => event_ships?.includes(f.symbol) ?? true).map(m => createEventShip(m)).sort((a, b) => !!event_ships?.length ? b.antimatter - a.antimatter : 0));
			setShipsInUse(undefined);
		}
	}, [playerData, event_ships, SHIP_TRAIT_NAMES, all_ships, mode, buffMode, customList]);

	React.useEffect(() => {
		let stations = [...new Set(ships.map(r => r.battle_stations?.length)) ?? []].filter(n => n !== undefined);
		let opts = [] as DropdownItemProps[];
		for (let sta of stations) {
			opts.push({
				key: `bs_${sta}`,
				value: sta,
				text: `${sta}`
			});
		}
		setMinOpts(opts);
		if (minSeats && !opts.some(o => o.value === minSeats)) setMinSeats(undefined);
	}, [ships]);

	const filteredShips = React.useMemo(() => {
		let last_portal = portal_log.length ? new Date(portal_log[portal_log.length - 1].date) : undefined;

		const result = ships.filter((ship) => {
			ship.ranks ??= {} as any;
			ship.ranks!.overall ??= 0;
			ship.ranks!.arena ??= 0;
			ship.ranks!.fbb ??= 0;
			if (last_portal && ship.date_added) {
				ship.date_added = new Date(ship.date_added);
				ship.in_portal = ship.date_added.getTime() <= last_portal.getTime();
			}
			if (rarityFilter && !!rarityFilter?.length && !rarityFilter.some((r) => ship.rarity === r)) return false;
			if (grantFilter && !!grantFilter?.length && !ship.actions?.some((action) => grantFilter.some((gf) => Number.parseInt(gf) === action.status))) return false;
			if (abilityFilter && !!abilityFilter?.length && !ship.actions?.some((action) => abilityFilter.some((af) => action.ability?.type.toString() === af))) return false;
			if (traitFilter && !!traitFilter?.length && !ship.traits?.some((trait) => traitFilter.includes(trait))) return false;
			if (mode === 'all' && !!playerShips) {
				if (ownership === 'owned' && !ship.owned) return false;
				else if (ownership === 'maxed' && (!ship.owned || ship.level !== ship.max_level)) return false;
				else if (ownership === 'unmaxed' && (!ship.owned || ship.level === ship.max_level)) return false;
				else if (ownership === 'unowned' && ship?.owned) return false;
			}
			if (mode === 'owned') {
				if (onlyUsed && shipsInUse?.length) {
					return shipsInUse.some(usage => usage.ship.id === ship.id);
				}
			}
			if (minSeats && ship.battle_stations?.length && ship.battle_stations.length < minSeats) return false;
			return true;
		});
		return result;
	}, [ships, shipsInUse, rarityFilter, grantFilter, abilityFilter, traitFilter, ownership, onlyUsed, mode, buffMode, minSeats]);

	const bosses = React.useMemo(() => {
		let newbosses = [] as BossShip[];
		if (breakoutBosses) {
			let distinct = [...new Set(AllBosses.map(m => m.symbol || '')) ];
			distinct.sort();

			for (let symbol of distinct) {
				let boss = AllBosses.find(f => f.symbol === symbol);
				if (boss) {
					if ((boss as any).ship_name) boss.name = boss['ship_name'];
					if (boss?.name) {
						newbosses.push(boss);
					}
				}
			}
		}
		return newbosses;
	}, [breakoutBosses]);

	const tableConfig = React.useMemo(() => {
		let bb = [] as ITableConfigRow[];

		if (breakoutBosses) {
			let distinct = [...new Set(AllBosses.map(m => m.symbol || '')) ];
			distinct.sort();
			for (let symbol of distinct) {
				let boss = AllBosses.find(f => f.symbol === symbol);
				if (boss && boss['ship_name']) boss.name = boss['ship_name'];
				if (boss?.name) {
					bb.push(
						{
							width: 1, column: 'ranks.scores.ship.bosses.' + boss.symbol,
							title: boss.name,
							reverse: true,
							customCompare: (a: Ship, b: Ship) => {
								let aboss = a.ranks?.bosses?.find(f => f.boss === boss.symbol);
								let bboss = b.ranks?.bosses?.find(f => f.boss === boss.symbol);
								if (!aboss && !bboss) return 0;
								else if (!aboss) return -1;
								else if (!bboss) return 1;
								return aboss.score - bboss.score;
							}
						}
					);
				}
			}
		}
		const conf = [
			{ width: 3, column: 'name', title: t('ship.ship') },
		] as ITableConfigRow[];

		if (tierLabel) {
			conf.push(
				{ width: 1, column: 'tier', title: tierLabel, reverse: !!tierDescending },
			);
		}

		conf.push(
			{ width: 1, column: 'ranks.overall', title: t('rank_names.ship_rank'), reverse: true },
			{ width: 1, column: 'ranks.arena', title: t('rank_names.arena_rank'), reverse: true },
			{ width: 1, column: 'ranks.fbb', title: t('rank_names.fbb_rank'), reverse: true },
			...bb,
			{
				width: 1, column: 'compat_score', title: t('ship.compat_score'), reverse: true,
				customCompare: (a, b) => (a.ranks.extra?.compat_score ?? 0) - (b.ranks.extra?.compat_score ?? 0)
			},
			{ width: 1, column: 'antimatter', title: t('ship.antimatter'), reverse: true },
			{ width: 1, column: 'accuracy', title: t('ship.accuracy'), reverse: true },
			{ width: 1, column: 'attack', title: t('ship.attack'), reverse: true },
			{ width: 1, column: 'evasion', title: t('ship.evasion'), reverse: true },
			{ width: 1, column: 'hull', title: t('ship.hull'), reverse: true },
			{ width: 1, column: 'shields', title: t('ship.shields'), reverse: true },
			{
				width: 1, column: 'dps', title: t('ship.dps'), reverse: false
			},
			{
				width: 1, column: 'crit_bonus', title: t('ship.crit_bonus'), reverse: false
			},
			{
				width: 1, column: 'crit_chance', title: t('ship.crit_rating'), reverse: false,
			},
			{
				width: 1,
				column: 'level',
				title: t('ship.level'),
				reverse: true,
				customCompare: (a, b) => {
					let r = (a.max_level ?? 0) - (b.max_level ?? 0);
					if (!r) r = (a.level ?? 0) - (b.level ?? 0);
					return r;
				}
			},
			{
				width: 1, column: 'date_added', title: t('base.release_date'), reverse: true,
				customCompare: (a: Ship, b: Ship) => {
					if (!a.date_added && !b.date_added) return 0;
					if (!a.date_added) return -1;
					if (!b.date_added) return 1;
					if (typeof a.date_added === 'string') {
						a.date_added = new Date(a.date_added);
					}
					if (typeof b.date_added === 'string') {
						b.date_added = new Date(b.date_added);
					}
					return a.date_added.getTime() - b.date_added.getTime();
				}
			},
			{
				width: 1, column: 'in_portal', title: t('base.in_portal')
			}
		);
		if (!showRanks) {
			if (!!tierLabel) conf.splice(2, 4);
			else conf.splice(1, 4);
		}
		return conf;
	}, [showRanks, t, breakoutBosses]);

	return (<div>
		{!event_ships?.length && !hideTools &&
			<div style={{
				display: "flex",
				flexDirection: "column",
				gap: "0.5em",
				marginBottom: '0.5em'
			}}>
				<div style={{
					display: "flex",
					flexDirection: "row",
					gap: "0.5em",
					flexWrap: 'wrap',
					alignItems: 'center'
				}}>
					<RarityFilter
						altTitle={t('hints.filter_ship_rarity')}
						rarityFilter={rarityFilter ?? []}
						setRarityFilter={setRarityFilter}
					/>
					<TriggerPicker grants={true} altTitle={t('hints.filter_ship_grants')} selectedTriggers={grantFilter} setSelectedTriggers={(value) => setGrantFilter(value as string[])} />
					<ShipAbilityPicker ship={true} selectedAbilities={abilityFilter} setSelectedAbilities={(value) => setAbilityFilter(value as string[])} />
					<TraitPicker ship={true} selectedTraits={traitFilter} setSelectedTraits={(value) => setTraitFilter((value as string[] ?? []).filter(v => !!v?.trim()))} />
					{mode === 'all' && <CrewBuffModes buffMode={buffMode} setBuffMode={(e) => setBuffMode(e || 'none')} playerAvailable={!!playerShips} />}
					{!!playerShips && mode === 'all' && <ShipOwnership selectedValue={ownership} setSelectedValue={setOwnership} />}
					{!!minOpts && (
						<Dropdown
							placeholder={t('hints.min_battle_stations')}
							selection
							clearable
							options={minOpts}
							value={minSeats}
							onChange={(e, { value }) => setMinSeats(value as number | undefined)}
							/>
					)}
					<Checkbox
						onChange={(e, { checked }) => setShowRanks(!!checked)}
						checked={showRanks}
						label={t('crew_views.scoring')}
					/>
					<div style={{margin: '0 1em'}}>
						<Checkbox label={t('rank_boss.break_out')}
							checked={!!breakoutBosses}
							onChange={(e, { checked }) => setBreakoutBosses(!!checked)}
						/>
					</div>
				</div>
			</div>}
		{!event_ships?.length && !!playerShips && mode === 'owned' && !hideTools &&
			<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: '1em', margin: '1em 0' }}>
				<Checkbox label={t('ship.show.only_in_use')} checked={onlyUsed ?? false} onChange={(e, { checked }) => setOnlyUsed(checked as boolean)} />
			</div>}
		{!!event_ships?.length && !hideTools &&
			<div>
				<div style={{ margin: '0.25em 0' }}>
					<b>{t('base.featured_ships{{:}}')} </b>&nbsp;{high_bonus?.map(sym => ships.find(f => f.symbol === sym)?.name || '').join(", ")}
				</div>
				<div style={{ margin: '0.25em 0' }}>
					<b>{t('base.featured_traits{{:}}')} </b>&nbsp;{event_ship_traits?.map(sym => SHIP_TRAIT_NAMES[sym]).join(", ")}
				</div>
			</div>
		}
		<SearchableTable
			tableStyle={{overflowX: 'auto'}}
			id={`${pageId}/ship_table`}
			hideExplanation={true}
			data={filteredShips}
			config={tableConfig}
			renderTableRow={renderTableRow}
			filterRow={filterRow}
		/>
		<ShipHoverStat targetGroup={`${pageId}/ship_hover`} />
		<CrewHoverStat targetGroup={`${pageId}/crew_hover`} />
	</div>);

	function printUsage(ship: Ship) {
		let usages = shipsInUse?.filter(f => f.ship.id === ship.id);
		let texts = [] as React.ReactNode[];
		if (usages?.length) {
			for (let usage of usages) {
				if (usage.battle_mode.startsWith('fbb')) {
					texts.push(<a onClick={() => navigate(`/ship/${ship.symbol}/${usage.battle_mode}/${usage.rarity}`)} style={{ color: CONFIG.RARITIES[usage.rarity - 1].color, cursor: 'pointer' }}>{`${usage.boss || t(`ship.fbb`)} ${usage.rarity}*`}</a>);
				}
				else if (usage.battle_mode === 'pvp') {
					texts.push(<a onClick={() => navigate(`/ship/${ship.symbol}/${usage.battle_mode}/${usage.rarity}`)} style={{ color: CONFIG.RARITIES[usage.rarity].color, cursor: 'pointer' }}>{`${t('ship.pvp')}: ${t(`ship.pvp_divisions.${usage.pvp_division}`)}`}</a>);
				}
			}
		}
		if (!texts.length) return <></>
		return texts.reduce((p, n) => p ? <>{p}<br />{n}</> : n)
	}

	function createEventShip(ship: Ship) {
		if (!event_ships) return ship;
		ship = structuredClone(ship);
		if (high_bonus?.includes(ship.symbol)) {
			ship.antimatter += 500;
		}
		else {
			let traits = ship.traits?.filter(f => event_ship_traits?.includes(f))?.length ?? 0;
			ship.antimatter += (100 * traits);
		}
		ship.dps = Math.ceil(ship.attacks_per_second * ship.attack);
		return ship;
	}

	function filterRow(row: Ship, filter: any, filterType?: string) {
		return omniSearchFilter(row, filter, filterType, ['name', 'flavor', {
			field: 'traits',
			customMatch: (value, text) => {
				return (value as Ship).traits?.some(t => SHIP_TRAIT_NAMES[t].toLowerCase().includes(text.toLowerCase())) ||
					(value as Ship).traits_hidden?.some(t => t.toLowerCase().includes(text.toLowerCase())) || false;
			}
		}]);
	}

	function renderTableRow(ship: Ship, idx?: number) {
		const navToShip = (ship: Ship) => {
			navigate('/ship/' + ship.symbol);
		}

		let pship = mode === 'all' ? playerShips?.find(f => f.symbol === ship.symbol) : undefined;
		let activated = activeMode && activeMode.ship === ship;

		return (<Table.Row key={idx}>
			<Table.Cell>
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: '60px auto',
						gridTemplateAreas: `'icon stats' 'icon description' 'icon usages'`,
						gridGap: '1px',
						minWidth: '230px'
					}}
				>
					<div style={{ gridArea: 'icon', cursor: "pointer" }} onClick={(e) => navToShip(ship)}>
						<ShipTarget inputItem={ship} targetGroup={`${pageId}/ship_hover`}>
							<img width={48} src={`${process.env.VITE_ASSETS_URL}${ship.icon?.file.slice(1).replace('/', '_')}.png`} />
						</ShipTarget>
					</div>
					<div style={{ gridArea: 'stats', cursor: "pointer" }} onClick={(e) => navToShip(ship)}>
						<span style={{ fontWeight: 'bolder', fontSize: '1.25em' }}>{ship.name}</span>
					</div>
					<div style={{ gridArea: 'description' }}>{ship.traits?.map(trait => SHIP_TRAIT_NAMES[trait]).join(', ')}</div>
					<div style={{ gridArea: 'usages', fontWeight: 'bold' }}>{printUsage(ship)}</div>
				</div>
			</Table.Cell>
			{!!tierLabel && (
				<Table.Cell>
					{!tierColor && <div>{ship.tier}</div>}
					{!!tierColor && <div style={{color: gradeToColor(ship.tier!/100)}}>{ship.tier}</div>}
				</Table.Cell>
			)}
			{showRanks && <>
				<Table.Cell>
					<div style={{ display: 'flex' }}>
						{formatShipScore('ship', ship.ranks?.overall, t)}
					</div>
					<div>
						#{ship.ranks!.overall_rank}
					</div>
				</Table.Cell>
				<Table.Cell style={{cursor: activated ? 'zoom-in' : 'zoom-out'}}
							onClick={() => activated ? setActiveMode(undefined) : setActiveMode({ ship, mode: 'arena'})}>
					<div style={{ display: 'flex' }}>
						{formatShipScore('ship', ship.ranks?.arena, t)}
					</div>
					<div>
						#{ship.ranks!.arena_rank}
					</div>
					{activated && activeMode?.mode === 'arena' && <div>
						{printTestCrew(ship)}
					</div>}
				</Table.Cell>
				<Table.Cell style={{cursor: activated ? 'zoom-in' : 'zoom-out'}}
							onClick={() => activated ? setActiveMode(undefined) : setActiveMode({ ship, mode: 'fbb', boss: 'all' })}>
					<div style={{ display: 'flex' }}>
						{formatShipScore('ship', ship.ranks?.fbb, t)}
					</div>
					<div>
						#{ship.ranks!.fbb_rank}
					</div>
					{activated && activeMode?.mode === 'fbb' && activeMode?.boss === 'all' && <div>
						{printTestCrew(ship, 'all')}
					</div>}
				</Table.Cell>
			</>}
			{breakoutBosses && (<>
				{bosses.map((boss, idx) => {
					let rank = ship.ranks?.bosses?.find(f => f.boss === boss.symbol);
					let isActive = activeMode && activeMode.ship === ship && activeMode.mode === 'fbb' && activeMode.boss === boss.symbol;

					const toggle = () => {
						if (isActive) {
							setActiveMode(undefined);
						}
						else {
							setActiveMode({
								ship,
								mode: 'fbb',
								boss: boss.symbol
							});
						}
					}

					if (rank) {
						return (
							<Table.Cell key={`${boss.symbol}_+${idx}`}
								style={{cursor: isActive ? 'zoom-in' : 'zoom-out'}}
								onClick={() => toggle()}
							>
								{!!ship?.ranks && formatShipScore(ship?.ranks.kind, rank.score, t)}
								#{rank.rank}
								{isActive && printTestCrew(ship, boss.symbol)}
							</Table.Cell>
						)
					}
					else {
						return (
							<Table.Cell key={`${boss.symbol}_+${idx}`}>
								{t('global.na')}
							</Table.Cell>
						)
					}
				})}
			</>)}
			{showRanks && <>
				<Table.Cell>
					<div style={{
						color: gradeToColor(ship.ranks?.extra?.compat_score ?? 0)
					}}>
						{numberToGrade(ship.ranks?.extra?.compat_score ?? 0)}<br />
						{formatcompat(ship.ranks?.extra?.compat_score ?? 0)}
					</div>
				</Table.Cell>
			</>}
			<Table.Cell>{printShipValue(ship, "antimatter", pship)}</Table.Cell>
			<Table.Cell>{printShipValue(ship, "accuracy", pship)}</Table.Cell>
			<Table.Cell>{printShipValue(ship, "attack", pship)} ({printShipValue(ship, "attacks_per_second", pship)}/s)</Table.Cell>
			<Table.Cell>{printShipValue(ship, "evasion", pship)}</Table.Cell>
			<Table.Cell>{printShipValue(ship, "hull", pship)}</Table.Cell>
			<Table.Cell>{printShipValue(ship, "shields", pship)} {printShipValue(ship, "shield_regen", pship, true)}</Table.Cell>
			<Table.Cell>{printShipValue(ship, "dps", pship)}</Table.Cell>
			<Table.Cell>{printShipValue(ship, "crit_bonus", pship)}</Table.Cell>
			<Table.Cell>{printShipValue(ship, "crit_chance", pship)}</Table.Cell>
			{!!pship && <Table.Cell>
				{pship.level && <> {pship.level} / {pship.max_level} </>
					|| <>{pship.max_level}</>}
			</Table.Cell>}
			{!pship && <Table.Cell>
				{ship.level && <> {ship.level} / {ship.max_level} </>
					|| <>{ship.max_level}</>}
			</Table.Cell>}
			<Table.Cell>
				{ship.date_added?.toLocaleDateString() || ''}<br />
				{prettyObtained(ship, t, true)}
			</Table.Cell>
			<Table.Cell>
				{ship.in_portal ? t('global.yes') : t('global.no')}
			</Table.Cell>
		</Table.Row>)
	}

	function printShipValue(ship: Ship, value: keyof Ship, ownedShip?: Ship, addParens?: boolean) {
		if (ownedShip && ownedShip[value] !== ship[value]) {
			return (
				<div>
					<div>
						{!!addParens && '('}
						{ship[value]?.toLocaleString() || ''}
					</div>
					<div>
						<span style={{fontSize: '0.8em', fontStyle: 'italic', opacity: '0.8', color: 'lightblue'}}>
							{ownedShip[value]?.toLocaleString() || ''}
						</span>
						{!!addParens && ')'}
					</div>
				</div>
			)

		}
		else {
			return (
				<span>
					{!!addParens && '('}
					{ship[value]?.toLocaleString() || ''}
					{!!addParens && ')'}
				</span>
			)
		}
	}

	function printTestCrew(ship: Ship, fbb?: string, crew?: string[]) {
		let testDeets = findTestCrew(ship, fbb, crew);
		return testDeets.map(deet => {

			return (
				<div className={'ui label'} style={{width: '200px', margin: '1em 0'}} key={`__deet_head_${deet.boss?.ship_name}_${deet.division}`}>
					{!!fbb && <h4>{deet.boss?.ship_name} {deet.boss?.rarity}*</h4>}
					<div style={{...OptionsPanelFlexColumn, alignItems: 'flex-start', gap: '1em'}}>
						{deet.crew.map(c => {
							return (
								<div
									key={`__deet_boss_crew_${deet.boss?.symbol}_${deet.division}_${c.symbol}`}
									style={{...OptionsPanelFlexRow, justifyContent: 'flex-start', gap: '0.5em'}}>
									<AvatarView
										mode='crew'
										item={c}
										size={32}
										targetGroup={`${pageId}/crew_hover`}
										/>
									<span>
										{c.name}
									</span>
								</div>
							)
						})}
					</div>
				</div>
			)
		})
	}

	function findTestCrew(ship: Ship, fbb?: string, crew?: string[]) {
		let ecrew = [] as CrewMember[];
		if (globalContext.player.playerData) {
			ecrew = globalContext.player.playerData.player.character.crew.concat(globalContext.player.playerData.player.character.unOwnedCrew ?? []);
		}
		else {
			ecrew = globalContext.core.crew;
		}
		if (!ship.ranks?.bosses?.length) {
			console.warn(`${ship.symbol} has no bosses!`);
		}
		if (fbb && ship.ranks?.divisions.fbb_crew) {
			let bosses = getBosses(ship).filter(f => fbb === 'all' || f.symbol === fbb);
			if (bosses?.length) {
				return Object.entries(ship.ranks.divisions.fbb_crew).map(([division, crew]) => {
					return {
						division,
						mode: 'fbb',
						boss: bosses.find(f => f.id == Number(division)),
						crew: crew.map(symbol => ecrew.find(fc => fc.symbol === symbol)!)
					} as TestDetails;
				}).filter(f => !!f.boss);
			}
		}
		else if (ship.ranks?.divisions.arena_crew) {
			return Object.entries(ship.ranks.divisions.arena_crew).map(([division, crew]) => {
				return {
					division,
					mode: 'arena',
					crew: crew.map(symbol => ecrew.find(fc => fc.symbol === symbol)!)
				} as TestDetails;
			});
		}
		return [];
	}

	function formatcompat(n: number) {
		return Number((n * 100).toFixed(2))
	}
}

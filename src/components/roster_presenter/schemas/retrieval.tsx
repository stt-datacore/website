import React from 'react';
import {
	Label,
	SemanticCOLORS
} from 'semantic-ui-react';

import { MarketAggregation } from '../../../model/celestial';
import { CrewMember, MarketMinimum, PolestarMarkup } from '../../../model/crew';
import { KeystoneBase } from '../../../model/keystone';
import { TranslateMethod } from '../../../model/player';
import { GlobalContext } from '../../../context/globalcontext';
import { prettyObtained, printPortalStatus } from '../../../utils/crewutils';

import { printISM } from '../../retrieval/context';
import { TSortDirection } from '../../dataset_presenters/model';
import { prioritizedFieldsSort } from '../../dataset_presenters/utils';
import { CrewRetrievalLabel } from '../../dataset_presenters/elements/crewretrievallabel';
import { NumericDiff } from '../../dataset_presenters/elements/numericdiff';

import { IColumnSchemas, IDefinedSchemas, ISchemaContext, ISortFieldSchemas, TMarkupMethod } from '../model';
import { sortCrewByTiebreaker } from '../utils';

const RetrievalColumns: IColumnSchemas = {
	/* Minimum Retrieval Cost */
	'markup.retrieval.minimum.price': (context) => {
		const { id, t } = context;
		const title: string = 'Minimum Retrieval Cost';
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: RetrievalSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => <MinimumRetrievalCost crew={datum as CrewMember} />,
			demands: [
				{ id: 'deferred_market', onDemand: DemandMarket }
			]
		}
	},
	/* On Portal Update */
	'unique_polestar_combos_later': (context) => {
		const { id, t } = context;
		const title: string = 'On Portal Update';
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: RetrievalSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				const isNever: boolean = printPortalStatus(crew, t) === t('global.never');
				if (isNever) return <>N/A</>;
				return (
					<React.Fragment>
						<NumericDiff
							compare={{
								currentValue: crew.unique_polestar_combos_later?.length ?? 0,
								baselineValue: crew.unique_polestar_combos?.length ?? 0,
								showCurrentValue: true
							}}
							showNoChange
						/>
					</React.Fragment>
				);
			}
		}
	},
	/* Unique Retrievals */
	'unique_polestar_combos.length': (context) => {
		const { id, t } = context;
		const title: string = t('behold_helper.columns.unique_retrievals');
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: RetrievalSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => <UniqueRetrievals crew={datum as CrewMember} />,
			exports: [{
				customExport: (datum) => {
					const crew: CrewMember = datum as CrewMember;
					if (!crew.in_portal) return '';
					return (crew.unique_polestar_combos?.length ?? 0).toString();
				}
			}]
		}
	}
};

const RetrievalSorts: ISortFieldSchemas = {
	/* Minimum Retrieval Cost */
	'_sort:markup.retrieval.minimum.price': (context) => {
		const { id, t } = context;
		return {
			id,
			title: 'Minimum Retrieval Cost',
			customSort: (a, b, sortDirection) => {
				const sumOwned = (crew: CrewMember) => {
					return (crew.markup?.retrieval?.minimum?.combo ?? []).reduce((prev, curr) =>
						prev + curr.owned, 0
					);
				};
				return prioritizedFieldsSort(
					a as CrewMember,
					b as CrewMember,
					[
						{ id: 'markup.retrieval.minimum.price', firstSort: sortDirection },
						{ id: 'markup.retrieval.minimum.combo.length', firstSort: sortDirection },
						// Final tiebreaker always sorts by owned sum reversed sort
						{
							id: '_sort:minimum_owned',
							customSort: (a, b) => {
								if (sortDirection === 'descending')
									return sumOwned(a as CrewMember) - sumOwned(b as CrewMember);
								return sumOwned(b as CrewMember) - sumOwned(a as CrewMember);
							}
						}
					]
				);
			},
			demands: [
				{ id: 'deferred_market', onDemand: DemandMarket }
			]
		};
	},
	/* On Portal Update */
	'_sort:unique_polestar_combos_later': (context) => {
		const { id, t } = context;
		return {
			id,
			title: 'On Portal Update',
			firstSort: 'descending',
			customSort: (a, b, sortDirection) => sortCrewByRetrieval(a as CrewMember, b as CrewMember, sortDirection, true, t)
		};
	},
	/* Unique Retrievals */
	'_sort:unique_polestar_combos.length': (context) => {
		const { id, t } = context;
		return {
			id,
			title: t('behold_helper.columns.unique_retrievals'),
			firstSort: 'descending',
			customSort: (a, b, sortDirection) => sortCrewByRetrieval(a as CrewMember, b as CrewMember, sortDirection, false, t)
		};
	},
};

export const RetrievalSchemas: IDefinedSchemas = {
	columns: RetrievalColumns,
	sorts: RetrievalSorts
};

type UniqueRetrievalsProps = {
	crew: CrewMember;
};

const UniqueRetrievals = (props: UniqueRetrievalsProps) => {
	const { crew } = props;
	const comboCount: number = crew.unique_polestar_combos?.length ?? 0;
	return (
		<React.Fragment>
			{comboCount === 0 && <CrewRetrievalLabel crew={crew} />}
			{comboCount > 0 && <>{comboCount}</>}
		</React.Fragment>
	);
};

type MinimumRetrievalCostProps = {
	crew: CrewMember;
};

const MinimumRetrievalCost = (props: MinimumRetrievalCostProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { playerData } = globalContext.player;
	const { t } = globalContext.localized;
	const { crew } = props;

	if (!crew.unique_polestar_combos || crew.unique_polestar_combos.length === 0)
		return <>N/A</>;
	// Market data not found or not yet loaded
	if (!crew.markup?.retrieval) return <></>;
	if (!crew.markup.retrieval?.minimum) return <>Not viable</>;

	return (
		<React.Fragment>
			<div style={{ display: 'flex', justifyContent: 'center' }}>
				{printISM(crew.markup.retrieval.minimum.price, t)}
			</div>
			<div style={{ marginTop: '.5em', display: 'flex', justifyContent: 'center', gap: '1em' }}>
				{crew.markup?.retrieval?.minimum?.combo.map(polestar => (
					<div key={polestar.id}>
						{renderPolestarIcon(polestar)}
					</div>
				))}
			</div>
		</React.Fragment>
	);

	function renderPolestarIcon(polestar: PolestarMarkup): React.ReactNode {
		let labelColor: SemanticCOLORS | undefined = undefined;
		let fontColor: SemanticCOLORS | undefined = undefined;
		if (polestar.owned === 0) {
			labelColor = 'yellow';
			fontColor = 'black';
		}
		return (
			<div title={polestar.short_name}>
				<img
					src={`${process.env.VITE_ASSETS_URL}${polestar.icon.file.slice(1).replace(/\//g, '_')}`}
					width={24}
				/>
				{playerData && (
					<div>
						<Label color={labelColor}>
							<span style={{ color: fontColor }}>
								{polestar.owned}
							</span>
						</Label>
					</div>
				)}
			</div>
		);
	}
};

const DemandMarket = (context: ISchemaContext): Promise<TMarkupMethod> => {
	const { id, g } = context;
	const keystones = g.core.keystones;
	const itemsOwned = g.player.playerData?.forte_root.items;

	return new Promise<TMarkupMethod>((resolve, reject) => {
		fetch('https://datacore.app/api/celestial-market')
			.then(response => response.json())
			.then(market => {
				resolve(crew => markUpCrew(crew, market));
			})
			.catch(e => {
				reject({...e, id});
				console.log(e);
			});
	});

	function markUpCrew(crew: CrewMember, market: MarketAggregation): void {
		let minimum: MarketMinimum | undefined;
		if (crew.unique_polestar_combos) {
			const polestars: { [symbol: string]: PolestarMarkup } = {};
			let bestPrice: number = 0;
			let bestIndex: number = -1;
			crew.unique_polestar_combos.forEach((combo, idx) => {
				let comboViable: boolean = true;
				let comboPrice: number = 0;
				for (let i = 0; i < combo.length; i++) {
					const polestar: string = combo[i];
					if (!polestars[polestar]) {
						const keystone = keystones.find(k =>
							k.symbol === polestar || k.symbol === `${polestar.replace('crew_max_', '')}_keystone`
						);
						if (keystone) {
							const keystoneMarket = market[keystone.id];
							if (keystoneMarket) {
								polestars[polestar] = {
									...keystone,
									owned: itemsOwned?.find(item => item.id === keystone.id)?.quantity ?? 0,
									low: keystoneMarket.low,
									sell_count: keystoneMarket.sell_count
								};
							}
						}
					}
					if (!polestars[polestar] || (polestars[polestar].owned === 0 && polestars[polestar].sell_count === 0)) {
						comboViable = false;
						break;
					}
					if (polestars[polestar].owned === 0)
						comboPrice += polestars[polestar].low;
				}
				if (comboViable && (comboPrice < bestPrice || bestIndex === -1)) {
					bestPrice = comboPrice;
					bestIndex = idx;
				}
			});
			if (bestIndex >= 0) {
				minimum = {
					combo: crew.unique_polestar_combos[bestIndex].map(polestar => {
						return polestars[polestar];
					}).sort(sortPolestars),
					price: bestPrice
				};
			}
		}

		crew.markup = {...crew.markup, retrieval: { minimum } };
	}

	// Match in-game sort: traits first (alpha), then rarity, then skills (alpha)
	function sortPolestars(a: KeystoneBase, b: KeystoneBase): number {
		if (!a.filter && !b.filter) return 0;
		if (!a.filter) return -1;
		if (!b.filter) return 1;
		if (a.filter.type !== b.filter.type) {
			if (a.filter.type === 'trait')
				return -1;
			else if (b.filter.type === 'trait')
				return 1;
			return a.filter.type.localeCompare(b.filter.type);
		}
		return a.name.localeCompare(b.name);
	}
};

function sortCrewByRetrieval(aCrew: CrewMember, bCrew: CrewMember, sortDirection: TSortDirection, later: boolean, t: TranslateMethod): number {
	const countCombos = (crew: CrewMember, later: boolean = false) => {
		if (later) return crew.unique_polestar_combos_later?.length ?? 0;
		return crew.unique_polestar_combos?.length ?? 0;
	};

	const aIsNever: boolean = printPortalStatus(aCrew, t) === t('global.never');
	const bIsNever: boolean = printPortalStatus(bCrew, t) === t('global.never');

	// Exclusives will ALWAYS be listed LAST when sorting by later
	if (aIsNever && bIsNever) {
		if (sortDirection === 'descending')
			return prettyObtained(bCrew, t).localeCompare(prettyObtained(aCrew, t));
		return prettyObtained(aCrew, t).localeCompare(prettyObtained(bCrew, t));
	}
	else if (aIsNever)
		return later ? 1 : (sortDirection === 'descending' ? 1 : -1);
	else if (bIsNever)
		return later ? -1 : (sortDirection === 'descending' ? -1 : 1);

	if (!later) {
		if (!aCrew.in_portal && !bCrew.in_portal)
			return sortCrewByTiebreaker(aCrew, bCrew);
		else if (!aCrew.in_portal)
			return sortDirection === 'descending' ? 1 : -1;
		else if (!bCrew.in_portal)
			return sortDirection === 'descending' ? -1 : 1;
	}

	const aCombos: number = countCombos(aCrew, later);
	const bCombos: number = countCombos(bCrew, later);

	if (aCombos === bCombos && later) {
		const aDiff: number = countCombos(aCrew, later) - countCombos(aCrew);
		const bDiff: number = countCombos(bCrew, later) - countCombos(bCrew);
		if (aDiff === bDiff)
			return sortCrewByTiebreaker(aCrew, bCrew);
		// ALWAYS break ties here by biggest diff descending
		return Math.abs(bDiff) - Math.abs(aDiff);
	}

	if (sortDirection === 'descending')
		return bCombos - aCombos;
	return aCombos - bCombos;
}

import React from 'react';

import { CrewMember } from '../../../model/crew';
import { getShipBonus, getShipChargePhases } from '../../../utils/crewutils';

import CONFIG from '../../CONFIG';
import { TSortDirection } from '../../dataset_presenters/model';
import { prioritizedFieldsSort } from '../../dataset_presenters/utils';

import { IColumnSchemas, IDefinedSchemas, IColumnInstance, ISortFieldSchemas, ISchemaContext } from '../model';

const ShipColumns: IColumnSchemas = {
	/* Amount */
	'action.bonus_amount': (context) => {
		const { id, t } = context;
		const title: string = t('ship.amount');
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: ShipSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => {
				<React.Fragment>
					+{(datum as CrewMember).action.bonus_amount}
				</React.Fragment>
			}
		}
	},
	/* Bonus Ability */
	'action.ability.amount': (context) => {
		const { id, t } = context;
		const title: string = t('ship.bonus_ability');
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: ShipSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				if (!crew.action.ability) return <></>;
				const abilityText: string = crew.action.ability_text ?? getShipBonus(t, crew);
				return (
					<React.Fragment>
						{abilityText}
					</React.Fragment>
				);
			},
			exports: [{
				customExport: (datum) => {
					const crew: CrewMember = datum as CrewMember;
					if (!crew.action.ability) return '';
					return crew.action.ability_text ?? getShipBonus(t, crew);
				}
			}]
		}
	},
	/* Boosts */
	'action.bonus_type': (context) => {
		const { id, t } = context;
		const title: string = t('ship.boosts');
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: ShipSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => {
				return (
					<React.Fragment>
						{CONFIG.CREW_SHIP_BATTLE_BONUS_TYPE[(datum as CrewMember).action.bonus_type]}
					</React.Fragment>
				);
			},
			exports: [{
				customExport: (datum) => {
					return CONFIG.CREW_SHIP_BATTLE_BONUS_TYPE[(datum as CrewMember).action.bonus_type];
				}
			}]
		}
	},
	/* Charge Phases */
	'action.charge_phases.length': (context) => {
		const { id, t } = context;
		const title: string = t('ship.charge_phases');
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: ShipSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				if (!crew.action.charge_phases) return <></>;
				return (
					<React.Fragment>
						{getShipChargePhases(crew, undefined, t, true).map((phaseText, idx) => (
							<div key={`${crew.symbol}_charge_phase_${idx}`} style={{margin: '0.5em 0', textAlign: 'left'}}>
								{phaseText}
							</div>
						))}
					</React.Fragment>
				);
			}
		};
	},
	/* Handicap */
	'action.penalty.type': (context) => {
		const { id, t } = context;
		const title: string = t('ship.handicap');
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: ShipSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				if (!crew.action.penalty) return <></>;
				return (
					<React.Fragment>
						{CONFIG.CREW_SHIP_BATTLE_BONUS_TYPE[crew.action.penalty.type]} -{crew.action.penalty.amount}
					</React.Fragment>
				);
			},
			exports: [{
				customExport: (datum) => {
					const crew: CrewMember = datum as CrewMember;
					if (!crew.action.penalty) return '';
					return `${CONFIG.CREW_SHIP_BATTLE_BONUS_TYPE[crew.action.penalty.type]} -${crew.action.penalty.amount}`;
				}
			}]
		};
	},
	/* Trigger */
	'action.ability.condition': (context) => {
		const { id, t } = context;
		const title: string = t('ship.trigger');
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: ShipSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				if (!crew.action.ability) return <></>;
				const triggerText: string = CONFIG.CREW_SHIP_BATTLE_TRIGGER[crew.action.ability.condition] ?? 'None';
				return (
					<React.Fragment>
						{triggerText}
					</React.Fragment>
				);
			},
			exports: [{
				customExport: (datum) => {
					const crew: CrewMember = datum as CrewMember;
					if (!crew.action.ability) return '';
					return CONFIG.CREW_SHIP_BATTLE_TRIGGER[crew.action.ability.condition] ?? 'None';
				}
			}]
		};
	},

	'action.initial_cooldown': (context) => getActionColumn(context),
	'action.cycle_time': (context) => getActionColumn(context),
	'action.cooldown': (context) => getActionColumn(context),
	'action.duration': (context) => getActionColumn(context),
	'action.limit': (context) => getActionColumn(context),

	'ship_battle.accuracy': (context) => getShipBattleColumn(context),
	'ship_battle.crit_bonus': (context) => getShipBattleColumn(context),
	'ship_battle.crit_chance': (context) => getShipBattleColumn(context),
	'ship_battle.evasion': (context) => getShipBattleColumn(context)
};

const ShipSorts: ISortFieldSchemas = {
	/* Amount */
	'_sort:action.bonus_amount': (context) => {
		const { id, t } = context;
		return {
			id,
			title: t('ship.amount'),
			firstSort: 'descending',
			customSort: (a, b, sortDirection) => {
				return prioritizedFieldsSort(
					a as CrewMember,
					b as CrewMember,
					[
						{ id: 'action.bonus_amount', firstSort: sortDirection },
						// First tiebreaker always sorts by type ascending
						{
							id: '_sort:action_bonus_type',
							customSort: (a, b) => {
								return sortBonusType(
									(a as CrewMember).action.bonus_type,
									(b as CrewMember).action.bonus_type,
									'ascending'
								);
							}
						}
					]
				);
			}
		};
	},
	/* Amount */
	'_sort:action.ability.amount': (context) => {
		const { id, t } = context;
		return {
			id,
			title: t('ship.bonus_ability'),
			firstSort: 'descending',
			customSort: (a, b, sortDirection) => {
				return prioritizedFieldsSort(
					a as CrewMember,
					b as CrewMember,
					[
						{ id: 'action.ability.amount', firstSort: sortDirection },
						// First tiebreaker always sorts by type ascending
						{ id: 'action.ability.type', firstSort: 'ascending' }
					]
				);
			}
		}
	},
	/* Boosts */
	'_sort:action.bonus_type': (context) => {
		const { id, t } = context;
		return {
			id,
			title: t('ship.boosts'),
			customSort: (a, b, sortDirection) => {
				return prioritizedFieldsSort(
					a as CrewMember,
					b as CrewMember,
					[
						{
							id: '_sort:action_bonus_type',
							firstSort: sortDirection,
							customSort: (a, b, sortDirection) => {
								return sortBonusType(
									(a as CrewMember).action.bonus_type,
									(b as CrewMember).action.bonus_type,
									sortDirection
								);
							}
						},
						// First tiebreaker always sorts by bonus descending
						{ id: 'action.bonus_amount', firstSort: 'descending' }
					]
				);
			}
		};
	},
	/* Charge Phases */
	'_sort:action.charge_phases.length': (context) => {
		const { id, t } = context;
		return {
			id,
			title: t('ship.charge_phases'),
			customSort: (a, b, sortDirection) => {
				const aPhases = (a as CrewMember).action.charge_phases;
				const bPhases = (b as CrewMember).action.charge_phases;

				// Undefined data will ALWAYS be listed AFTER sorted defined data
				if (aPhases === undefined && bPhases === undefined)
					return 0;
				else if (aPhases === undefined)
					return 1;
				else if (bPhases === undefined)
					return -1;

				// All tiebreakers follow requested sort direction
				if (aPhases.length === bPhases.length) {
					const aTime: number = aPhases[0].charge_time;
					const bTime: number = bPhases[0].charge_time;
					if (aTime === bTime) {
						const atot: number = aPhases.map(cp => cp.charge_time).reduce((p, n) => p + n, 0);
						const btot: number = bPhases.map(cp => cp.charge_time).reduce((p, n) => p + n, 0);
						if (sortDirection === 'descending')
							return btot - atot;
						return atot - btot;
					}
					if (sortDirection === 'descending')
						return bTime - aTime;
					return aTime - bTime;
				}
				if (sortDirection === 'descending')
					return bPhases.length - aPhases.length;
				return aPhases.length - bPhases.length;
			}
		};
	},
	/* Handicap */
	'_sort:action.penalty.type': (context) => {
		const { id, t } = context;
		return {
			id,
			title: t('ship.handicap'),
			customSort: (a, b, sortDirection) => {
				return prioritizedFieldsSort(
					a as CrewMember,
					b as CrewMember,
					[
						{
							id: '_actionPenaltyType',
							firstSort: sortDirection,
							customSort: (a, b, sortDirection) => {
								return sortBonusType(
									(a as CrewMember).action.penalty?.type,
									(b as CrewMember).action.penalty?.type,
									sortDirection
								);
							}
						},
						// First tiebreaker always sorts by bonus descending
						{ id: 'action.penalty.amount', firstSort: 'descending' }
					]
				);
			}
		};
	},
	/* Trigger */
	'_sort:action.ability.condition': (context) => {
		const { id, t } = context;
		return {
			id,
			title: t('ship.trigger'),
			customSort: (a, b, sortDirection) => {
				return prioritizedFieldsSort(
					a as CrewMember,
					b as CrewMember,
					[
						{ id: 'action.ability.condition', firstSort: sortDirection },
						{ id: 'action.ability.type', firstSort: 'ascending' },
						{ id: 'action.ability.amount', firstSort: 'descending' }
					]
				);
			}
		};
	}
};

export const ShipSchemas: IDefinedSchemas = {
	columns: ShipColumns,
	sorts: ShipSorts
};

function getActionColumn(context: ISchemaContext): IColumnInstance {
	const { id, t } = context;
	const fieldId: string = id.split('.').reduce((_prev, curr) => curr, '');

	const titleHacks: { [fieldId: string]: string } = {
		'initial_cooldown': 'ship.initialize',
		'limit': 'ship.uses',
	};
	let title: string = titleHacks[fieldId] ? t(titleHacks[fieldId]) : t(id.replace('action', 'ship'));
	if (title === '') title = id;

	let firstSort: 'ascending' | 'descending' = 'ascending';
	if (['duration', 'limit'].includes(fieldId)) firstSort = 'descending';

	const timedFields: string[] = ['initial_cooldown', 'cycle_time', 'cooldown', 'duration'];

	return {
		id,
		title,
		align: 'center',
		sortField: { id, title, firstSort },
		renderCell: (datum) => {
			const crew: CrewMember = datum as CrewMember;
			if (!crew.action[fieldId]) return <></>;
			return (
				<React.Fragment>
					{crew.action[fieldId]}{timedFields.includes(fieldId) ? 's' : ''}
				</React.Fragment>
			);
		}
	};
}

function getShipBattleColumn(context: ISchemaContext): IColumnInstance {
	const { id, t } = context;
	const fieldId: string = id.split('.').reduce((_prev, curr) => curr, '');
	let title: string = t(id.replace('ship_battle', 'ship'));
	if (fieldId === 'crit_chance') title = t('ship.crit_rating');
	return {
		id,
		title,
		align: 'center',
		sortField: { id, title, firstSort: 'descending' },
		renderCell: (datum) => {
			const crew: CrewMember = datum as CrewMember;
			if (!crew.ship_battle[fieldId]) return <></>;
			return (
				<React.Fragment>
					+{crew.ship_battle[fieldId]}
				</React.Fragment>
			);
		}
	};
}

function sortBonusType(aBonus: number | undefined, bBonus: number | undefined, sortDirection: TSortDirection): number {
	// Undefined data will ALWAYS be listed AFTER sorted defined data
	if (aBonus === undefined && bBonus === undefined)
		return 0;
	else if (aBonus === undefined)
		return 1;
	else if (bBonus === undefined)
		return -1;

	const aType: string = CONFIG.CREW_SHIP_BATTLE_BONUS_TYPE[aBonus];
	const bType: string = CONFIG.CREW_SHIP_BATTLE_BONUS_TYPE[bBonus];

	if (sortDirection === 'descending')
		return bType.localeCompare(aType);
	return aType.localeCompare(bType);
}

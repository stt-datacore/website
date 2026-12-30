import React from 'react';
import {
	Rating
} from 'semantic-ui-react';

import { CrewMember } from '../../../model/crew';
import { IDefaultGlobal } from '../../../context/globalcontext';
import { gradeToColor, numberToGrade, printPortalStatus } from '../../../utils/crewutils';

import { printFancyPortal } from '../../base/utils';
import { renderCabColumn } from '../../crewtables/views/base';
import { CrewPicker } from '../../dataset_presenters/options/crewpicker';
import { printAM, printChrons, printCredits } from '../../retrieval/context';

import { IColumnSchemas, IControlSchemas, IDefinedSchemas, IFilterSchemas, ISchemaContext, ISortFieldSchemas } from '../model';
import { sortCrewByTiebreaker } from '../utils';

const BasicColumns: IColumnSchemas = {
	/* Antimatter Bonus */
	'antimatter_bonus': (context) => {
		const { id, t } = context;
		const title: string = t('base.antimatter_bonus');
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title, firstSort: 'descending' },
			renderCell: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				if (!crew.antimatter_bonus) return <></>;
				return (
					<div style={{ display: 'flex', justifyContent: 'center' }}>
						{printAM((datum as CrewMember).antimatter_bonus, t, false, '24px', true)}
					</div>
				);
			}
		};
	},
	/* Archetype ID */
	'archetype_id': (context) => {
		const { id, t } = context;
		const title: string = 'Archetype ID';
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title }
		};
	},
	/* CAB */
	'cab_ov': (context) => {
		const { id, t } = context;
		const title: string = t('base.cab_power');
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title, firstSort: 'descending' },
			renderCell: (datum) => renderCabColumn(datum as CrewMember)
		};
	},
	/* Chronitons (Build Cost) */
	'totalChronCost': (context) => {
		const { id, t } = context;
		const title: string = t('global.item_types.chronitons');
		return {
			id,
			title,
			subtitle: t('behold_helper.columns.build_cost'),
			align: 'center',
			sortField: { id, title, firstSort: 'descending' },
			renderCell: (datum) => {
				return (
					<div style={{ display: 'flex', justifyContent: 'center' }}>
						{printChrons((datum as CrewMember).totalChronCost, t)}
					</div>
				);
			}
		};
	},
	/* Credits (Build Cost) */
	'craftCost': (context) => {
		const { id, t } = context;
		const title: string = t('global.item_types.credits');
		return {
			id,
			title,
			subtitle: t('behold_helper.columns.build_cost'),
			align: 'center',
			sortField: { id, title, firstSort: 'descending' },
			renderCell: (datum) => {
				return (
					<div style={{ display: 'flex', justifyContent: 'center' }}>
						{printCredits((datum as CrewMember).craftCost, t)}
					</div>
				);
			}
		};
	},
	/* Faction Items (Build Cost) */
	'factionOnlyTotal': (context) => {
		const { id, t } = context;
		const title: string = t('behold_helper.columns.faction_items');
		return {
			id,
			title,
			subtitle: t('behold_helper.columns.build_cost'),
			align: 'center',
			sortField: { id, title, firstSort: 'descending' }
		};
	},
	/* Flavor */
	'flavor': (context) => {
		const { id, t } = context;
		const title: string = 'Flavor';
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title, stringValue: true }
		};
	},
	/* ID */
	'id': (context) => {
		const { id, t } = context;
		const title: string = 'ID';
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title }
		};
	},
	/* In Portal */
	'in_portal': (context) => {
		const { id, t } = context;
		const title: string = t('base.in_portal');
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: BasicSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => {
				return (
					<React.Fragment>
						{printFancyPortal(datum as CrewMember, t, true)}
					</React.Fragment>
				);
			}
		};
	},
	/* Name */
	'name': (context) => {
		const { id, t } = context;
		const title: string = t('global.name');
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title, stringValue: true }
		};
	},
	/* Quipment Score */
	'quipment_grade': (context) => {
		const { id, t } = context;
		const title: string = t('rank_names.quipment_score');
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title, firstSort: 'descending' },
			renderCell: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				if (!crew.quipment_grade) return <></>;
				return (
					<span style={{ color: gradeToColor(crew.quipment_grade) ?? undefined }}>
						{numberToGrade(crew.quipment_grade)}
					</span>
				);
			}
		};
	},
	/* Rarity */
	'max_rarity': (context) => {
		const { id, t } = context;
		const title: string = t('base.rarity');
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title, firstSort: 'descending' },
			renderCell: (datum) => (
				<Rating
					disabled
					icon='star'
					size='large'
					rating={(datum as CrewMember).max_rarity}
					maxRating={(datum as CrewMember).max_rarity}
				/>
			)
		};
	},
	/* Release Date */
	'date_added': (context) => {
		const { id, t } = context;
		const title: string = t('base.release_date');
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: BasicSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				if (crew.preview) return <>{t('global.pending_release')}</>;
				return <>{new Date(crew.date_added).toLocaleDateString()}</>;
			},
			exports: [{
				customExport: (datum) => {
					const crew: CrewMember = datum as CrewMember;
					if (crew.preview) return t('global.pending_release');
					return new Date(crew.date_added).toLocaleDateString();
				}
			}]
		};
	},
	/* Short Name */
	'short_name': (context) => {
		const { id, t } = context;
		const title: string = 'Short Name';
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title, stringValue: true }
		};
	},
	/* Symbol */
	'symbol': (context) => {
		const { id, t } = context;
		const title: string = 'Symbol';
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title, stringValue: true }
		};
	}
};

const BasicSorts: ISortFieldSchemas = {
	/* In Portal */
	'_sort:in_portal': (context) => {
		const { id, t } = context;
		return {
			id,
			title: t('base.in_portal'),
			customSort: (a, b, sortDirection) => {
				const aPortal: string = printPortalStatus(a as CrewMember, t, true, true, false, true);
				const bPortal: string = printPortalStatus(b as CrewMember, t, true, true, false, true);
				if (aPortal === bPortal)
					return sortCrewByTiebreaker(a as CrewMember, b as CrewMember);
				if (sortDirection === 'descending')
					return bPortal.localeCompare(aPortal);
				return aPortal.localeCompare(bPortal);
			}
		};
	},
	/* Release Date */
	'_sort:date_added': (context) => {
		const { id, t } = context;
		return {
			id,
			title: t('base.release_date'),
			firstSort: 'descending',
			customSort: (a, b, sortDirection) => {
				const aCrew: CrewMember = a as CrewMember;
				const bCrew: CrewMember = b as CrewMember;
				if (!!aCrew.preview !== !!bCrew.preview) {
					if (sortDirection === 'descending') return aCrew.preview ? -1 : 1;
					return aCrew.preview ? 1 : -1;
				}
				const aTime: number = aCrew.date_added.getTime();
				const bTime: number = bCrew.date_added.getTime();
				if (aTime === bTime) return sortCrewByTiebreaker(aCrew, bCrew);
				if (sortDirection === 'descending')
					return bTime - aTime;
				return aTime - bTime;
			}
		}
	}
};

const BasicFilters: IFilterSchemas = {
	'selected_ids': (context) => {
		const { id } = context;
		return {
			id,
			crewMatches: (crew, filters) => (filters.selected_ids ?? []).includes(crew.id)
		};
	}
};

const BasicControls: IControlSchemas = {
	'crew_picker': (context) => {
		const { id, g, t } = context;
		const { playerData } = g.player;
		const title: string = 'Crew';
		return {
			id,
			title,
			renderControl: (filters, setFilters) => {
				return (
					<CrewPicker
						// rosterCrew={playerData ? playerData.player.character.crew : g.core.crew}
						rosterCrew={g.core.crew}
						selectedIds={filters.selected_ids ?? []}
						setSelectedIds={(selectedIds) =>
							setFilters({ selected_ids: selectedIds })
						}
					/>
				);
			}
		};
	}
};

export const BasicSchemas: IDefinedSchemas = {
	columns: BasicColumns,
	sorts: BasicSorts,
	filters: BasicFilters,
	controls: BasicControls
};

export const DateAddedSort = (g: IDefaultGlobal) => {
	const { t } = g.localized;
	// Date added sort is fairly simple, so we can send partial context here
	return BasicSorts['_sort:date_added']({ id: '_sort:date_added', g, t } as ISchemaContext);
};

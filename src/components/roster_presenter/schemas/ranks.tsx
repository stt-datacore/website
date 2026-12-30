import React from 'react';
import {
	Table
} from 'semantic-ui-react';

import { BossScore, CrewMember } from '../../../model/crew';
import { PlayerCrew } from '../../../model/player';
import { BossShip } from '../../../model/boss';
import { GlobalContext } from '../../../context/globalcontext';
import { getCrewBestRank } from '../../../utils/crewmember';
import { gradeToColor } from '../../../utils/crewutils';
import { getElevatedBuckets } from '../../../utils/gauntlet';
import { AllBosses } from '../../../utils/shiputils';

import { renderMainDataScore } from '../../crewtables/views/base';
import { prioritizedFieldsSort } from '../../dataset_presenters/utils';
import { renderElevatedCritTable } from '../../gauntlet/sharedutils';
import { formatShipScore } from '../../ship/utils';

import { IColumnInstance, IColumnSchemas, IDefinedSchemas, ISchemaContext, ISortFieldInstance, ISortFieldSchemas } from '../model';

const RankColumns: IColumnSchemas = {
	/* Core Rank */
	'ranks.shuttleRank': (context) => {
		const { id, t } = context;
		const title: string = 'Core Rank';
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title },
			renderCell: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				const best = getCrewBestRank(crew, 'core');
				return (
					<React.Fragment>
						#{crew.ranks.shuttleRank}
						{best && (
							<React.Fragment>
								<br/>
								<small style={{ whiteSpace: 'nowrap' }}>
									{best.skills.join('/')} #{best.rank}
								</small>
							</React.Fragment>
						)}
					</React.Fragment>
				);
			}
		};
	},
	/* DataScore */
	'ranks.scores.overall': (context) => {
		const { id, t } = context;
		const title: string = t('rank_names.datascore');
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title, firstSort: 'descending' },
			renderCell: (datum) => renderMainDataScore(datum as CrewMember)
		};
	},
	/* Elevated Crit */
	'rranks.scores.crit': (context) => {
		const { id, t } = context;
		const title: string = t('rank_names.scores.crit');
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title, firstSort: 'descending' },
			renderComplexCell: (datum) => <CrewCritCell crew={datum as CrewMember} />
		};
	},
	/* Gauntlet Rank */
	'ranks.gauntletRank': (context) => {
		const { id, t } = context;
		const title: string = t('rank_names.gauntlet_rank');
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title },
			renderCell: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				const best = getCrewBestRank(crew, 'gauntlet');
				return (
					<React.Fragment>
						#{crew.ranks.gauntletRank}
						{best && (
							<React.Fragment>
								<br/>
								<small style={{ whiteSpace: 'nowrap' }}>
									{best.skills.join('/')} #{best.rank}
								</small>
							</React.Fragment>
						)}
					</React.Fragment>
				);
			}
		};
	},
	/* Voyage Rank */
	'ranks.voyRank': (context) => {
		const { id, t } = context;
		const title: string = t('rank_names.voyage_rank');
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title },
			renderCell: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				const best = getCrewBestRank(crew, 'voyage');
				return (
					<React.Fragment>
						#{crew.ranks.voyRank}
						{best && (
							<React.Fragment>
								<br/>
								<small style={{ whiteSpace: 'nowrap' }}>
									{best.skills.join('/')} #{best.rank}
								</small>
							</React.Fragment>
						)}
					</React.Fragment>
				);
			}
		};
	},

	'ranks.scores.rarity_overall': (context) => getRankScoreColumn(context),
	'ranks.scores.voyage': (context) => getRankScoreColumn(context),
	'ranks.scores.voyage_plus': (context) => getRankScoreColumn(context),
	'ranks.scores.shuttle': (context) => getRankScoreColumn(context),
	'ranks.scores.shuttle_plus': (context) => getRankScoreColumn(context),
	'ranks.scores.gauntlet': (context) => getRankScoreColumn(context),
	'ranks.scores.gauntlet_plus': (context) => getRankScoreColumn(context),
	'ranks.scores.greatness': (context) => getRankScoreColumn(context),
	'ranks.scores.donut': (context) => getRankScoreColumn(context),
	'ranks.scores.quipment': (context) => getRankScoreColumn(context),
	'ranks.scores.collections': (context) => getRankScoreColumn(context),
	'ranks.scores.trait': (context) => getRankScoreColumn(context),
	'ranks.scores.main_cast': (context) => getRankScoreColumn(context),
	'ranks.scores.variant': (context) => getRankScoreColumn(context),
	'ranks.scores.potential_cols': (context) => getRankScoreColumn(context),
	'ranks.scores.skill_positions': (context) => getRankScoreColumn(context),
	'ranks.scores.skill_rarity': (context) => getRankScoreColumn(context),
	'ranks.scores.am_seating': (context) => getRankScoreColumn(context),
	'ranks.scores.primary_rarity': (context) => getRankScoreColumn(context),
	'ranks.scores.tertiary_rarity': (context) => getRankScoreColumn(context),
	'ranks.scores.velocity': (context) => getRankScoreColumn(context),
	'ranks.scores.sko_absolute': (context) => getRankScoreColumn(context),
	'ranks.scores.sko_ambivalent': (context) => getRankScoreColumn(context),
	'ranks.scores.adv_crit': (context) => getRankScoreColumn(context),

	'ranks.scores.ship.overall': (context) => getShipRankColumn(context),
	'ranks.scores.ship.arena': (context) => getShipRankColumn(context),
	'ranks.scores.ship.fbb': (context) => getShipRankColumn(context),

	'ranks.scores.ship.bosses.borgcube_fbb_boss_ship':
		(context) => getShipBossColumn(context),
	'ranks.scores.ship.bosses.doomsday_machine_ship':
		(context) => getShipBossColumn(context)
};

const RankSorts: ISortFieldSchemas = {
	'ranks.scores.ship.overall': (context) => getShipRankSort(context),
	'ranks.scores.ship.arena': (context) => getShipRankSort(context),
	'ranks.scores.ship.fbb': (context) => getShipRankSort(context),

	'ranks.scores.ship.bosses.borgcube_fbb_boss_ship':
		(context) => getShipBossSort(context),
	'ranks.scores.ship.bosses.doomsday_machine_ship':
		(context) => getShipBossSort(context)
};

export const RankSchemas: IDefinedSchemas = {
	columns: RankColumns,
	sorts: RankSorts
};

type CrewCritCellProps = {
	crew: CrewMember;
};

const CrewCritCell = (props: CrewCritCellProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { gauntlets } = globalContext.core;
	const { t, TRAIT_NAMES } = globalContext.localized;
	const { crew } = props;

	const [critExpanded, setCritExpanded] = React.useState<boolean>(false);

	const id: string = 'ranks.scores.crit';
	// Elevated crit table requires gauntlet page demand
	const canExpand: boolean = gauntlets.length > 0;

	return (
		<Table.Cell
			key={id}
			textAlign='center'
			style={{ cursor: canExpand ? `zoom-${critExpanded ? 'out' : 'in' }` : undefined }}
			onClick={canExpand ? () => setCritExpanded(!critExpanded) : undefined}
		>
			{!critExpanded && <CrewScoreAndRank crew={crew} id={id} />}
			{critExpanded && renderCritTable()}
		</Table.Cell>
	);

	function renderCritTable(): React.ReactNode {
		const buckets = getElevatedBuckets(crew as PlayerCrew, gauntlets, TRAIT_NAMES);
		return renderElevatedCritTable(crew as PlayerCrew, buckets, t);
	}
};

type CrewScoreAndRankProps = {
	crew: CrewMember;
	id: string;
};

const CrewScoreAndRank = (props: CrewScoreAndRankProps) => {
	const { crew, id } = props;
	const scoreField: string = id.split('.').reduce((_prev, curr) => curr, '');
	const score: number | undefined = crew.ranks.scores[scoreField];
	if (typeof score !== 'number') return <></>;
	let rankField: string = `${scoreField}_rank`;
	if (scoreField === 'gauntlet') rankField = 'gauntletRank';
	if (scoreField === 'shuttle') rankField = 'shuttleRank';
	if (scoreField === 'voyage') rankField = 'voyRank';
	const rank: number | undefined = crew.ranks[rankField] || crew.ranks.scores[rankField];
	return (
		<React.Fragment>
			<span style={{ color: gradeToColor(score / 100) }}>
				{score}
			</span>
			{rank && (
				<React.Fragment>
					<br/><small>#{rank}</small>
				</React.Fragment>
			)}
		</React.Fragment>
	);
};

type ShipScoreAndRankProps = {
	kind: string;
	score: number | undefined;
	rank: number | undefined;
};

const ShipScoreAndRank = (props: ShipScoreAndRankProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { kind, score, rank } = props;
	if (!score) return <></>;
	return (
		<React.Fragment>
			{formatShipScore(kind, score, t)}
			{rank && (
				<div>
					<small>#{rank}</small>
				</div>
			)}
		</React.Fragment>
	);
};

function getRankScoreColumn(context: ISchemaContext): IColumnInstance {
	const { id, t } = context;
	const title: string = t(id.replace('ranks', 'rank_names'));
	return {
		id,
		title,
		align: 'center',
		sortField: { id, title, firstSort: 'descending' },
		renderCell: (datum) => <CrewScoreAndRank crew={datum as CrewMember} id={id} />
	};
}

function getShipRankColumn(context: ISchemaContext): IColumnInstance {
	const { id, t } = context;
	const scoreField: string = id.split('.').reduce((_prev, curr) => curr, '');
	const title: string = t(`rank_names.${scoreField === 'overall' ? 'ship' : scoreField}_rank`);
	return {
		id,
		title,
		align: 'center',
		sortField: RankSorts[id](context),
		renderCell: (datum) => {
			const crew: CrewMember = datum as CrewMember;
			return (
				<ShipScoreAndRank
					kind={crew.ranks.scores.ship.kind}
					score={crew.ranks.scores.ship[scoreField]}
					rank={crew.ranks.scores.ship[`${scoreField}_rank`]}
				/>
			);
		}
	};
};

function getShipRankSort(context: ISchemaContext): ISortFieldInstance {
	const { id, t } = context;
	const scoreField: string = id.split('.').reduce((_prev, curr) => curr, '');
	const title: string = t(`rank_names.${scoreField === 'overall' ? 'ship' : scoreField}_rank`);
	return {
		id,
		title,
		firstSort: 'descending',
		customSort: (a, b, sortDirection) => {
			return prioritizedFieldsSort(
				a as CrewMember,
				b as CrewMember,
				[
					{ id, firstSort: sortDirection },
					{ id: 'ranks.scores.ship.kind', stringValue: true, firstSort: 'descending' },
					{ id: 'ranks.scores.ship.overall', firstSort: 'descending' }
				]
			);
		}
	};
}

function getShipBossColumn(context: ISchemaContext): IColumnInstance {
	const { id, t } = context;
	const bossSymbol: string = id.split('.').reduce((_prev, curr) => curr, '');
	const bossShip: BossShip | undefined = AllBosses.find(boss => boss.symbol === bossSymbol);
	const title: string = bossShip?.ship_name ?? bossSymbol;
	return {
		id,
		title,
		align: 'center',
		sortField: RankSorts[id](context),
		renderCell: (datum) => {
			const crew: CrewMember = datum as CrewMember;
			const bossScore: BossScore | undefined = crew.ranks.scores.ship.bosses.find(
				bossScore => bossScore.boss === bossSymbol
			);
			if (!bossScore) return <></>;
			return (
				<ShipScoreAndRank
					kind={crew.ranks.scores.ship.kind}
					score={bossScore.score}
					rank={bossScore.rank}
				/>
			);
		}
	};
}

function getShipBossSort(context: ISchemaContext): ISortFieldInstance {
	const { id } = context;
	const bossSymbol: string = id.split('.').reduce((_prev, curr) => curr, '');
	const bossShip: BossShip | undefined = AllBosses.find(boss => boss.symbol === bossSymbol);
	const title: string = bossShip?.ship_name ?? bossSymbol;
	return {
		id,
		title,
		firstSort: 'descending',
		customSort: (a, b, sortDirection) => {
			const aCrew: CrewMember = a as CrewMember;
			const bCrew: CrewMember = b as CrewMember;
			const aBossScore: BossScore | undefined = aCrew.ranks.scores.ship.bosses.find(f => f.boss === bossSymbol);
			const bBossScore: BossScore | undefined = bCrew.ranks.scores.ship.bosses.find(f => f.boss === bossSymbol);
			if (!aBossScore && !bBossScore) return 0;
			else if (!aBossScore) return 1;
			else if (!bBossScore) return -1;
			if (aBossScore.score === bBossScore.score)
				return bCrew.ranks.scores.ship.kind.localeCompare(aCrew.ranks.scores.ship.kind);
			if (sortDirection === 'descending')
				return bBossScore.score - aBossScore.score;
			return aBossScore.score - bBossScore.score;
		}
	};
}

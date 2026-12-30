import React from 'react';

import { BaseSkills, CrewMember, Skill } from '../../../model/crew';
import { TranslateMethod } from '../../../model/player';
import { getCrewSkill, getSkillValue, getCrewSlotSkill, getCrewSkillSum, getCrewValueRank } from '../../../utils/crewmember';

import CONFIG from '../../CONFIG';
import { BaseSkillsSet } from '../../item_presenters/crew_skills';

import { IDataTableColumnExport, TSortDirection } from '../../dataset_presenters/model';

import { IColumnSchemas, IDefinedSchemas, IColumnInstance, ISortFieldInstance, ISortFieldSchemas, ISchemaContext } from '../model';
import { sortCrewByTiebreaker } from '../utils';

const SkillColumns: IColumnSchemas = {
	/* Skill Set */
	'_skillset': (context) => {
		const { id, t } = context;
		const title: string = 'Skillset';
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: SkillSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				const cbs: BaseSkills = {...crew.base_skills};
				Object.keys(crew.base_skills).forEach(skill => {
					cbs[skill] = getCrewSkill(crew, skill);
				});
				return (
					<BaseSkillsSet
						skills={cbs}
						scale={0.85}
					/>
				);
			}
		};
	}
};

const SkillSorts: ISortFieldSchemas = {
	/* Skill Set */
	'_sort:_skillset': (context) => {
		const { id, t } = context;
		return {
			id,
			title: 'Skill Set',
			firstSort: 'descending',
			// Sort by 1) number of skills, 2) top skill score, 3) second skill score, etc
			customSort: (a, b, sortDirection) => {
				const aCrew: CrewMember = a as CrewMember;
				const bCrew: CrewMember = b as CrewMember;
				if (aCrew.skill_order.length === bCrew.skill_order.length) {
					let sort: number = 0;
					let slot: number = 0;
					while (sort === 0 && slot < 3) {
						const aValue: number = getCrewSlotSkill(aCrew, slot)?.core ?? 0;
						const bValue: number = getCrewSlotSkill(bCrew, slot)?.core ?? 0;
						if (sortDirection === 'descending')
							sort = bValue - aValue;
						else
							sort = aValue - bValue;
						slot++;
					}
					return sort;
				}
				if (sortDirection === 'descending')
					return bCrew.skill_order.length - aCrew.skill_order.length;
				return aCrew.skill_order.length - bCrew.skill_order.length;
			}
		};
	}
};

export const SkillSchemas: IDefinedSchemas = {
	columns: SkillColumns,
	sorts: SkillSorts
};

export const DynamicSkillsColumns = (context: ISchemaContext): IColumnInstance[] => {
	const { id, t } = context;
	const skillFocus: string[] = [];
	const [fieldId, type] = id.split(':');
	if (fieldId === '_skillsum')
		return [getSkillSumColumn(t, type ?? 'core')];
	else if (fieldId === '__skillpairs')
		return getSkillPairColumns(t, type ?? 'core', skillFocus);
	else if (fieldId === '__skillproficiency')
		return getSkillColumns(t, type ? [type] : ['min', 'max', 'avg'], skillFocus);
	else if (fieldId === '__skills')
		return getSkillColumns(t, type ? [type] : [], skillFocus);
	else if (fieldId === '__skillslots')
		return getSkillslotColumns(t, type ?? 'core');
	return [];
};

export const DynamicSkillsSortField = (sortId: string, t: TranslateMethod): ISortFieldInstance | undefined => {
	const [_sortPrefix, dynamicId, type, param] = sortId.split(':');
	if (dynamicId === '_dynamic_skills') {
		const skills: string[] | undefined = param?.split('+');
		return getDynamicSkillsSortField(t, type, skills);
	}
	else if (dynamicId === '_dynamic_skillslot') {
		if (param) {
			const slot: number = parseFloat(param);
			return getDynamicSkillslotSortField(t, type, slot);
		}
	}
};

function getSkillSumColumn(t: TranslateMethod, type: string): IColumnInstance {
	return {	/* Total */
		id: `_dynamic_skills:${type}`,
		title: t('global.total'),
		subtitle: type,
		align: 'center',
		sortField: getDynamicSkillsSortField(t, type),
		renderCell: (datum) => renderCrewValueAndRank(datum as CrewMember, type)
	};
}

function getSkillPairColumns(t: TranslateMethod, type: string, skillFocus: string[]): IColumnInstance[] {
	const columns: IColumnInstance[] = [];
	for (let i = 0; i < CONFIG.SKILLS_SHORT.length; i++) {
		const skillA: string = CONFIG.SKILLS_SHORT[i].name;
		for (let j = i + 1; j < CONFIG.SKILLS_SHORT.length; j++) {
			const skillB: string = CONFIG.SKILLS_SHORT[j].name;
			// Focus mode allows user to hide columns without matching skills
			if (skillFocus.length > 0 && !skillFocus.includes(skillA) && !skillFocus.includes(skillB))
				continue;
			columns.push({
				id: `_dynamic_skills:${type}:${skillA}+${skillB}`,
				title: (
					<span>
						<img alt={CONFIG.SKILLS[skillA]} src={`${process.env.VITE_ASSETS_URL}atlas/icon_${skillA}.png`} style={{ height: '1.2em' }} />
						<img alt={CONFIG.SKILLS[skillB]} src={`${process.env.VITE_ASSETS_URL}atlas/icon_${skillB}.png`} style={{ height: '1.2em' }} />
					</span>
				),
				subtitle: type,
				align: 'center',
				sortField: getDynamicSkillsSortField(t, type, [skillA, skillB]),
				renderCell: (datum) => renderCrewValueAndRank(datum as CrewMember, type, [skillA, skillB])
			});
		}
	}
	return columns;
}

/** Returns 1 column per skill per type */
function getSkillColumns(t: TranslateMethod, types: string[], skillFocus: string[]): IColumnInstance[] {
	const columns: IColumnInstance[] = [];
	Object.keys(CONFIG.SKILLS).forEach(skill => {
		// Focus mode allows user to hide columns without matching skills
		if (skillFocus.length === 0 || skillFocus.includes(skill)) {
			// Show 1 column with classic skill presentation (e.g. BASE (MIN-AVG)) if types unspecified
			if (types.length === 0) {
				columns.push(getSkillColumn(t, skill, ''));
			}
			// Otherwise show 1 column per type
			else {
				types.forEach(type => {
					columns.push(getSkillColumn(t, skill, type));
				});
			}
		}
	});
	return columns;
}

function getSkillColumn(t: TranslateMethod, skill: string, type: string): IColumnInstance {
	const short: string = CONFIG.SKILLS_SHORT.find(shorts => shorts.name === skill)!.short;

	const exports: IDataTableColumnExport[] = [];
	let exportTypes: string[] = ['core', 'min', 'max'];
	if (type !== '') exportTypes = [type];
	exportTypes.forEach(type => {
		exports.push({
			title: `${short} ${type.toUpperCase()}`,
			customExport: (datum) => {
				const crew: CrewMember = datum as CrewMember;
				const crewSkill: Skill | undefined = getCrewSkill(crew, skill);
				if (!crewSkill) return '';
				return getSkillValue(crewSkill, type).toString();
			}
		});
	});

	return({
		id: `_dynamic_skills:${type}:${skill}`,
		title: <img alt={CONFIG.SKILLS[skill]} src={`${process.env.VITE_ASSETS_URL}atlas/icon_${skill}.png`} style={{ height: '1.2em' }} />,
		subtitle: type !== '' ? type : undefined,
		align: 'center',
		sortField: getDynamicSkillsSortField(t, type, [skill]),
		renderCell: (datum) => {
			const crew: CrewMember = datum as CrewMember;
			const crewSkill: Skill | undefined = getCrewSkill(crew, skill);
			if (!crewSkill) return <></>;
			if (type !== '') return renderCrewValueAndRank(crew, type, [skill]);
			return (
				<React.Fragment>
					<b>{crewSkill.core}</b>
					<br />
					+({crewSkill.range_min}-{crewSkill.range_max})
				</React.Fragment>
			);
		},
		exports
	});
}

function getSkillslotColumns(t: TranslateMethod, type: string): IColumnInstance[] {
	const columns: IColumnInstance[] = [];
	const titles: string[] = [t('base.primary'), t('base.secondary'), t('quipment_ranks.tertiary')];
	for (let slot = 0; slot < 3; slot++) {
		const title: string = titles[slot];
		const id: string = `_dynamic_skillslots:${type}:${slot}`;
		columns.push({
			id,
			title,
			subtitle: type,
			align: 'center',
			sortField: getDynamicSkillslotSortField(t, type, slot),
			renderCell: (datum) => {
				const skill: Skill | undefined = getCrewSlotSkill(datum as CrewMember, slot, type);
				if (!skill) return <></>;
				const value: number = getSkillValue(skill, type);
				return (
					<React.Fragment>
						<img
							alt={CONFIG.SKILLS[skill.skill]}
							src={`${process.env.VITE_ASSETS_URL}atlas/icon_${skill.skill}.png`}
							style={{ height: '1.5em' }}
						/>
						<br />{value}
					</React.Fragment>
				);
			}
		});
	}
	return columns;
}

function getDynamicSkillsSortField(t: TranslateMethod, type: string, skills?: string[]): ISortFieldInstance {
	let sortId: string = `_sort:dynamic_skills:${type}`;
	if (skills) sortId += `:${skills.join('+')}`;
	let titleParts: string[] = [];
	if (skills) {
		const shorts: string[] = [];
		skills.forEach(skill => {
			const short: string | undefined = CONFIG.SKILLS_SHORT.find(shorts => shorts.name === skill)?.short;
			if (short) shorts.push(short);
		})
		titleParts.push(shorts.join('/'));
	}
	else
		titleParts.push(t('global.total'));
	if (type !== '') titleParts.push(type.toUpperCase());
	return {
		id: sortId,
		title: titleParts.join(' '),
		firstSort: 'descending',
		customSort: (a, b, sortDirection) => sortCrewBySkills(
			a as CrewMember,
			b as CrewMember,
			sortDirection,
			type,
			skills
		)
	};
}

function getDynamicSkillslotSortField(t: TranslateMethod, type: string, slot: number): ISortFieldInstance {
	let sortId: string = `_sort:dynamic_skillslots:${type}:${slot}`;
	const title: string = [t('base.primary'), t('base.secondary'), t('quipment_ranks.tertiary')][slot];
	return {
		id: sortId,
		title: `${title} ${type.toUpperCase()}`,
		firstSort: 'descending',
		customSort: (a, b, sortDirection) => {
			const aCrew: CrewMember = a as CrewMember;
			const bCrew: CrewMember = b as CrewMember;

			const aSkill: Skill | undefined = getCrewSlotSkill(aCrew, slot, type);
			const bSkill: Skill | undefined = getCrewSlotSkill(bCrew, slot, type);

			// Undefined data will ALWAYS be listed AFTER sorted defined data
			if (!aSkill && !bSkill)
				return sortCrewByTiebreaker(aCrew, bCrew);
			else if (!aSkill)
				return 1;
			else if (!bSkill)
				return -1;

			const aValue: number = getSkillValue(aSkill, type);
			const bValue: number = getSkillValue(bSkill, type);

			if (aValue === bValue)
				return sortCrewByTiebreaker(aCrew, bCrew);
			if (sortDirection === 'ascending') return aValue - bValue;
			return bValue - aValue;
		}
	};
}

function sortCrewBySkills(a: CrewMember, b: CrewMember, sortDirection: TSortDirection, type: string, skills?: string[]): number {
	const aSum: number | undefined = getCrewSkillSum(a, type, skills);
	const bSum: number | undefined = getCrewSkillSum(b, type, skills);

	// Undefined data will ALWAYS be listed AFTER sorted defined data
	if (aSum === undefined && bSum === undefined)
		return sortCrewByTiebreaker(a, b);
	else if (aSum === undefined)
		return 1;
	else if (bSum === undefined)
		return -1;

	if (aSum === bSum) return sortCrewByTiebreaker(a, b);
	if (sortDirection === 'descending') return bSum - aSum;
	return aSum - bSum;
}

function renderCrewValueAndRank(crew: CrewMember, type: string, skills?: string[]): React.ReactNode {
	const value: number | undefined = getCrewSkillSum(crew, type, skills);
	if (!value) return <></>;
	const rank: number | undefined = getCrewValueRank(crew, type, skills);
	return (
		<React.Fragment>
			{value}
			{rank && (
				<React.Fragment>
					<br /><small>#{rank}</small>
				</React.Fragment>
			)}
		</React.Fragment>
	);
}

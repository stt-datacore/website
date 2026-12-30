import { BaseSkills, CrewMember, Skill } from '../model/crew';
import CONFIG from '../components/CONFIG';

import { ItemBonusInfo } from './itemutils';
import { BuffStatTable } from './voyageutils';

export function getCrewSkill(crew: CrewMember, skill: string): Skill | undefined {
	if (!crew.base_skills[skill]) return undefined;
	// Prefer markup skill (e.g. buffed BaseSkills) when available
	if (crew.markup?.skills) {
		return crew.markup.skills[skill];
	}
	// Then try direct skill (i.e. player ComputedSkill) if available
	else if (crew[skill]) {
		return {
			core: crew[skill].core,
			range_min: crew[skill].min,
			range_max: crew[skill].max,
			skill
		};
	}
	// Otherwise use base_skill if available
	else if (crew.base_skills[skill]) {
		return {...crew.base_skills[skill], skill};
	}
}

export function getCrewSlotSkill(crew: CrewMember, slot: number, type: string = ''): Skill | undefined {
	if (slot >= crew.skill_order.length) return undefined;
	// If core, simply return corresponding skill_order
	if (type === 'core' || type === '')
		return getCrewSkill(crew, crew.skill_order[slot]);
	// Otherwise we have to redetermine order by type
	const skillValues: { skill: Skill; value: number; }[] = [];
	crew.skill_order.forEach(skill => {
		const crewSkill: Skill | undefined = getCrewSkill(crew, skill);
		if (crewSkill) {
			const value: number = getSkillValue(crewSkill, type);
			skillValues.push({
				skill: crewSkill,
				value
			});
		}
	});
	skillValues.sort((a, b) => b.value - a.value);
	return skillValues[slot].skill;
}

// If skills undefined, ALL skills will be summed
export function getCrewSkillSum(crew: CrewMember, type: string, skills?: string[]): number | undefined {
	const valueType: string = ['', 'shuttle'].includes(type) ? 'core' : type;

	let values: number[] = [];
	crew.skill_order.forEach(skill => {
		if (!skills || skills.includes(skill)) {
			const crewSkill: Skill | undefined = getCrewSkill(crew, skill);
			if (crewSkill) values.push(getSkillValue(crewSkill, valueType));
		}
	});

	if (values.length === 0) return;

	if (type === 'shuttle') {
		const sortedValues: number[] = values.sort((a, b) => b - a);
		let sum: number = sortedValues[0];
		if (sortedValues.length > 1) sum += (sortedValues[1] / 4);
		return Math.floor(sum);
	}

	return values.reduce((prev, curr) => prev + curr, 0);
}

export function getSkillValue(skill: Skill, type: string): number {
	let value: number = 0;
	switch (type) {
		case 'avg':
			value = skill.range_min + Math.floor((skill.range_max - skill.range_min) / 2);
			break;
		case 'core':
			value = skill.core;
			break;
		case 'core+avg':
			value = skill.core + skill.range_min + Math.floor((skill.range_max - skill.range_min) / 2);
			break;
		case 'core+max':
			value = skill.core + skill.range_max;
			break;
		case 'core+min':
			value = skill.core + skill.range_min;
			break;
		case 'max':
			value = skill.range_max;
			break;
		case 'min':
			value = skill.range_min;
			break;
		case 'range':
			value = skill.range_max - skill.range_min;
			break;
		case 'voyage':
			value = Math.floor(skill.core + (skill.range_min + skill.range_max) / 2);
			break;
	}

	return value;
}

export function getCrewValueRank(crew: CrewMember, type: string, skills?: string[]): number | undefined {
	let rankName: string = '';
	if (!skills || skills.length === 3) {
		if (type === 'gauntlet' || type === 'avg')
			rankName = 'gauntletRank';
		else if (type === 'core')
			rankName = 'shuttleRank';
		else if (type === 'voyage')
			rankName = 'voyRank';
	}
	else {
		if (type === 'core')
			rankName = 'B';
		else if (type === 'gauntlet' || type === 'avg')
			rankName = 'G';
		else if (type === 'voyage')
			rankName = skills.length === 1 ? 'A' : 'V';
		if (rankName !== '') {
			skills.forEach(skill => {
				const short: string = CONFIG.SKILLS_SHORT.find(shorts => shorts.name === skill)!.short;
				rankName += `_${short}`;
			});
		}
	}
	if (rankName === '') return;
	return crew.ranks[rankName];
}

export function getCrewBestRank(crew: CrewMember, type: string): { rank: number; skills: string[]; } {
	let rankPrefix: string = 'B';
	if (type === 'gauntlet') rankPrefix = 'G';
	else if (type === 'voyage') rankPrefix = 'V';

	let bestRank: number = 5000;
	let bestSkills: string[] = [];

	if (type === 'voyage' && crew.ranks.voyTriplet) {
		bestRank = crew.ranks.voyTriplet.rank;
		bestSkills = crew.ranks.voyTriplet.name.split('/').map(skills => skills.trim());
	}

	Object.keys(crew.ranks).forEach(key => {
		if (key.startsWith(rankPrefix)) {
			if (crew.ranks[key] < bestRank) {
				bestRank = crew.ranks[key];
				bestSkills = key.substring(2).split('_');
			}
		}
	});

	return {
		rank: bestRank,
		skills: bestSkills
	};
}

/**
 * Returns a buffed set of BaseSkills
 * Based on applyCrewBuffs in crewutils, but does not apply directly to crew object
 */
export function getBuffedBaseSkills(crew: CrewMember, buffConfig: BuffStatTable | undefined, itemBonuses?: ItemBonusInfo[]): BaseSkills {
	const skills: BaseSkills = {} as BaseSkills;
	for (let skill in crew.base_skills) {
		skills[skill] = {...crew.base_skills[skill], skill};
	}

	if (!buffConfig) return skills;

	const getMultiplier = (skill: string, stat: string) => {
		if (!(`${skill}_${stat}` in buffConfig)) return 0;
		return buffConfig[`${skill}_${stat}`].multiplier + buffConfig[`${skill}_${stat}`].percent_increase;
	};

	for (let skill in crew.base_skills) {
		let core = 0;
		let min = 0;
		let max = 0;

		core = Math.round(crew.base_skills[skill].core * getMultiplier(skill, 'core'));
		min = Math.round(crew.base_skills[skill].range_min * getMultiplier(skill, 'range_min'));
		max = Math.round(crew.base_skills[skill].range_max * getMultiplier(skill, 'range_max'));

		if (itemBonuses?.length) {
			itemBonuses.filter(f => skill in f.bonuses).forEach((bonus) => {
				core += bonus.bonuses[skill].core ?? 0;
				min += bonus.bonuses[skill].range_min ?? 0;
				max += bonus.bonuses[skill].range_max ?? 0;
			});
		}

		skills[skill] = { core, range_min: min, range_max: max, skill };
	}

	return skills;
}

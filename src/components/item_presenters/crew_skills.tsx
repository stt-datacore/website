import React from 'react';
import {
	Accordion,
	Icon,
	Rating,
	Segment,
	SemanticICONS,
	Table
} from 'semantic-ui-react';

import { BaseSkills, CrewMember, PlayerSkill } from '../../model/crew';
import { GlobalContext } from '../../context/globalcontext';
import { applyCrewBuffs, oneCrewCopy } from '../../utils/crewutils';
import { BuffStatTable } from '../../utils/voyageutils';

import CrewStat from './crewstat';

type TBuffType = 'max' | 'player' | '';

interface IBuffOption {
	type: TBuffType;
	config: BuffStatTable | undefined;
}

type BaseSkillsSetProps = {
	/** Typically CrewMember.base_skills or PlayerCrew.skills. Values should be buffed or otherwise manipulated prior to use here. */
	skills: BaseSkills;
	/** Typically crew.skill_order. If not specified, order will default to order in BaseSkills. */
	skillOrder?: PlayerSkill[];
	scale?: number;
};

/** A standardized presentation of BaseSkills that is crew agnostic. */
export const BaseSkillsSet = (props: BaseSkillsSetProps) => {
	const { skills, scale } = props;
	const skillOrder: PlayerSkill[] = props.skillOrder ?? Object.keys(skills) as PlayerSkill[];
	return (
		<div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-evenly', alignItems: 'center', gap: '.25em' }}>
			{skillOrder.map(skill => (
				<CrewStat
					key={skill}
					skill_name={skill}
					data={skills[skill]}
					scale={scale ?? 1}
				/>
			))}
		</div>
	);
};

type CrewMemberSkillsProps = {
	crew: CrewMember;
	/** If enabled, the "All Fuses" table will be available. */
	showFuses?: boolean;
	/** If disabled, buffs cannot be toggled by user. */
	disableToggle?: boolean;
	/** BaseSkills will be 85% font-size. The "All Fuses" table will be a SemanticUI compact table. */
	compact?: boolean;
};

export const CrewMemberSkills = (props: CrewMemberSkillsProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { crew, showFuses, disableToggle, compact } = props;

	// The default buff is playerBuffs if player data set; otherwise maxBuffs if available; otherwise no buffs
	const [buffIndex, setBuffIndex] = React.useState<number>(0);

	const buffOptions = React.useMemo<IBuffOption[]>(() => {
		const options: IBuffOption[] = [];
		if (globalContext.player.buffConfig) {
			options.push({
				type: 'player',
				config: globalContext.player.buffConfig
			});
		}
		if (globalContext.maxBuffs) {
			options.push({
				type: 'max',
				config: globalContext.maxBuffs
			});
		}
		options.push({
			type: '',
			config: undefined
		});
		return options;
	}, [globalContext.player]);

	const skills = React.useMemo<BaseSkills>(() => {
		const index: number = buffIndex < buffOptions.length ? buffIndex : 0;
		const buffConfig: BuffStatTable | undefined = buffOptions[index].config;
		const basedCrew: CrewMember = oneCrewCopy(crew);
		const buffedSkills: BaseSkills | undefined = buffConfig ? applyCrewBuffs(basedCrew, buffConfig, true) : undefined;
		return buffedSkills ?? crew.base_skills;
	}, [crew, buffOptions, buffIndex]);

	return (
		<Segment raised>
			<div style={{ display: 'flex', flexDirection: 'column', rowGap: '.5em' }}>
				<BaseSkillsSet
					skillOrder={crew.skill_order as PlayerSkill[]}
					skills={skills}
					scale={compact ? .85 : 1}
				/>
				<div style={{ display: 'flex', justifyContent: 'center' }}>
					<SkillBuffNote
						buffType={buffOptions[buffIndex].type}
						toggleBuff={!disableToggle ? toggleBuff : undefined}
					/>
				</div>
				{showFuses && (
					<AllFuses
						crew={crew}
						buffConfig={buffOptions[buffIndex].config}
						compact={compact}
					/>
				)}
			</div>
		</Segment>
	);

	function toggleBuff(): void {
		let nextIndex: number = buffIndex + 1;
		if (nextIndex >= buffOptions.length) nextIndex = 0;
		setBuffIndex(nextIndex);
	}
};

type AllFusesProps = {
	crew: CrewMember;
	buffConfig: BuffStatTable | undefined;
	compact?: boolean;
};

const AllFuses = (props: AllFusesProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { crew, buffConfig, compact } = props;

	const [showPane, setShowPane] = React.useState<boolean>(false);

	const allBaseSkills = React.useMemo<BaseSkills[]>(() => {
		const allBaseSkills: BaseSkills[] = [];
		const debasedCrew: CrewMember = oneCrewCopy(crew);
		for (let rarity = 1; rarity <= crew.max_rarity; rarity++) {
			const skills: BaseSkills = crew.skill_data.find(sk => sk.rarity === rarity)?.base_skills ?? crew.base_skills;
			debasedCrew.base_skills = skills;
			const buffedSkills: BaseSkills | undefined = buffConfig ? applyCrewBuffs(debasedCrew, buffConfig, true) : undefined;
			allBaseSkills.push(buffedSkills ?? skills);
		}
		return allBaseSkills;
	}, [crew, buffConfig]);

	return (
		<Accordion>
			<Accordion.Title
				active={showPane}
				onClick={() => setShowPane(!showPane)}
			>
				<Icon name={showPane ? 'caret down' : 'caret right' as SemanticICONS} />
				<>{t('crew_page.all_fuses_ellipses')}</>
			</Accordion.Title>
			<Accordion.Content active={showPane}>
				{showPane && (
					<div style={{ overflowX: 'scroll' }}>
						<Table definition striped celled selectable unstackable compact={compact}>
							{renderTableHeader()}
							<Table.Body>
								{allBaseSkills.map((skills, idx) => (
									<FuseRow
										key={idx}
										crew={crew}
										rarity={idx + 1}
										skills={skills}
									/>
								))}
							</Table.Body>
							<Table.Footer>
								<Table.Row>
									<Table.HeaderCell colSpan={crew.skill_order.length + 1} textAlign='center'>
										Skills when fully leveled and fully equipped
									</Table.HeaderCell>
								</Table.Row>
							</Table.Footer>
						</Table>
					</div>
				)}
			</Accordion.Content>
		</Accordion>
	);

	function renderTableHeader(): React.ReactNode {
		return (
			<Table.Header>
				<Table.Row>
					<Table.HeaderCell />
					{crew.skill_order.map(skill =>
						<Table.HeaderCell key={skill} textAlign='center'>
							<img src={`${process.env.VITE_ASSETS_URL}atlas/icon_${skill}.png`} style={{ height: '1.1em' }} />
						</Table.HeaderCell>
					)}
				</Table.Row>
			</Table.Header>
		);
	}
};

type FuseRowProps = {
	crew: CrewMember;
	rarity: number;
	skills: BaseSkills;
};

const FuseRow = (props: FuseRowProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { playerData } = globalContext.player;
	const { crew, rarity, skills } = props;

	const ownedCount = React.useMemo<number>(() => {
		if (!playerData) return 0;
		return playerData.player.character.crew.filter(c => c.symbol === crew.symbol && c.rarity === rarity).length;
	}, [playerData]);

	return (
		<Table.Row key={rarity}>
			<Table.Cell textAlign='center'>
				<Rating defaultRating={rarity} maxRating={crew.max_rarity} icon='star' size='small' disabled />
				{ownedCount > 0 && (
					<React.Fragment>
						<br />{ownedCount} Owned
					</React.Fragment>
				)}
			</Table.Cell>
			{crew.skill_order.map(skill => (
				<Table.Cell key={skill} textAlign='center'>
					<b>{skills[skill].core}</b>
					<br /><small>+({skills[skill].range_min}-{skills[skill].range_max})</small>
				</Table.Cell>
			))}
		</Table.Row>
	);
};

type SkillBuffNoteProps = {
	buffType: TBuffType;
	toggleBuff?: () => void;
};

export const SkillBuffNote = (props: SkillBuffNoteProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { buffType, toggleBuff } = props;

	let note: string = 'No buffs applied';
	if (buffType === 'player')
		note = t('crew_page.player_buffs_applied');
	else if (buffType === 'max')
		note = t('crew_page.max_buffs_applied');

	return (
		<span
			style={{ cursor: toggleBuff ? 'pointer' : undefined }}
			onClick={() => { if (toggleBuff) toggleBuff(); }}
		>
			<span style={{ display: 'flex', alignItems: 'center' }}>
				{buffType !== '' && renderIcon()}
				<span>{note}</span>
			</span>
		</span>
	);

	function renderIcon(): React.ReactNode {
		let color: string = 'yellow';
		if (buffType === 'player') color = 'lightgreen';
		return (
			<Icon name='arrow alternate circle up' size='small' style={{ color }} />
		);
	}
};

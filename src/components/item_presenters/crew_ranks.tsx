import { Link, NavigateFunction, useNavigate } from 'react-router-dom';
import React from 'react';
import { Accordion, Divider, Header, Icon, Segment, SemanticICONS, SemanticWIDTHS, Statistic } from 'semantic-ui-react';

import CONFIG from '../../components/CONFIG';
import { StatLabel } from '../../components/statlabel';
import { GlobalContext } from '../../context/globalcontext';
import { CrewMember } from '../../model/crew';
import { PlayerCrew } from '../../model/player';
import { gradeToColor, numberToGrade, prettyObtained, printPortalStatus } from '../../utils/crewutils';
import { getCoolStats, translateSkills } from '../../utils/misc';
import { SHIP_DEFENSE_COLOR, SHIP_OFFENSE_COLOR } from '../ship/utils';
import { DEFAULT_MOBILE_WIDTH } from '../hovering/hoverstat';
import { printAM } from '../retrieval/context';

type CrewRankHighlightsProps = {
	crew: CrewMember;
	markdownRemark?: any;
	compact?: boolean;
	cool?: boolean;
};

export const CrewRankHighlights = (props: CrewRankHighlightsProps) => {
	const { crew, compact, cool } = props;
	const { t } = React.useContext(GlobalContext).localized;
	const navigate = useNavigate();
	const statStyle = cool ? { background: 'rgba(127, 127, 127, 0.25)', border: '1px solid #666' } : undefined;
	if (compact) {
		return (
			<div style={{ textAlign: 'center' }}>
				<StatLabel style={statStyle} title={t('rank_names.datascore')} value={renderColorGrade(crew.ranks.scores.overall_grade)} />
				<StatLabel style={statStyle} title={t('rank_names.cab_grade')} value={renderColorGrade(crew.cab_ov_grade)} />
				<StatLabel style={statStyle} title={t('rank_names.voyage_rank')} value={crew.ranks.voyRank} />
				<StatLabel style={statStyle} title={t('rank_names.gauntlet_rank')} value={crew.ranks.gauntletRank} />
				{crew.quipment_grade && <StatLabel style={statStyle} title={t('rank_names.quipment_score')} value={renderColorGrade(crew.quipment_grade)} />}
				{renderObtainableLabel()}
			</div>
		);
	}

	return (
		<React.Fragment>
			<div style={{
				display: "flex",
				flexDirection: "row",
				justifyContent: "space-between",
				alignItems: "center",
				margin: "0.25em",
				marginBottom: 0,
				marginRight: 0,
				marginLeft: 0,
				flexWrap: "wrap"
			}}>
				<StatLabel
				 	style={statStyle}
					title={t('rank_names.datascore')}
					size='jumbo'
					value={<div
						style={{
							fontWeight: "bold",
							color: gradeToColor(crew.ranks.scores.overall_grade) ?? undefined,
						}}
					>
						{crew.ranks.scores.overall_grade}
					</div>}
				/>
				<StatLabel
				 	style={statStyle}
					title={t('rank_names.cab_grade')}
					size='jumbo'
					value={
						<div
							style={{
								fontWeight: "bold",
								color: gradeToColor(
									crew.cab_ov_grade as string
								) ?? undefined,
							}}
						>
							{crew.cab_ov_grade ?? '?'}
						</div>
					}
				/>

				<StatLabel style={statStyle} title={t('rank_names.voyage_rank')}
					value={rankLinker(navigate, false, crew.ranks.voyRank, crew.symbol, 'ranks.voyRank')} />
				<StatLabel style={statStyle} title={t('rank_names.gauntlet_rank')}
					value={rankLinker(navigate, false, crew.ranks.gauntletRank, crew.symbol, 'ranks.gauntletRank')} />
			</div>

			<div style={{
				display: "flex",
				margin: "0.25em",
				marginTop: 0,
				marginRight: 0,
				marginLeft: 0,
				flexDirection: "row",
				justifyContent: "space-between",
				alignItems: "center",
				flexWrap: "wrap"
			}}>

				<StatLabel
				 	style={statStyle}
					title={t('rank_names.scores.overall_rank')}
					value={crew.ranks.scores.overall_rank ? rankLinker(navigate, false, crew.ranks.scores.overall_rank, crew.symbol, 'ranks.scores.overall', 'descending', 'rarity:' + crew.max_rarity) : '?'}
				/>

				<StatLabel
					style={statStyle}
					title={t('rank_names.cab_rank')}
					value={crew.cab_ov_rank ? rankLinker(navigate, false, crew.cab_ov_rank, crew.symbol, 'cab_ov', 'descending', 'rarity:' + crew.max_rarity) : '?'}
				/>

				{renderObtainableLabel()}

				{crew.quipment_grade && <StatLabel style={statStyle} title={t('rank_names.quipment_score')} value={<span style={{ color: gradeToColor(crew.quipment_grade) ?? undefined }}>{numberToGrade(crew.quipment_grade)}</span>} />}
				{/* {markdownRemark.frontmatter.events !== null && (
				<StatLabel title="Events" value={markdownRemark.frontmatter.events} />
				)} */}
			</div>
		</React.Fragment>
	);

	function renderColorGrade(grade: string | number): React.ReactNode {
		return (
			<span style={{ color: gradeToColor(grade) ?? undefined }}>
				{typeof grade === 'number' ? numberToGrade(grade) : grade}
			</span>
		);
	}

	function renderObtainableLabel(): React.ReactNode {
		const isNever: boolean = printPortalStatus(crew, t) === t('global.never');

		if (!isNever) {
			return (
				<React.Fragment>
					{crew.in_portal && !!crew.unique_polestar_combos?.length &&
						<StatLabel
							style={statStyle}
							title={<>
								<div style={{ width: "100%", textAlign: "center", display: 'flex', flexDirection: 'column', justifyContent: 'center', color: crew.in_portal ? 'lightgreen' : undefined, fontWeight: crew.in_portal ? 'bold' : undefined }}>
									{t('base.uniquely_retrievable')}
								</div>
							</>}
							value="" />
						||
						<StatLabel
							style={statStyle}
							title={t('global.portal')}
							value={<>
								<div style={{ color: crew.in_portal ? 'lightgreen' : undefined, fontWeight: crew.in_portal ? 'bold' : undefined }}>
									{printPortalStatus(crew, t, true, false)}
								</div>
							</>}
						/>
					}
				</React.Fragment>
			);
		}

		return (
			<StatLabel
				style={statStyle}
				title={<>
					<div style={{ width: "100%", color: CONFIG.RARITIES[5].color, textAlign: !crew.antimatter_bonus ? "center" : 'left', display: 'flex', flexDirection: 'column', justifyContent: 'center', fontWeight: 'bold' }}>
						{prettyObtained(crew, t, true)}
					</div>
				</>}
				value={crew.antimatter_bonus ?
					(<>
					{printAM(crew.antimatter_bonus, t, false, '24px', true)}
					</>)
					: ''}
			/>
		);
	}
};

type CrewRanksProps = {
	crew: CrewMember;
	myCrew?: PlayerCrew[];
};

export const CrewRanks = (props: CrewRanksProps) => {
	const { crew, myCrew } = props;
	const navigate = useNavigate();
	const { t } = React.useContext(GlobalContext).localized;
	const [showPane, setShowPane] = React.useState(false);
	const title = !!myCrew ? getMyCrewTitle(crew, myCrew) : getCoolStats(t, crew, false);
	return (
		<Accordion style={{}}>
			<Accordion.Title
				active={showPane}
				onClick={() => setShowPane(!showPane)}
			>
				<Icon name={showPane ? 'caret down' : 'caret right' as SemanticICONS} />
				{!showPane && <>{title}</>}
				{showPane && (
					<React.Fragment>
						{!!myCrew ? t('cool_stats.ranks_on_your_roster') : t('cool_stats.all_ranks')}:
					</React.Fragment>
				)}
			</Accordion.Title>
			<Accordion.Content active={showPane}>
				{showPane && (
					<div style={{ marginBottom: '1em' }}>
						{renderOtherRanks()}
					</div>
				)}
			</Accordion.Content>
		</Accordion>
	);

	function renderOtherRanks(): React.ReactNode {
		let v = [] as React.ReactNode[];
		let g = [] as React.ReactNode[];
		let b = [] as React.ReactNode[];
		let o = [] as React.ReactNode[];

		const isMobile = typeof window !== 'undefined' && window.innerWidth <= DEFAULT_MOBILE_WIDTH;
		const widths: SemanticWIDTHS = isMobile ? 'two' : 'three';
		const skillName = (shortName: string) => {
			let ns = CONFIG?.SKILLS_SHORT_ENGLISH?.find(c => c.short === shortName)?.name;
			if (ns) return CONFIG.SKILLS[ns];
			else return null;
		}

		const rankHandler = (rank: string) => myCrew
			? myCrew.filter(c => c.ranks[rank] && crew.ranks[rank] > c.ranks[rank]).length + 1
			: crew.ranks[rank];

		const tripletHandler = (rank: string) => myCrew
			? myCrew.filter(c => c.ranks[rank] &&
				c.ranks[rank].name == crew.ranks[rank].name &&
				crew.ranks[rank].rank > c.ranks[rank].rank).length + 1
			: crew.ranks[rank].rank;

		const formatLabel = (label: string) => {
			let output: string | React.ReactNode = '';
			if (label.length > 15) {
				output = label.split(' ').reduce((p, n) => p ? <>{p} {n}</> : <>{n}</>, <></>)
			}
			else {
				output = label;
			}
			return (
				<div style={{textWrap: 'wrap', width: '12em', textAlign: 'center', margin: 'auto'}}>
					{output}
				</div>
			);
		}

		// Need to filter by skills first before sorting by voyage triplet
		const tripletFilter = crew.ranks.voyTriplet
			? crew.ranks.voyTriplet.name.split('/')
				.map((s: string) => 'skill:' + s.trim())
				.reduce((prev: string, curr: string) => prev + ' ' + curr)
			: '';

		for (let rank in crew.ranks) {
			if (rank.startsWith('V_')) {
				v.push(
					<Statistic key={rank}>
						<Statistic.Label>{translateSkills(rank.slice(2).replace('_', ' / '), ' / ')}</Statistic.Label>
						<Statistic.Value>{crew.ranks[rank] && rankLinker(navigate, !!myCrew, rankHandler(rank), crew.symbol, 'ranks.' + rank)}</Statistic.Value>
					</Statistic>
				);
			} else if (rank.startsWith('G_')) {
				g.push(
					<Statistic key={rank}>
						<Statistic.Label>{translateSkills(rank.slice(2).replace('_', ' / '), ' / ')}</Statistic.Label>
						<Statistic.Value>{crew.ranks[rank] && rankLinker(navigate, !!myCrew, rankHandler(rank), crew.symbol, 'ranks.' + rank)}</Statistic.Value>
					</Statistic>
				);
			} else if (rank.startsWith('B_') && crew.ranks[rank]) {
				b.push(
					<Statistic key={rank}>
						<Statistic.Label>{skillName(rank.slice(2))}</Statistic.Label>
						<Statistic.Value>{crew.ranks[rank] && rankLinker(navigate, !!myCrew, rankHandler(rank), crew.symbol, CONFIG.SKILLS_SHORT.find(c => c.short === rank.slice(2))?.name ?? "", 'descending')}</Statistic.Value>
					</Statistic>
				);
			} else if (rank.endsWith("_rank")) {
				if (rank === 'ship_rank') {
					let label = formatLabel(t(`rank_names.scores.${rank.replace('_rank', '')}`));
					let color = gradeToColor((crew.ranks.scores.ship.overall / 100), false);
					let adv = crew.ranks.scores.ship.kind.slice(0, 1);
					let advjsx = <span style={{color: adv === 'o' ? SHIP_OFFENSE_COLOR : SHIP_DEFENSE_COLOR}}>{t(`rank_names.advantage.${adv}`)}</span>
					o.push(
						<Statistic key={rank}>
							<Statistic.Label>{label}</Statistic.Label>
							<Statistic.Value style={{ color }}>{advjsx}&mdash;{crew.ranks[rank]}</Statistic.Value>
						</Statistic>
					)
				}
				else {
					let label = formatLabel(t(`rank_names.scores.${rank.replace('_rank', '')}`));
					let color = gradeToColor((crew.ranks.scores[rank.replace("_rank", "")] ?? 0) / 100, false);
					o.push(
						<Statistic key={rank}>
							<Statistic.Label>{label}</Statistic.Label>
							<Statistic.Value style={{ color }}>{crew.ranks[rank]}</Statistic.Value>
						</Statistic>
					)
				}
			}
		}
		for (let rank in crew.ranks.scores) {
			if (rank.endsWith('_rank')) {
				let label = formatLabel(t(`rank_names.scores.${rank.replace('_rank', '')}`));
				let color = gradeToColor((crew.ranks.scores[rank.replace("_rank", "")] ?? 0) / 100, false);
				if (rank.includes('ship')) {
					color = gradeToColor(crew.ranks.scores.ship.overall / 100, false);
				}
				o.push(
					<Statistic key={rank}>
						<Statistic.Label>{label}</Statistic.Label>
						<Statistic.Value style={{ color }}>{crew.ranks.scores[rank]}</Statistic.Value>
					</Statistic>
				)
			}
		}

		return (
			<React.Fragment>
				<Segment>
					<Header as="h5">{t('cool_stats.base_ranks')}</Header>
					<Statistic.Group widths={b.length === 1 ? "one" : widths} size={'mini'} style={{ paddingBottom: '0.5em' }}>
						{b}
					</Statistic.Group>
				</Segment>
				<Segment>
					<Header as="h5">{t('cool_stats.voyage_skill_ranks')}</Header>
					{crew.ranks.voyTriplet && (
						<React.Fragment>
							<Statistic.Group widths="one" size={'mini'}>
								<Statistic>
									<Statistic.Label>{translateSkills(crew.ranks.voyTriplet.name, ' / ')}</Statistic.Label>
									<Statistic.Value>{rankLinker(navigate, !!myCrew, tripletHandler('voyTriplet'), crew.symbol, 'ranks.voyRank', 'ascending', tripletFilter)}</Statistic.Value>
								</Statistic>
							</Statistic.Group>
							<Divider />
						</React.Fragment>
					)}
					<Statistic.Group widths={widths} size={'mini'} style={{ paddingBottom: '0.5em' }}>
						{v}
					</Statistic.Group>
				</Segment>
				<Segment>
					<Header as="h5">{t('cool_stats.gauntlet_pair_ranks')}</Header>
					<Statistic.Group widths={widths} size={'mini'} style={{ paddingBottom: '0.5em' }}>
						{g}
					</Statistic.Group>
				</Segment>
				{!myCrew?.length && <Segment>
					<Header as="h5">{t('rank_names.datascore_ranks')}</Header>
					<Statistic.Group widths={widths} size={'mini'} style={{ paddingBottom: '0.5em' }}>
						{o}
					</Statistic.Group>
				</Segment>}
			</React.Fragment>
		);
	}

	function getMyCrewTitle(crew: CrewMember, roster: PlayerCrew[]): string {
		let skillCount = Object.entries(crew.base_skills).length;
		const rankHandler = (prefix: string) => {
			let [name, rank] = Object.entries(crew.ranks)
				.filter(([k, v]) => k.startsWith(prefix))
				.map(([k, v]) => [k, roster.filter((c) => c.ranks[k] < crew.ranks[k]).length + 1])
				.sort(([k1, v1], [k2, v2]) => (v1 as number) - (v2 as number))[0];
			return [
				translateSkills((name as string).slice(2).replace('_', '/')),
				rank
			];
		}

		if (skillCount == 3) {
			let rank = roster.filter((c) =>
				c.ranks.voyTriplet &&
				c.ranks.voyTriplet.name == crew.ranks.voyTriplet?.name &&
				crew.ranks.voyTriplet.rank > c.ranks.voyTriplet.rank).length + 1

			return t('cool_stats.rank_skill_roster', { rank: `${rank}`, skill: translateSkills(crew.ranks.voyTriplet!.name, " / ") });
		} else if (skillCount == 2) {
			let [voyRankName, voyRank] = rankHandler('V');
			let [gauntRankName, gauntRank] = rankHandler('G');

			if (voyRank < gauntRank)
				return t('cool_stats.voyage_pair_roster', { rank: `${voyRank}`, skill: `${voyRankName}` })
			//return `#${voyRank} ${voyRankName} voyage pair in your roster`;
			else if (voyRank > gauntRank)
				return t('cool_stats.gauntlet_pair_roster', { rank: `${gauntRank}`, skill: `${gauntRankName}` });
			else
				return t('cool_stats.voyage_gauntlet_pair_roster', { rank: `${voyRank}`, skill: `${voyRankName}` })
		} else {
			let [baseName, baseRank] = rankHandler('B');
			return t('cool_stats.base_roster', { rank: `${baseRank}`, skill: `${baseName}` });
		}
	}
};

const rankLinker = (navigate: NavigateFunction, roster: boolean, rank: number, symbol: string, column: string, direction: string = 'ascending', search: string | undefined = undefined) => {
	if (roster) return (<>{rank}</>);
	const linkState = {
		search: search ?? '',
		column: column,
		direction: direction ?? 'ascending',
		highlight: symbol ?? ''
	};
	const baseUrl = '/';
	let params = '';
	Object.entries(linkState).forEach(entry => {
		if (entry[1] !== '') {
			if (params !== '') params += '&';
			params += entry[0] + '=' + encodeURI(entry[1]);
		}
	});
	const url = params !== '' ? baseUrl + '?' + params : baseUrl;
	return (
		<Link
			to={url}
			//onClick={(event) => clickLink(event)}
		>
			{rank}
		</Link>
	);

	// On left clicks, use state instead of URL params because it's a little faster and cleaner
	function clickLink(e: React.MouseEvent<HTMLAnchorElement, MouseEvent>) {
		if (e.button === 0) {
			e.preventDefault();
			navigate(baseUrl, { state: linkState });
		}
	}
};

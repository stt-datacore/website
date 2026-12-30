import React from 'react';
import {
	Icon,
	Image,
	Label,
	Message,
	Segment
} from 'semantic-ui-react';

import { CrewMember } from '../../model/crew';
import { GlobalContext } from '../../context/globalcontext';
import { useStateWithStorage } from '../../utils/storage';

import { IDataGridSetup } from '../dataset_presenters/model';
import { DataGrid } from '../dataset_presenters/datagrid';
import { IPresenterSession } from '../roster_presenter/model';

import CONFIG from '../CONFIG';

interface IDiscoveredBehold {
	id: number;
	name: string;
	choices: CrewMember[];
	source: 'player' | 'url';
	rarities: Set<number>;
}

interface ITrackedBeholds {
	[id: string]: ITrackedBehold;
}

interface ITrackedBehold {
	viewed?: boolean;
	desiredId?: number;
	dismissed?: boolean;
}

type BeholdPickerProps = {
	session: IPresenterSession;
	setSession: (session: IPresenterSession) => void;
};

export const BeholdPicker = (props: BeholdPickerProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { ephemeral } = globalContext.player;
	const { session, setSession } = props;

	const [trackedBeholds, setTrackedBeholds] = useStateWithStorage<ITrackedBeholds>('behold/tracked', {});

	const [beholds, setBeholds] = React.useState<IDiscoveredBehold[]>([]);
	const [loadedBehold, setLoadedBehold] = React.useState<number | undefined>(undefined);

	const selectedIds = React.useMemo<number[]>(() => {
		return session.filters.selected_ids ?? [];
	}, [session.filters.selected_ids]);

	const discoveredBeholds = React.useMemo<IDiscoveredBehold[]>(() => {
		const beholds: IDiscoveredBehold[] = [];
		ephemeral?.beholdRolls?.forEach(roll => {
			const choices: CrewMember[] = getCrewChoices(roll.options.map(option => option.symbol));
			beholds.push({
				id: roll.id,
				name: choices.map(crew => crew.name).join(', '),
				choices,
				source: 'player',
				rarities: new Set<number>(choices.map(crew => crew.max_rarity))
			});
		});
		return beholds;
	}, [ephemeral?.beholdRolls]);

	React.useEffect(() => {
		const beholds: IDiscoveredBehold[] = discoveredBeholds.filter(behold =>
			!trackedBeholds[behold.id] || !trackedBeholds[behold.id].dismissed
		);
		setBeholds(beholds);
		if (beholds.length === 0 || selectedIds.length > 0) return;
		const behold: IDiscoveredBehold = beholds[0];
		if (!trackedBeholds[behold.id] || !trackedBeholds[behold.id].viewed) {
			setSession({
				...session,
				filters: {
					...session.filters,
					selected_ids: behold.choices.map(choice => choice.id)
				}
			});
		}
	}, [discoveredBeholds, trackedBeholds]);

	React.useEffect(() => {
		let loadedBehold: number | undefined;
		beholds.forEach(behold => {
			let isMatch: boolean = true;
			if (selectedIds.length !== behold.choices.length) {
				isMatch = false;
			}
			else {
				for (let i = 0; i < selectedIds.length; i++) {
					if (selectedIds[i] !== behold.choices[i].id) {
						isMatch = false;
						break;
					}
				}
			}
			if (isMatch) loadedBehold = behold.id;
		});
		setLoadedBehold(loadedBehold);
		if (loadedBehold) {
			trackedBeholds[loadedBehold] ??= {};
			trackedBeholds[loadedBehold].viewed = true;
			setTrackedBeholds({...trackedBeholds});
		}
	}, [selectedIds]);

	if (beholds.length === 0) return <></>;

	const gridSetup: IDataGridSetup = {
		gridProps: {
			columns: 3,
			centered: true,
			stackable: true,
			doubling: true
		},
		renderGridColumn: (datum) => renderGridColumn(datum as IDiscoveredBehold),
		defaultSort: { id: 'id', firstSort: 'ascending' }
	};

	return (
		<div style={{ margin: '1em 0' }}>
			<DataGrid
				id='behold/beholdpicker'
				data={beholds}
				setup={gridSetup}
			/>
		</div>
	);

	function getCrewChoices(crewSymbols: string[]): CrewMember[] {
		const choices: CrewMember[] = [];
		crewSymbols.forEach(symbol => {
			const crew: CrewMember | undefined = globalContext.core.crew.find(crew => crew.symbol === symbol);
			if (crew) choices.push(crew);
		});
		return choices;
	}

	function renderGridColumn(behold: IDiscoveredBehold): React.ReactNode {
		const isLoaded: boolean = loadedBehold === behold.id;
		const overflow: number = behold.choices.length - 3;

		let title: string = 'Compare Crew';
		let style: React.CSSProperties = {};
		let borderColor: string = 'grey';
		if (behold.source === 'player') {
			title = 'Mixed Behold!';
			if (behold.rarities.size === 1) {
				const rarity: number = [...behold.rarities][0];
				title = `${CONFIG.RARITIES[rarity].name} Behold!`;
				borderColor = CONFIG.RARITIES[rarity].color;
				const gradientRGB: string = CONFIG.RARITIES[rarity].rgb.replace(', 1)', ', 0.1)');
				style = {
					backgroundImage: `linear-gradient(to bottom, rgba(127,127,127,0), ${gradientRGB}, rgba(127,127,127,0))`
				};
			}
		}

		return (
			<div
				style={{
					maxWidth: '350px',
					margin: '0 auto',
					cursor: !isLoaded ? 'pointer' : undefined
				}}
				onClick={!isLoaded ? () => loadBehold(behold.choices) : undefined}
			>
				<Message
					size='small'
					attached='top'
					onDismiss={(e) => {
						dismissBehold(behold.id);
						e.stopPropagation();
					}}
				>
					<Message.Content>
						<Message.Header>
							{title}
						</Message.Header>
					</Message.Content>
				</Message>
				<Segment
					attached='bottom'
					style={{...style, border: isLoaded ? `1px solid ${borderColor}` : undefined}}
				>
					<div style={{ display: 'flex', justifyContent: 'space-around', columnGap: '1em' }}>
						{behold.choices.slice(0, 3).map(crew => renderChoice(behold.id, crew, isLoaded))}
					</div>
					{overflow > 0 && (
						<div style={{ textAlign: 'center' }}>
							+{overflow} other{overflow !== 1 ? 's' : ''}
						</div>
					)}
				</Segment>
			</div>
		);
	}

	function renderChoice(beholdId: number, crew: CrewMember, canToggle: boolean): React.ReactNode {
		const isDesired: boolean = trackedBeholds[beholdId]?.desiredId === crew.id;
		return (
			<Image
				key={crew.id}
				onClick={canToggle ? () => toggleChoice(beholdId, crew.id) : undefined}
				style={{ cursor: 'pointer' }}
			>
				<div>
					<img src={`${process.env.VITE_ASSETS_URL}${crew.imageUrlPortrait}`} width='72px' height='72px' />
				</div>
				{isDesired && (
					<Label floating circular color='green'>
						<Icon name='check' fitted />
					</Label>
				)}
			</Image>
		);
	}

	function loadBehold(choices: CrewMember[]): void {
		setSession({
			...session,
			filters: {
				...session.filters,
				selected_ids: choices.map(crew => crew.id)
			},
			// Reset sort to default to match behold order
			sortField: { id: '' },
			sortDirection: 'ascending',
			page: 1
		});
	}

	function dismissBehold(beholdId: number): void {
		trackedBeholds[beholdId] ??= {};
		trackedBeholds[beholdId].dismissed = true;
		setTrackedBeholds({...trackedBeholds});
		if (loadedBehold === beholdId) {
			setSession({
				...session,
				filters: {
					...session.filters,
					selected_ids: []
				}
			});
		}
	}

	function toggleChoice(beholdId: number, crewId: number): void {
		trackedBeholds[beholdId] ??= {};
		if (trackedBeholds[beholdId].desiredId === crewId)
			delete trackedBeholds[beholdId].desiredId;
		else
			trackedBeholds[beholdId].desiredId = crewId;
		setTrackedBeholds({...trackedBeholds});
	}
};

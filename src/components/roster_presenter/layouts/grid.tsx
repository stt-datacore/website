import React from 'react';
import { Link } from 'react-router-dom';
import {
	Button,
	Card,
	Icon,
	Image,
	Label,
	SemanticWIDTHS,
	StrictGridProps
} from 'semantic-ui-react';

import { CrewMember } from '../../../model/crew';
import { GlobalContext } from '../../../context/globalcontext';

import CONFIG from '../../CONFIG';
import { IEssentialData } from '../../dataset_presenters/model';
import { DataGrid } from '../../dataset_presenters/datagrid';
import { CrewOwnedRarities } from '../../dataset_presenters/elements/crewownedrarities';
import { ClassicPresenter } from '../../item_presenters/classic_presenter';

import { IActivatedInstances, IPresenterSession } from '../model';

type GridLayoutProps = {
	session: IPresenterSession;
	activated: IActivatedInstances;
	data: CrewMember[];
	totalPages: number;
	dismissCrew: (crewId: number) => void;
};

export const GridLayout = (props: GridLayoutProps) => {
	const { session, activated, data, totalPages, dismissCrew } = props;

	const gridProps: StrictGridProps = {
		columns: data.length >= 3 ? 3 : 2 as SemanticWIDTHS,
		centered: true,
		stackable: true,
		doubling: true
	};

	return (
		<React.Fragment>
			<DataGrid
				id='behold/classic'
				data={data}
				setup={{
					gridProps,
					renderGridColumn: (datum: IEssentialData) => renderCrewCard(datum as CrewMember),
					itemsPerPage: 12,
					defaultSort: { id: '' }
				}}
				controlledSort={{
					sortField: activated.sortField,
					sortDirection: session.sortDirection
				}}
				controlledPagination={{
					activePage: session.page,
					totalPages: totalPages
				}}
			/>
		</React.Fragment>
	);

	function renderCrewCard(crew: CrewMember): React.ReactNode {
		return (
			<CardCrew
				key={crew.id}
				crew={crew}
				selectedIds={session.filters.selected_ids ?? []}
				dismissCrew={dismissCrew}
			/>
		);
	}
};

type CardCrewProps = {
	crew: CrewMember;
	selectedIds: number[];
	dismissCrew: (crewId: number) => void;
};

const CardCrew = (props: CardCrewProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { crew, selectedIds, dismissCrew } = props;

	const borderColor: string = CONFIG.RARITIES[crew.max_rarity].color;
	const gradientRGB: string = CONFIG.RARITIES[crew.max_rarity].rgb.replace(', 1)', ', 0.1)');
	const style: React.CSSProperties = {
		border: `2px solid ${borderColor ?? ''}`,
		backgroundImage: `linear-gradient(to bottom, rgba(127,127,127,0), ${gradientRGB} 120px, rgba(127,127,127,0) 550px)`
	};

	return (
		<Card fluid style={style}>
			{selectedIds.includes(crew.id) && (
				<Label as='a' corner='right' onClick={() => dismissCrew(crew.id)}>
					<Icon name='x' color='red' style={{ cursor: 'pointer' }} />
				</Label>
			)}
			<Card.Content>
				<Image src={`${process.env.VITE_ASSETS_URL}${crew.imageUrlFullBody}`} floated='right' size='small' />
				<Card.Header>
					<Link to={`/crew/${crew.symbol}`}>{crew.name}</Link>
				</Card.Header>
				<div style={{ margin: '.25em 0 1em' }}>
					<CrewOwnedRarities crew={crew} label />
				</div>
				<ClassicPresenter
					crew={crew}
					fields={['rank_highlights', 'ranks', 'skill_fuses', 'ship_ability', 'traits', 'collections', 'crew_demands', 'retrievals', 'cross_fuses', 'date_added']}
					fieldScale={[{
						field: 'ship_ability',
						fontSize: '0.9em'
					}]}
					compact={true}
				/>
				<div style={{ marginTop: '2em', display: 'flex', justifyContent: 'flex-end' }}>
					<Button onClick={() => { dismissCrew(crew.id); }}>
						<Icon name='x' color='red' />
						{t('crew_views.dismiss', { crew: crew.short_name })}
					</Button>
				</div>
			</Card.Content>
		</Card>
	);
};

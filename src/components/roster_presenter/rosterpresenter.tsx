import React from 'react';
import {
	Button,
	Form,
	Loader,
	Message,
	Pagination,
	TransitionablePortal
} from 'semantic-ui-react';

import { CrewMarkup, CrewMember } from '../../model/crew';
import { GlobalContext } from '../../context/globalcontext';
import { getBuffedBaseSkills } from '../../utils/crewmember';
import { BuffStatTable } from '../../utils/voyageutils';

import { IEssentialData, TSortDirection } from '../dataset_presenters/model';
import { useDataPreparer, useDataSorter } from '../dataset_presenters/usedata';
import { SkillBuffNote } from '../item_presenters/crew_skills';

import { IActivatedInstances, IPresenterRequests, IPresenterSession, IPresenterData, IRosterFilters, ISortFieldInstance, TBuffType, TMarkupMethod } from './model';
import { GridLayout } from './layouts/grid';
import { TableLayout } from './layouts/table';
import { CrewPicker } from './crewpicker';
import { RosterOptions } from './options';
import { useSchemas } from './useschemas';
import { sortCrewByTiebreaker } from './utils';

interface IDataRequest {
	markups?: TMarkupMethod[];
	filters?: IRosterFilters;
	sortField?: ISortFieldInstance;
	sortDirection?: TSortDirection;
}

const defaultInstances: IActivatedInstances = {
	columns: [],
	sortField: { id: '' },
	filters: [],
	controls: []
};

const ITEMS_PER_PAGE: number = 12;

type RosterPresenterProps = {
	roster: IPresenterData;
	session: IPresenterSession;
	setSession: (session: IPresenterSession) => void;
};

export const RosterPresenter = (props: RosterPresenterProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { playerData, buffConfig: playerBuffs } = globalContext.player;
	const { roster, session, setSession } = props;

	const [isLoading, setIsLoading] = React.useState<boolean>(false);

	// Copy of master dataset to mark up
	const [markableData, setMarkableData] = React.useState<CrewMember[] | undefined>(undefined);

	// Mark up crew, e.g apply buffs (triggered by initial selections OR by markup request)
	const prepareMarkableData = useDataPreparer<CrewMember>(
		[{ markup: (crew) => markUpCrew(crew) }],
		{ batchesPerPass: 2 }
	);

	// Filtered and sorted dataset; this is the data that is paginated and rendered
	const [sortableData, setSortableData] = React.useState<CrewMember[]>([]);

	// Filter by selection ids (triggered by change to selections OR after any preparation of markableData)
	const prepareSortableData = useDataPreparer<CrewMember>(
		[{ match: (crew) => filterCrew(crew) }],
		{ batchesPerPass: 4 }
	);

	// Sort (triggered by sort request OR after any preparation of sortableData)
	const prepareSortedData = useDataSorter<CrewMember>();

	const [presenterRequests, setPresenterRequests] = React.useState<IPresenterRequests>({});
	const [dataRequest, setDataRequest] = React.useState<IDataRequest | undefined>(undefined);

	// Activated instances are columns, sorts, etc converted from session variables to DataTableColumns, DataTableSorts, etc
	//	Deferred data demands are also handled when instances are activated
	const [activated, setActivated] = React.useState<IActivatedInstances>(defaultInstances);
	const prepareInstances = useSchemas(
		setPresenterRequests,
		{ onProgress: (progress) => { if (progress < 100) setIsLoading(true); } }
	);

	// Create activated instances from session variables
	React.useEffect(() => {
		setPresenterRequests({
			columns: session.columns,
			sortField: session.sortField,
			filters: session.filters,
			controls: session.controls,
			sortDirection: session.sortDirection,
			pinnedId: session.pinnedId
		});
	}, []);

	React.useEffect(() => {
		const updatedSession: IPresenterSession = {...session, ...presenterRequests};
		prepareInstances(updatedSession).then(({ instances: updatedInstances, markups }) => {
			// Trigger preparation of data when changing markups, sort, and/or filters
			if (markups.length > 0 || presenterRequests.sortField || presenterRequests.filters) {
				const updatedDataRequest: IDataRequest = {};
				// Request initial markups here (i.e. apply buffs)
				if (!markableData) updatedDataRequest.markups = [markUpSkills];
				if (markups.length > 0) {
					updatedDataRequest.markups ??= [];
					updatedDataRequest.markups = updatedDataRequest.markups.concat(markups);
				}
				if (presenterRequests.sortField) {
					// Use instances sortField, since session may not have customSort
					updatedDataRequest.sortField = updatedInstances.sortField;
					updatedDataRequest.sortDirection = presenterRequests.sortDirection ?? 'ascending';
				}
				if (presenterRequests.filters) {
					updatedDataRequest.filters = presenterRequests.filters;
				}
				setDataRequest(updatedDataRequest);
			}
			else if (presenterRequests.pinnedId !== undefined) {
				validatePin(updatedSession);
			}
			setActivated(updatedInstances);
			setSession(updatedSession);
		});
	}, [presenterRequests]);

	React.useEffect(() => {
		if (!dataRequest) return;
		setIsLoading(true);
		// Bypass preparers depending on request
		const bypassMarkup: boolean = !dataRequest.markups;
		const bypassFilter: boolean = bypassMarkup && !dataRequest.filters;
		// Reuse markable data if available; otherwise initialize markable data from source dataset
		prepareMarkableData(markableData ?? roster.data, bypassMarkup).then(markableData => {
			// Reuse sortable data if no changes to filters; otherwise apply filters to markable data
			prepareSortableData(bypassFilter ? sortableData : markableData, bypassFilter).then(sortableData => {
				let sortField: ISortFieldInstance = dataRequest.sortField ?? activated.sortField;
				// Specify customSort for default sort here as sortByIndex requires current state of selectedIds
				if (sortField.id === '') sortField.customSort = sortByIndex;
				prepareSortedData(
					sortableData,
					sortField,
					dataRequest.sortDirection ?? session.sortDirection
				).then(sortedData => {
					setDataRequest(undefined);
					setMarkableData(markableData);
					setSortableData(sortedData);
					let page: number = 1;
					if (session.pinnedId !== undefined) {
						validatePin(session, sortedData);
						page = session.pinnedId !== '' ? session.page : 1;
					}
					setSession({...session, page});
				});
			});
		});
	}, [dataRequest]);

	const pagedData = React.useMemo<CrewMember[]>(() => {
		return sortableData.slice(ITEMS_PER_PAGE * (session.page - 1), ITEMS_PER_PAGE * session.page);
	}, [sortableData, session.page]);

	React.useEffect(() => {
		setIsLoading(false);
	}, [pagedData]);

	// Hack to observe behold picker selections
	React.useEffect(() => {
		updateFilters({ selected_ids: session.filters.selected_ids });
	}, [session.filters.selected_ids]);

	// Scroll here when paginating
	const topAnchor = React.useRef<HTMLDivElement>(null);

	const totalPages: number = Math.ceil(sortableData.length / ITEMS_PER_PAGE);

	return (
		<React.Fragment>
			<div ref={topAnchor} />
			<div style={{ marginTop: '1em' }}>
				{/* Searchable query box goes here */}
				<CrewPicker
					rosterCrew={roster.data}
					filters={session.filters}
					pinnedId={session.pinnedId ?? ''}
					setRequests={setPresenterRequests}
				/>
				<RosterOptions
					session={session}
					setSession={setSession}
					activated={activated}
					// data={data}
					updateColumns={updateColumns}
					updateSort={updateSort}
					updateFilters={updateFilters}
				/>
			</div>
			{pagedData.length > 0 && (
				<div style={{ marginTop: '2em' }}>
					{session.layout === 'classic' && (
						<GridLayout
							session={session}
							activated={activated}
							data={pagedData}
							totalPages={totalPages}
							dismissCrew={dismissCrew}
						/>
					)}
					{session.layout === 'table' && (
						<TableLayout
							session={session}
							activated={activated}
							data={pagedData}
							updateSort={updateSort}
						/>
					)}
					<Form style={{ marginTop: '2em' }}>
						<Form.Group inline className='centerOnWrap'>
							<Form.Field>
								<Pagination
									totalPages={totalPages}
									activePage={session.page}
									onPageChange={(e, { activePage }) => {
										setSession({...session, page: activePage as number, pinnedId: ''});
										scrollToAnchor();
									}}
									boundaryRange={1}
									ellipsisItem={false}
									firstItem={false}
									lastItem={false}
								/>
							</Form.Field>
							<Form.Field className='floatRight'>
								<Button onClick={() => scrollToAnchor()}>
									Back to top
								</Button>
							</Form.Field>
						</Form.Group>
					</Form>
					<Message style={{ marginTop: '3em' }}>
						<Message.Content>
							<div>
								Ranking and scoring assume all crew are immortalized with max buffs applied.
							</div>
							{session.layout === 'table' && (
								<div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '.5em' }}>
									<span>
										Skill values in table assume crew is immortalized.
									</span>
									<SkillBuffNote
										buffType={session.buffs}
										toggleBuff={toggleBuff}
									/>
								</div>
							)}
						</Message.Content>
					</Message>
				</div>
			)}
			<TransitionablePortal open={isLoading}>
				<div style={{ position: 'fixed', bottom: '10%', left: '50%', width: '120px', marginLeft: '-60px' }}>
					<Message compact color='blue'>
						<Message.Content>
							<Loader active inline content='Working...' />
						</Message.Content>
					</Message>
				</div>
			</TransitionablePortal>
		</React.Fragment>
	);

	function markUpCrew(crew: CrewMember): CrewMember {
		if (!dataRequest) return crew;
		const markup: CrewMarkup = {};
		dataRequest.markups?.forEach(markupCrew => markupCrew(crew));
		crew.markup = {
			...crew.markup,
			...markup
		};
		return crew;
	}

	function filterCrew(crew: CrewMember): boolean {
		let isMatch: boolean = true;
		let i: number = 0;
		while (isMatch && i < activated.filters.length) {
			if (!activated.filters[i].crewMatches(crew, session.filters))
				isMatch = false;
			i++;
		}
		return isMatch;
	}

	function markUpSkills(crew: CrewMember): void {
		const buffType: TBuffType = session.buffs;
		let buffConfig: BuffStatTable | undefined;
		if (buffType === 'player' && playerBuffs) {
			buffConfig = playerBuffs;
		}
		if (buffType === 'max' && globalContext.maxBuffs) {
			buffConfig = globalContext.maxBuffs;
		}
		crew.markup ??= {};
		crew.markup.skills = getBuffedBaseSkills(crew, buffConfig);
	}

	function toggleBuff(): void {
		let buffTypes: TBuffType[] = ['max', ''];
		if (playerData) buffTypes = ['max', 'player', ''];
		let buffIndex: number = buffTypes.indexOf(session.buffs) + 1;
		if (buffIndex >= buffTypes.length) buffIndex = 0;
		setSession({
			...session,
			buffs: buffTypes[buffIndex]
		});
		setDataRequest({ markups: [markUpSkills] });
	}

	function updateColumns(columns: string[]): void {
		setPresenterRequests({ columns });
	}

	function updateSort(sortField: ISortFieldInstance, sortDirection: TSortDirection): void {
		setPresenterRequests({ sortField, sortDirection });
	}

	function updateFilters(filters: IRosterFilters): void {
		setPresenterRequests({ filters: {...session.filters, ...filters} });
	}

	function validatePin(session: IPresenterSession, sortedData?: CrewMember[]): void {
		let page: number = session.page;
		let pinnedId: number | '' = session.pinnedId ?? '';
		if ((session.filters.selected_ids ?? []).length === 0) pinnedId = '';
		if (pinnedId !== '') {
			const index: number = (sortedData ?? sortableData).findIndex(crew => crew.id === pinnedId);
			if (index >= 0)
				page = Math.floor(index / ITEMS_PER_PAGE) + 1;
			else
				pinnedId = '';
		}
		session.page = page;
		session.pinnedId = pinnedId;
	}

	function sortByIndex(a: IEssentialData, b: IEssentialData, sortDirection: TSortDirection): number {
		const aIndex: number = (session.filters.selected_ids ?? []).indexOf(a.id);
		const bIndex: number = (session.filters.selected_ids ?? []).indexOf(b.id);
		if (aIndex === -1 && bIndex === -1)
			return sortCrewByTiebreaker(a as CrewMember, b as CrewMember);
		else if (aIndex === -1)
			return 1;
		else if (bIndex === -1)
			return -1;
		if (sortDirection === 'descending') return bIndex - aIndex;
		return aIndex - bIndex;
	}

	function dismissCrew(crewId: number): void {
		const updatedIds: number[] = (session.filters.selected_ids ?? []).filter(id => id !== crewId);
		updateFilters({ selected_ids: updatedIds });
	}

	function scrollToAnchor(): void {
		if (!topAnchor.current) return;
		topAnchor.current.scrollIntoView({
			behavior: 'smooth'
		});
	}
};

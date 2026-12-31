import React from 'react';
import {
	Button,
	Checkbox,
	Dropdown,
	DropdownItemProps,
	Form,
	Icon,
	Image,
	Label,
	Rating
} from 'semantic-ui-react';

import { CrewMember } from '../../model/crew';
import { GlobalContext } from '../../context/globalcontext';

import { RarityFilter } from '../crewtables/commonoptions';

import { IDataGridSetup, IDataPickerState, IEssentialData } from '../dataset_presenters/model';
import { DataPicker } from '../dataset_presenters/datapicker';
import { standardize } from '../dataset_presenters/utils';
import { crewMatchesVariantFilter, VariantFilter } from '../dataset_presenters/options/variantfilter';

import { IPresenterRequests, IRosterFilters } from './model';

interface ICrewPickerFilters {
	rarity: number[];
	variant: string;
}

const DEFAULT_FILTERS: ICrewPickerFilters = {
	rarity: [],
	variant: ''
};

type CrewPickerProps = {
	rosterCrew: CrewMember[];
	filters: IRosterFilters;
	pinnedId: number | '';
	setRequests: (requests: IPresenterRequests) => void;
};

export const CrewPicker = (props: CrewPickerProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { rosterCrew, filters, pinnedId, setRequests } = props;

	const [modalIsOpen, setModalIsOpen] = React.useState<boolean>(false);

	const selectedIds: number[] = filters.selected_ids ?? [];
	const pinMode: boolean = !!filters.pin_mode;

	return (
		<React.Fragment>
			<Form>
				<Form.Group inline className='centerOnWrap'>
					<Form.Field>
						{renderFilterButtons()}
					</Form.Field>
					{pinMode && selectedIds.length > 0 && (
						<Form.Field>
							<PinnedCrewPicker
								rosterCrew={rosterCrew}
								selectedIds={filters.selected_ids ?? []}
								value={pinnedId ?? ''}
								setValue={updatePinnedId}
							/>
						</Form.Field>
					)}
				</Form.Group>
			</Form>
			{modalIsOpen && (
				<CrewPickerModal
					rosterCrew={rosterCrew}
					selectedIds={selectedIds}
					setSelectedIds={updateSelectedIds}
					dismissModal={() => setModalIsOpen(false)}
				/>
			)}
		</React.Fragment>
	);

	function renderFilterButtons(): React.ReactNode {
		let text: string = 'Select crew';
		if (selectedIds.length > 0) text = `${selectedIds.length} crew selected`;
		return (
			<Button.Group>
				<Button	/* Select crew */
					title='Select crew'
					onClick={() => setModalIsOpen(true)}
				>
					<Icon name='add user' color={selectedIds.length > 0 ? 'blue' : undefined} />
					<span style={{ fontSize: '1.1em', padding: '0 1em' }}>
						{text}
					</span>
				</Button>
				<Button	/* Show all crew OR Only show selected */
					title={!pinMode ? 'Show all crew' : 'Only show selected crew'}
					onClick={() => updatePinMode(!pinMode)}
					icon
				>
					<Icon name='eye' color={!pinMode ? 'blue' : undefined} fitted />
				</Button>
				{selectedIds.length > 0 && (
					<Button /* Clear selections */
						title='Clear selections'
						onClick={() => updateSelectedIds([])}
						icon
					>
						<Icon name='x' color='red' fitted />
					</Button>
				)}
			</Button.Group>
		);
	}

	function updateSelectedIds(selectedIds: number[]): void {
		setRequests({
			filters: {
				...filters,
				selected_ids: selectedIds
			},
			pinnedId: selectedIds.length === 0 ? '' : pinnedId
		});
	}

	function updatePinMode(pinMode: boolean): void {
		setRequests({
			filters: {
				...filters,
				pin_mode: pinMode
			},
			pinnedId: !pinMode ? '' : pinnedId
		});
	}

	function updatePinnedId(pinnedId: number | ''): void {
		setRequests({ pinnedId: pinnedId });
	}
};

type CrewPickerModalProps = {
	rosterCrew: CrewMember[];
	selectedIds: number[];
	setSelectedIds: (selectedIds: number[]) => void;
	dismissModal: () => void;
};

const CrewPickerModal = (props: CrewPickerModalProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { rosterCrew, selectedIds, setSelectedIds, dismissModal } = props;

	const [filters, setFilters] = React.useState<ICrewPickerFilters>(DEFAULT_FILTERS);
	const [showProfileImage, setShowProfileImage] = React.useState<boolean>(false);

	const filteredIds = React.useMemo<Set<number>>(() => {
		const filteredIds: Set<number> = new Set<number>();
		rosterCrew.forEach(crew => {
			const canShowCrew: boolean = crewMatchesFilters(crew, filters);
			if (!canShowCrew) filteredIds.add(crew.id);
		});
		return filteredIds;
	}, [filters]);

	const gridSetup: IDataGridSetup = {
		renderGridColumn: (datum: IEssentialData, isSelected: boolean) => renderGridCrew(datum as CrewMember, isSelected),
		defaultSort: {
			id: '_selected',
			customSort: (a: IEssentialData, b: IEssentialData) => sortCrew(a as CrewMember, b as CrewMember)
		}
	};

	return (
		<DataPicker	/* Search for crew by name */
			id='crewpicker'
			data={rosterCrew}
			closePicker={handleSelectedIds}
			selection
			preFilteredIds={filteredIds}
			preSelectedIds={new Set<number>(selectedIds)}
			search
			searchPlaceholder={t('crew_picker.search_by_name')}
			customSearchMatch={(datum, term) => crewMatchesQuery(datum as CrewMember, term)}
			renderOptions={renderOptions}
			renderPreface={renderPreface}
			gridSetup={gridSetup}
		/>
	);

	function crewMatchesFilters(crew: CrewMember, filters: ICrewPickerFilters): boolean {
		return (filters.rarity.length === 0 || filters.rarity.includes(crew.max_rarity))
			&& crewMatchesVariantFilter(crew, filters.variant);
	}

	function crewMatchesQuery(crew: CrewMember, term: string): boolean {
		return standardize(crew.name).indexOf(standardize(term)) >= 0
			|| standardize(crew.short_name).indexOf(standardize(term)) >= 0;
	}

	function handleSelectedIds(pendingSelectedIds: Set<number>): void {
		// Only apply when selections have changed
		let applySelections: boolean = true;
		if (pendingSelectedIds.size === selectedIds.length) {
			const selectedSet: Set<number> = new Set<number>(selectedIds);
			applySelections = selectedSet.difference(pendingSelectedIds).size > 0;
		}
		if (applySelections) setSelectedIds(Array.from(pendingSelectedIds));
		dismissModal();
	}

	function renderOptions(): React.ReactNode {
		return (
			<CrewPickerOptions
				filters={filters}
				setFilters={setFilters}
				showProfileImage={showProfileImage}
				setShowProfileImage={setShowProfileImage}
			/>
		);
	}

	function renderPreface(state: IDataPickerState): React.ReactNode {
		const { data, pendingSelectedIds, setPendingSelectedIds } = state;
		return (
			<React.Fragment>
				<div>
					<span>{pendingSelectedIds.size} crew selected.{` `}</span>
					<span>Tap a crew to toggle.{` `}</span>
					<span>You can select multiple crew.{` `}</span>
					{data.length > 1 && <span>Double-tap to select an individual crew more quickly.{` `}</span>}
					{data.length === 1 && <span>Double-tap or press enter to select an individual crew more quickly.{` `}</span>}
					{/* {data.length > 0 && (
						<span
							title='Tap here to toggle all crew matching current search options'
							style={{ whiteSpace: 'nowrap', cursor: 'pointer' }}
							onClick={() => toggleVisible(state)}
						>
							<Icon name='check' />
							<span style={{ textDecoration: 'underline dotted' }}>
								Toggle Matches
							</span>
						</span>
					)} */}
					{pendingSelectedIds.size > 0 && (
						<span	/* Clear Selections */
							title='Tap here to clear all current selections'
							style={{ whiteSpace: 'nowrap', cursor: 'pointer' }}
							onClick={() => setPendingSelectedIds(new Set<number>())}
						>
							<Icon name='x' color='red' />
							<span style={{ textDecoration: 'underline dotted' }}>
								Clear Selections
							</span>
						</span>
					)}
				</div>
			</React.Fragment>
		);
	}

	function sortCrew(a: CrewMember, b: CrewMember): number {
		const aSelected: boolean = selectedIds.includes(a.id);
		const bSelected: boolean = selectedIds.includes(b.id);
		if (aSelected === bSelected)
			return a.name.localeCompare(b.name);
		if (aSelected && !bSelected)
			return -1;
		return 1;
	}

	function renderGridCrew(crew: CrewMember, isSelected: boolean): React.ReactNode {
		return (
			<React.Fragment>
				<Image>
					{!showProfileImage && (
						<div>
							<img src={`${process.env.VITE_ASSETS_URL}${crew.imageUrlPortrait}`} style={{ height: '72px' }} />
						</div>
					)}
					{showProfileImage && (
						<div style={{ maxHeight: '150px', overflow: 'hidden' }}>
							<img src={`${process.env.VITE_ASSETS_URL}${crew.imageUrlFullBody}`} style={{ height: 'initial' }} />
						</div>
					)}
					{isSelected && (
						<Label corner='right' color='blue' icon='check' />
					)}
				</Image>
				<div>{crew.name}</div>
				<div><Rating defaultRating={crew.max_rarity} maxRating={crew.max_rarity} icon='star' size='small' disabled /></div>
			</React.Fragment>
		);
	}

	function toggleVisible(state: IDataPickerState): void {
		// Visible ids are crew that match current filters, search query, and sort
		const visibleIds: Set<number> = new Set<number>(
			state.data.sort((a, b) => sortCrew(a as CrewMember, b as CrewMember)).map(crew => crew.id)
		);
		// If all visible ids are already selected, remove them all from selections
		if (visibleIds.difference(state.pendingSelectedIds).size === 0) {
			const updatedIds: Set<number> = state.pendingSelectedIds.difference(visibleIds);
			state.setPendingSelectedIds(updatedIds);
		}
		// Otherwise add all visible ids to selections
		else {
			const updatedIds: Set<number> = state.pendingSelectedIds.union(visibleIds);
			state.setPendingSelectedIds(updatedIds);
		}
	}
};

type CrewPickerOptionsProps = {
	filters: ICrewPickerFilters;
	setFilters: (filters: ICrewPickerFilters) => void;
	showProfileImage: boolean;
	setShowProfileImage: (showProfileImage: boolean) => void;
};

const CrewPickerOptions = (props: CrewPickerOptionsProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { filters, setFilters, showProfileImage, setShowProfileImage } = props;

	return (
		<Form>
			<Form.Group widths='equal'>
				<Form.Field>
					<VariantFilter
						value={filters.variant}
						setValue={(value: string) => setFilters({...filters, variant: value as string })}
						ignoreSingleVariants
					/>
				</Form.Field>
				<RarityFilter
					rarityFilter={filters.rarity}
					setRarityFilter={(value: number[]) => setFilters({...filters, rarity: value})}
				/>
			</Form.Group>
			<Form.Group>
				<Form.Field
					control={Checkbox}
					label='Show profile images. Useful when avatars look similar.'
					checked={showProfileImage}
					onChange={(e, data) => setShowProfileImage(data.checked)}
				/>
			</Form.Group>
			<Form.Group style={{ justifyContent: 'flex-end', marginBottom: '0' }}>
				<Form.Field>
					<Button	/* Reset */
						content={t('global.reset')}
						onClick={() => {
							setFilters({...DEFAULT_FILTERS});
							setShowProfileImage(false);
						}}
					/>
				</Form.Field>
			</Form.Group>
		</Form>
	);
};

type PinnedCrewPickerProps = {
	rosterCrew: CrewMember[];
	selectedIds: number[];
	value: number | '';
	setValue: (value: number | '') => void;
};

const PinnedCrewPicker = (props: PinnedCrewPickerProps) => {
	const { rosterCrew, selectedIds, value, setValue } = props;

	const filterOptions = React.useMemo<DropdownItemProps[]>(() => {
		const options: DropdownItemProps[] = [
			{	/* None */
				key: 'none',
				value: '',
				text: 'None'
			}
		];
		rosterCrew.filter(crew =>
			selectedIds.includes(crew.id)
		).sort((a, b) =>
			a.name.localeCompare(b.name)
		).forEach(crew => {
			options.push({
				key: crew.id,
				value: crew.id,
				text: crew.name
			});
		});
		return options;
	}, [selectedIds]);

	return (
		<Dropdown /* Pin crew */
			title='Pin crew'
			placeholder='Pin crew'
			control={Dropdown}
			search
			selection
			clearable
			lazyLoad
			options={filterOptions}
			value={value}
			onChange={(e, { value }) => setValue(value as number)}
		/>
	);
};

export function crewMatchesSelectedIds(crew: CrewMember, selectedIds: number[], pinMode: boolean): boolean {
	if (pinMode) return true;
	return selectedIds.includes(crew.id);
}

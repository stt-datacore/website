import React from 'react';
import {
	Button,
	Form,
	Icon
} from 'semantic-ui-react';

import { CrewMember } from '../../model/crew';
import { GlobalContext } from '../../context/globalcontext';

import { IDataSortField, TSortDirection } from '../dataset_presenters/model';
import { DataTableExporter } from '../dataset_presenters/options/dataexporter';
import { DataSorter } from '../dataset_presenters/options/datasorter';

import { IActivatedInstances, IPresenterSession, IRosterFilters, ITablePreset } from './model';
import { CREW_TABLE_PRESETS } from './tablepresets';
import { ColumnPicker } from './columnpicker/columnpicker';
import { DateAddedSort } from './schemas/basics';

type RosterOptionsProps = {
	session: IPresenterSession;
	setSession: (session: IPresenterSession) => void;
	activated: IActivatedInstances;
	data?: CrewMember[];
	updateColumns: (columns: string[]) => void;
	updateSort: (sortField: IDataSortField, sortDirection: TSortDirection) => void;
	updateFilters: (filters: IRosterFilters) => void;
};

export const RosterOptions = (props: RosterOptionsProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { current_weighting: weights } = globalContext.core;
	const { t } = globalContext.localized;
	const { session, setSession, activated, data, updateColumns, updateSort, updateFilters } = props;

	const tablePresets = React.useMemo<ITablePreset[]>(() => {
		const tablePresets: ITablePreset[] = CREW_TABLE_PRESETS.slice();
		// Re-order ranking columns by core.current_weighting
		//	Behold page does not currently demand current_weighting, so use default column order if weights are not defined
		if (Object.keys(weights).length > 0) {
			tablePresets.find(preset => preset.preset === 'rankings')?.columns.sort(
				(a ,b) => sortRankingsColumns(a, b)
			);
		}
		return tablePresets;
	}, [weights]);

	const sortFields = React.useMemo<IDataSortField[]>(() => {
		const sortFields: IDataSortField[] = [
			{	/* Default */
				title: t('global.default'),
				id: ''
			}
		];
		if (session.layout === 'table') {
			activated.columns.forEach(column => {
				if (column.sortField) sortFields.push(column.sortField);
			});
		}
		else {
			sortFields.push(
				{	/* Name */
					title: t('global.name'),
					id: 'name',
					stringValue: true
				},
				{	/* DataScore */
					title: t('rank_names.datascore'),
					id: 'ranks.scores.overall',
					firstSort: 'descending'
				},
				DateAddedSort(globalContext)
			);
		}
		return sortFields;
	}, [session.layout, activated.columns]);

	return (
		<Form style={{ marginTop: '1em' }}>
			<Form.Group inline className='centerOnWrap'>
				<Form.Field>
					<LayoutToggler
						layout={session.layout}
						setLayout={(layout) => setSession({...session, layout})}
					/>
				</Form.Field>
				{session.layout === 'table' && (
					<Form.Field>
						<ColumnPicker
							columnIds={session.columns}
							setColumnIds={(columnIds) => updateColumns(columnIds)}
							tablePresets={tablePresets}
						/>
					</Form.Field>
				)}
				<Form.Field>
					<DataSorter
						sortFields={sortFields}
						activeSortField={activated.sortField}
						activeSortDirection={session.sortDirection}
						setSort={updateSort}
					/>
				</Form.Field>
				{session.layout === 'table' && data && (
					<Form.Field>
						<DataTableExporter
							data={data}
							columns={activated.columns}
						/>
					</Form.Field>
				)}
			</Form.Group>
			{activated.columns.length > 0 && (
				<Form.Group inline className='centerOnWrap'>
					{activated.controls.map(control => (
						<Form.Field key={control.id}>
							{control.renderControl(session.filters, (filters) => updateFilters(filters))}
						</Form.Field>
					))}
				</Form.Group>
			)}
		</Form>
	);

	function sortRankingsColumns(aId: string, bId: string): number {
		const getProp = (id: string) => {
			return id.split('.').reduce((_prev, curr) => curr, '');
		};
		const fixedColumns: string[] = ['max_rarity', 'ranks.scores.overall', 'cab_ov', 'ranks.scores.rarity_overall'];
		const aIndex: number = fixedColumns.indexOf(aId);
		const bIndex: number = fixedColumns.indexOf(bId);
		if (aIndex >= 0 || bIndex >= 0) {
			if (aIndex === -1) return 1;
			if (bIndex === -1) return -1;
			return 0;
		}
		const a: string = getProp(aId);
		const b: string = getProp(bId);
		const rarity: number = 5;
		if (typeof weights[rarity][a] !== 'number' && typeof weights[rarity][b] !== 'number') {
			return 0;
		}
		else if (typeof weights[rarity][a] !== 'number') {
			return 1;
		}
		else if (typeof weights[rarity][b] !== 'number') {
			return -1;
		}
		if (weights[rarity][a] && weights[rarity][b]) {
			return weights[rarity][b] - weights[rarity][a];
		}
		return 0;
	}

	function dismissAll(): void {
		updateFilters({ selected_ids: [] });
	}
};

type LayoutTogglerProps = {
	layout: string;
	setLayout: (layout: string) => void;
}

const LayoutToggler = (props: LayoutTogglerProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { layout, setLayout } = props;

	return (
		<Button.Group>
			<Button
				icon='th'
				onClick={() => setLayout('classic')}
				color={layout === 'classic' ? 'blue' : undefined}
			/>
			<Button
				icon='columns'
				onClick={() => setLayout('table')}
				color={layout === 'table' ? 'blue' : undefined}
			/>
			<Button
				icon='id badge outline'
				onClick={() => setLayout('standard')}
				color={layout === 'standard' ? 'blue' : undefined}
			/>
		</Button.Group>
	);
};

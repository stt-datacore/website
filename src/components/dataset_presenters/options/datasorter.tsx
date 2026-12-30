import React from 'react';
import {
	Button,
	Dropdown,
	DropdownItemProps
} from 'semantic-ui-react';

import { v4 } from 'uuid';

import { IDataSortField, TSortDirection } from '../model';

type DataSorterProps = {
	sortFields: IDataSortField[];
	activeSortField: IDataSortField;
	activeSortDirection: TSortDirection;
	setSort: (sortField: IDataSortField, sortDirection: TSortDirection) => void;
};

export const DataSorter = (props: DataSorterProps) => {
	const { sortFields, activeSortField, activeSortDirection, setSort } = props;

	const options = React.useMemo<DropdownItemProps[]>(() => {
		// Fields with the same ID will only be added to options once
		const addedIds: Set<string> = new Set<string>();
		const options: DropdownItemProps[] = [];
		sortFields.forEach(sortableField => {
			if (!addedIds.has(sortableField.id)) {
				options.push({
					key: v4(),
					value: sortableField.id,
					text: sortableField.title
				});
				addedIds.add(sortableField.id);
			}
		});
		// Add option if options do not already include active sort field
		if (!addedIds.has(activeSortField.id)) {
			options.push(
				{
					key: v4(),
					value: activeSortField.id,
					text: activeSortField.title ?? activeSortField.id
				}
			);
			addedIds.add(activeSortField.id);
		}
		return options;
	}, [sortFields]);

	const isClearable = React.useMemo<boolean>(() => {
		return options.some(option => option.value === '');
	}, [options]);

	return (
		<React.Fragment>
			<Dropdown	/* Sort data */
				title='Sort data'
				placeholder='Sort data'
				control={Dropdown}
				selection
				selectOnNavigation={false}
				clearable={isClearable}
				options={options}
				value={activeSortField.id}
				onChange={(e, { value }) => changeField(value as string)}
			/>
			<Button	/* Toggle sort direction */
				title='Toggle sort direction'
				icon={`sort alphabet ${activeSortDirection === 'ascending' ? 'up' : 'down'}`}
				onClick={toggleDirection}
			/>
		</React.Fragment>
	);

	function changeField(sortFieldId: string): void {
		const validSortField: IDataSortField | undefined = sortFields.find(field =>
			field.id === sortFieldId
		);
		// Sort by non-valid but previously active sort field (e.g. the sort that was active when switching to a different layout or table preset)
		if (!validSortField && activeSortField.id === sortFieldId) {
			setSort(activeSortField, activeSortField.firstSort ?? 'ascending');
			return;
		}
		// Send sort request even if requested sort field is not valid; this also handles default fields
		else if (!validSortField) {
			setSort({ id: sortFieldId, title: sortFieldId }, 'ascending');
			return;
		}
		setSort(validSortField, validSortField.firstSort ?? 'ascending');
	}

	function toggleDirection(): void {
		setSort(activeSortField, activeSortDirection === 'ascending' ? 'descending' : 'ascending');
	}
};

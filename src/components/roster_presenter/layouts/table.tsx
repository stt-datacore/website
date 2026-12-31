import React from 'react';
import {

} from 'semantic-ui-react';

import { CrewMember } from '../../../model/crew';

import { TSortDirection } from '../../dataset_presenters/model';
import { DataTable } from '../../dataset_presenters/datatable';
import { CrewHoverStat } from '../../hovering/crewhoverstat';
import { IActivatedInstances, IPresenterSession, ISortFieldInstance } from '../model';

type TableLayoutProps = {
	session: IPresenterSession;
	activated: IActivatedInstances;
	data: CrewMember[];
	updateSort: (sortField: ISortFieldInstance, sortDirection: TSortDirection) => void;
};

export const TableLayout = (props: TableLayoutProps) => {
	const { session, activated, data, updateSort } = props;

	return (
		<React.Fragment>
			<DataTable
				id='behold/datatable'
				data={data}
				setup={{
					columns: activated.columns,
					rowsPerPage: 12,
					defaultSort: { id: '' }
				}}
				controlledSort={{
					sortField: activated.sortField,
					sortDirection: session.sortDirection,
					onSortRequest: updateSort
				}}
				controlledPagination={{
					activePage: session.page,
					totalPages: 0
				}}
			/>
			<CrewHoverStat targetGroup='rosterPresenter' />
		</React.Fragment>
	);
};

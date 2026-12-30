import React from 'react';
import {
	Dropdown
} from 'semantic-ui-react';

import { GlobalContext } from '../../../context/globalcontext';

import { IDataTableColumn, IEssentialData } from '../model';

type DataTableExporterProps = {
	data: IEssentialData[];
	columns: IDataTableColumn[];
};

export const DataTableExporter = (props: DataTableExporterProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { data, columns } = props;

	return (
		<Dropdown	/* Export data */
			text='Export data'
			button
		>
			<Dropdown.Menu>
				<Dropdown.Item	/* Copy to clipboard */
					text={t('clipboard.copy')}
					icon='clipboard'
					onClick={() => generateExport()}
				/>
			</Dropdown.Menu>
		</Dropdown>
	);

	function generateExport(): string {
		const delimiter: string = '\t';

		let headers: string = '';
		columns.forEach(column => {
			// Follow rules if defined (use exports: [] to export nothing for column)
			if (column.exports) {
				column.exports.forEach(rule => {
					if (headers !== '') headers += delimiter;
					headers += (rule.title ?? (column.title ?? '').toString().replace('\n', ' '));
				});
			}
			// Otherwise use column title
			else {
				if (headers !== '') headers += delimiter;
				headers += (column.title ?? '').toString().replace('\n', ' ');
			}
		});
		let rows: string = '';
		data.forEach(datum => {
			if (rows !== '') rows += '\n';
			let row: string = '';
			columns.forEach(column => {
				// Follow rules if defined (use exports: [] to export nothing for column)
				if (column.exports) {
					column.exports.forEach(rule => {
						if (row !== '') row += delimiter;
						if (rule.dataField) {
							const value: any = rule.dataField.split('.').reduce((prev, curr) =>
								prev?.hasOwnProperty(curr) ? prev[curr] : undefined,
								datum
							);
							if (value) row += value.toString();
						}
						else if (rule.customExport) {
							row += rule.customExport(datum);
						}
					});
				}
				// Otherwise assume dataField is column.id
				else {
					if (row !== '') row += delimiter;
					const value: any = column.id.split('.').reduce((prev, curr) =>
						prev?.hasOwnProperty(curr) ? prev[curr] : undefined,
						datum
					);
					if (value) row += value.toString();
				}
			});
			rows += row;
		});

		console.log(headers + '\n' + rows);
		return headers + '\n' + rows;
	}
};

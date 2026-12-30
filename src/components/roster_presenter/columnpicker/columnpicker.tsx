import React from 'react';
import {
	Button,
	Grid,
	Header,
	Icon,
	Menu,
	Modal,
	Segment,
	Table
} from 'semantic-ui-react';

import { v4 } from 'uuid';

import { GlobalContext } from '../../../context/globalcontext';

import { DataGrid } from '../../dataset_presenters/datagrid';
import { IDataGridSetup, IEssentialData } from '../../dataset_presenters/model';

import { IColumnSchemas, IColumnInstance, ITablePreset, ISchemaContext } from '../model';
import { MISC_COLUMNS } from '../tablepresets';
import { getAllSchemas } from '../schemas/all';

interface IPresetData extends ITablePreset, IEssentialData {
	id: number;
	name: string;
}

const NAMED_PRESETS: { [key: string]: string; } = {
	'toplines': 'Toplines',
	'core': 'Core / Shuttle Skills',
	'proficiency': 'Proficiency / Gauntlet Skills',
	'voyage': 'Voyage Skills',
	'ship': 'Ship Abilities',
	'traits': 'Traits and Collections',
	'retrieval': 'Build and Retrieval',
	'rankings': 'Ranking and Scoring'
};

type ColumnPickerProps = {
	columnIds: string[];
	setColumnIds: (columnIds: string[]) => void;
	tablePresets: ITablePreset[];
};

export const ColumnPicker = (props: ColumnPickerProps) => {
	const { columnIds, setColumnIds, tablePresets } = props;

	const [customSet, setCustomSet] = React.useState<string[] | undefined>(undefined);

	const [modalIsOpen, setModalIsOpen] = React.useState<boolean>(false);
	const [activeTab, setActiveTab] = React.useState<number>(1);

	const selectedPreset = React.useMemo<ITablePreset | undefined>(() => {
		let selectedPreset: ITablePreset | undefined;
		for (let i = 0; i < tablePresets.length; i++) {
			const preset: ITablePreset = tablePresets[i];
			if (columnsMatch(preset.columns, columnIds)) {
				selectedPreset = preset;
				break;
			}
		}
		return selectedPreset;
	}, [columnIds]);

	return (
		<React.Fragment>
			<Button
				onClick={() => setModalIsOpen(true)}
			>
				{renderButton()}
			</Button>
			{modalIsOpen && (
				<ColumnPickerModal
					columnIds={columnIds}
					updateColumns={updateColumns}
					tablePresets={tablePresets}
					customSet={customSet}
					activeTab={activeTab}
					setActiveTab={setActiveTab}
					dismissModal={() => setModalIsOpen(false)}
				/>
			)}
		</React.Fragment>
	);

	function renderButton(): React.ReactNode {
		if (!selectedPreset) return <>Custom Columns</>;
		return <>{NAMED_PRESETS[selectedPreset.preset]}</>;
	}

	function updateColumns(pendingIds: string[]): void {
		// Only send update when columns are different
		if (!columnsMatch(pendingIds, props.columnIds)) {
			// Cache last custom set of columns so user can restore them later
			if (!selectedPreset) setCustomSet(props.columnIds);
			setColumnIds(pendingIds);
		}
	}

	function columnsMatch(a: string[], b: string[]): boolean {
		if (a.length !== b.length) return false;
		let isMatch: boolean = true;
		for (let i = 0; i < a.length; i++) {
			if (a[i] !== b[i]) {
				isMatch = false;
				break;
			}
		}
		return isMatch;
	}
};

type ColumnPickerModalProps = {
	columnIds: string[];
	updateColumns: (columnIds: string[]) => void;
	tablePresets: ITablePreset[];
	customSet: string[] | undefined;
	activeTab: number;
	setActiveTab: (activeTab: number) => void;
	dismissModal: () => void;
};

const ColumnPickerModal = (props: ColumnPickerModalProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { tablePresets, customSet, activeTab, setActiveTab, dismissModal } = props;

	const [pendingIds, setPendingIds] = React.useState<string[]>(props.columnIds.slice());

	// Ensures closePicker sends latest selections on modal blur
	const [modalIsBlurring, setModalIsBlurring] = React.useState<boolean>(false);
	React.useEffect(() => {
		if (modalIsBlurring) {
			props.updateColumns(pendingIds);
			dismissModal();
		}
	}, [modalIsBlurring]);

	const gridSetup: IDataGridSetup = {
		renderGridColumn: (datum) => renderPreset(datum as IPresetData),
		defaultSort: { id: 'id' }
	};

	const data = React.useMemo<IPresetData[]>(() => {
		const data: IPresetData[] = tablePresets.map((preset, idx) => {
			return {
				...preset,
				id: idx,
				name: NAMED_PRESETS[preset.preset] ?? preset.preset
			} as IPresetData;
		});
		if (customSet) {
			data.push({	/* Custom Columns */
				preset: 'custom',
				columns: customSet,
				id: data.length,
				name: `Custom Columns`
			});
		}
		return data;
	}, [tablePresets, customSet]);

	return (
		<Modal
			open={true}
			onClose={() => setModalIsBlurring(true)}
			centered={false}
			size='small'
		>
			<Modal.Header>
				Table Columns
			</Modal.Header>
			<Modal.Content scrolling>
				{activeTab === 1 && renderPresets()}
				{activeTab === 2 && (
					<ColumnCustomizer
						pendingIds={pendingIds}
						setPendingIds={setPendingIds}
						tablePresets={tablePresets}
					/>
				)}
			</Modal.Content>
			<Modal.Actions>
				<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
					<div>
						<Menu secondary>
							<Menu.Item	/* Presets */
								active={activeTab === 1}
								content='Presets'
								onClick={() => setActiveTab(1)}
							/>
							<Menu.Item	/* Custom */
								active={activeTab === 2}
								content='Custom'
								onClick={() => setActiveTab(2)}
							/>
						</Menu>
					</div>
					<div>
						<Button
							content={t('global.close')}
							onClick={updateColumns}
						/>
					</div>
				</div>
			</Modal.Actions>
		</Modal>
	);

	function renderPresets(): React.ReactNode {
		return (
			<DataGrid
				id='rosterpresenter/columnpicker'
				data={data}
				setup={gridSetup}
			/>
		);
	}

	function renderPreset(preset: IPresetData): React.ReactNode {
		return (
			<div
				style={{
					display: 'flex',
					flexDirection: 'column',
					justifyContent: 'center',
					cursor: 'pointer',
					padding: '1em'
				}}
				onClick={() => {
					props.updateColumns(preset.columns);
					dismissModal();
				}}
			>
				<div>
					{preset.image && (
						<img src={preset.image} style={{ height: '48px' }} />
					)}
					{!preset.image && (
						<Icon name='table' size='huge' />
					)}
				</div>
				<div>
					{preset.name}
				</div>
			</div>
		);
	}

	function updateColumns(): void {
		props.updateColumns(pendingIds);
		dismissModal();
	}
};

type ColumnCustomizerProps = {
	pendingIds: string[];
	setPendingIds: (columnIds: string[]) => void;
	tablePresets: ITablePreset[];
}

const ColumnCustomizer = (props: ColumnCustomizerProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { pendingIds, setPendingIds, tablePresets } = props;

	const allColumns = React.useMemo<IColumnSchemas>(() => {
		return getAllSchemas(['columns']).columns ?? {};
	}, []);

	return (
		<Grid columns='equal'>
			<Grid.Row>
				<Grid.Column>
					<Header	/* Selected */
						as='h4'
						style={{ marginBottom: '.2em' }}
					>
						Selected
					</Header>
				</Grid.Column>
				<Grid.Column>
					<Header	/* Available */
						as='h4'
						style={{ marginBottom: '.2em' }}
					>
						Available
					</Header>
				</Grid.Column>
			</Grid.Row>
			<Grid.Row style={{ padding: '0' }}>
				<Grid.Column style={{ maxHeight: '300px', overflowY: 'auto' }}>
					<ColumnsTable
						mode='remove'
						pendingIds={pendingIds}
						setPendingIds={setPendingIds}
						allColumns={allColumns}
						columnIds={pendingIds}
					/>
				</Grid.Column>
				<Grid.Column style={{ maxHeight: '300px', overflowY: 'scroll', paddingTop: '0' }}>
					{tablePresets.map(preset => (
						<ColumnsTable
							key={preset.preset}
							mode='add'
							pendingIds={pendingIds}
							setPendingIds={setPendingIds}
							allColumns={allColumns}
							columnIds={preset.columns}
							title={NAMED_PRESETS[preset.preset]}
						/>
					))}
					<ColumnsTable
						mode='add'
						pendingIds={pendingIds}
						setPendingIds={setPendingIds}
						allColumns={allColumns}
						columnIds={MISC_COLUMNS}
						title='Misc Columns'
					/>
				</Grid.Column>
			</Grid.Row>
		</Grid>
	);
};

type ColumnsTableProps = {
	mode: 'add' | 'remove';
	pendingIds: string[];
	setPendingIds: (columnIds: string[]) => void;
	allColumns: IColumnSchemas;
	columnIds: string[];
	title?: string;
};

const ColumnsTable = (props: ColumnsTableProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { mode, pendingIds, setPendingIds, allColumns, columnIds, title } = props;

	const columns = React.useMemo<IColumnInstance[]>(() => {
		const columns: IColumnInstance[] = [];
		columnIds.forEach(id => {
			if (typeof allColumns[id] !== 'undefined') {
				// We're not fully activating instances here, so we can send partial context
				columns.push(allColumns[id]({ id, g: globalContext, t } as ISchemaContext));
			}
			else {
				columns.push({ id, title: id });
			}
		});
		return columns;
	}, [columnIds]);

	return (
		<div style={{ marginBottom: '1em' }}>
			{title && (
				<div style={{ position: 'sticky', top: '0' }}>
					<Segment
						raised
						onClick={() => replaceColumns(columnIds)}
						style={{ cursor: 'pointer' }}
					>
						<Header as='h4'>
							{title}
						</Header>
					</Segment>
				</div>
			)}
			<Table striped selectable>
				<Table.Body>
					{columns.map((column, idx) => renderColumnRow(column, idx))}
				</Table.Body>
			</Table>
		</div>
	);

	function renderColumnRow(column: IColumnInstance, idx: number): React.ReactNode {
		return (
			<Table.Row
				key={v4()}
				style={{ cursor: mode === 'add' ? 'pointer' : undefined }}
				onClick={mode === 'add' ? () => addColumn(column.id) : undefined}
			>
				<Table.Cell>
					<span style={{ color: mode === 'add' && pendingIds.includes(column.id) ? 'gray' : undefined }}>
						{column.title} {column.subtitle?.toUpperCase()}
					</span>
				</Table.Cell>
				{mode === 'remove' && (
					<Table.Cell textAlign='right'>
						<Icon
							name='x'
							color='red'
							onClick={() => removeColumn(idx)}
							style={{ cursor: 'pointer' }}
						/>
					</Table.Cell>
				)}
			</Table.Row>
		);
	}

	function addColumn(columnId: string): void {
		pendingIds.push(columnId);
		setPendingIds([...pendingIds]);
	}

	function removeColumn(index: number): void {
		pendingIds.splice(index, 1);
		setPendingIds([...pendingIds]);
	}

	function replaceColumns(columnIds: string[]): void {
		if (mode === 'add') setPendingIds(columnIds);
	}
}

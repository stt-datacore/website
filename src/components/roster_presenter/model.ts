import { CrewMember } from '../../model/crew';
import { IDefaultGlobal } from '../../context/globalcontext';
import { IDataSortField, IDataTableColumn, TSortDirection } from '../dataset_presenters/model';
import { TranslateMethod } from '../../model/player';

export type TBuffType = 'max' | 'player' | '';

export type TMarkupMethod = (crew: CrewMember) => void;
export type TFilterMethod = (crew: CrewMember, filters: IRosterFilters) => boolean;

export interface IPresenterData {
	data: CrewMember[];
	type: 'allCrew' | 'myCrew';
}

export interface IPresenterSession {
	initialized: boolean;
	buffs: TBuffType;
	layout: string;
	columns: string[];
	sortField: ISortFieldInstance;
	filters: IRosterFilters;
	controls: string[];
	sortDirection: TSortDirection;
	page: number;
	pinnedId?: number | '';
}

/** Session variables that trigger updates to the presenter */
export interface IPresenterRequests {
	columns?: string[];
	sortField?: ISortFieldInstance;
	filters?: IRosterFilters;
	controls?: string[];
	sortDirection?: TSortDirection;
	pinnedId?: number | '';
}

export interface IRosterFilters {
	selected_ids?: number[];
	pin_mode?: boolean;
	variant?: string;
}

export interface IActivatedInstances {
	columns: IColumnInstance[];
	sortField: ISortFieldInstance;
	filters: IFilterInstance[];
	controls: IControlInstance[];
}

export interface IConditionalInstance {
	/** Data consolidation and crew markups can be handled on demand (i.e. when an instance is activated) */
	demands?: IDeferredDemand[];
	/** Specify whether instance should be activated depending on roster type */
	rosterType?: 'myCrew' | 'allCrew';
	/** Specify whether instance should be activated only if playerData is available */
	playerOnly?: boolean;
}

export interface IColumnInstance extends IDataTableColumn, IConditionalInstance {
	sortField?: ISortFieldInstance;
}

export interface ISortFieldInstance extends IDataSortField, IConditionalInstance {
	// Sort field instances should have titles (needed for reconstituting undefined sorts from session)
}

export interface IFilterInstance extends IConditionalInstance {
	id: string;
	crewMatches: TFilterMethod;
	control?: string;
}

export interface IControlInstance extends IConditionalInstance {
	id: string;
	title: string;
	renderControl: (filters: IRosterFilters, setFilters: (filters: IRosterFilters) => void) => React.ReactNode;
}

export interface IDefinedSchemas {
	columns?: IColumnSchemas;
	sorts?: ISortFieldSchemas;
	filters?: IFilterSchemas;
	controls?: IControlSchemas;
}

export interface ISchemaContext {
	id: string;
	g: IDefaultGlobal;
	t: TranslateMethod;
	f: IRosterFilters;
	setF: (f: IRosterFilters) => void;
	pinnedId: number | '';
}

export interface IColumnSchemas {
	[id: string]: (context: ISchemaContext) => IColumnInstance;
}

export interface ISortFieldSchemas {
	[id: string]: (context: ISchemaContext) => ISortFieldInstance;
}

export interface IFilterSchemas {
	[id: string]: (context: ISchemaContext) => IFilterInstance;
}

export interface IControlSchemas {
	[id: string]: (context: ISchemaContext) => IControlInstance;
}

export interface IDeferredDemand {
	id: string;
	onDemand?: (context: ISchemaContext) => Promise<TMarkupMethod>;
}

export interface ITablePreset {
	preset: string;
	image?: string;
	columns: string[];
}

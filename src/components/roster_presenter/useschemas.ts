import React from 'react';

import { GlobalContext } from '../../context/globalcontext';

import { IActivatedInstances, IColumnInstance, IControlInstance, IDeferredDemand, IDefinedSchemas, IFilterInstance, IPresenterRequests, IPresenterSession, IRosterFilters, ISchemaContext, ISortFieldInstance, TMarkupMethod } from './model';
import { getAllSchemas } from './schemas/all';
import { DynamicSkillsColumns } from './schemas/skills';

type TPrepareMethod = (session: IPresenterSession) => Promise<IPreparerResult>;

interface IPreparerOptions {
	/** Send progress back to caller (here it's either 0 or 100) */
	onProgress?: (progress: number) => void;
}

interface IPreparerResult {
	instances: IActivatedInstances;
	markups: TMarkupMethod[];
}

interface IDemandResult {
	markups: TMarkupMethod[];
	failedIds: Set<string>;
}

export function useSchemas(
	setRequests: (requests: IPresenterRequests) => void,
	options?: IPreparerOptions
): TPrepareMethod {
	const globalContext = React.useContext(GlobalContext);
	const { playerData } = globalContext.player;

	const definedSchemas = React.useMemo<IDefinedSchemas>(() => {
		return getAllSchemas();
	}, []);

	const [fulfilled, setFulfilled] = React.useState<IDeferredDemand[]>([]);

	const fulfilledIds = React.useMemo<Set<string>>(() => {
		const fulfilledIds: Set<string> = new Set<string>();
		fulfilled.forEach(fulfillment => fulfilledIds.add(fulfillment.id));
		return fulfilledIds;
	}, [fulfilled]);

	function prepareInstances(session: IPresenterSession): Promise<IPreparerResult> {
		return new Promise<IPreparerResult>(resolve => {
			const context: ISchemaContext = {
				id: '',
				g: globalContext,
				t: globalContext.localized.t,
				f: session.filters,
				setF: (filters: IRosterFilters) => setRequests({ filters: {...session.filters, ...filters} }),
				pinnedId: session.pinnedId ?? ''
			};
			const { instances, demands } = getInstances(session, context);
			processDemands(demands, context).then(result => {
				resolve({
					instances,
					markups: result.markups
				});
			});
		});
	}

	function getInstances(
		session: IPresenterSession,
		context: ISchemaContext
	): {
		instances: IActivatedInstances,
		demands: IDeferredDemand[]
	} {
		const demands: IDeferredDemand[] = [];
		const pushDemands = (definedDemands: IDeferredDemand[]) => {
			definedDemands.forEach(demand => {
				if (demand.onDemand) demands.push(demand);
			});
		};

		// ALWAYS prepend sticky columns (i.e. Desktop/Mobile Crew Name)
		const stickyColumns: string[] = [
			'_sticky_desktop_crew',
			'_sticky_mobile_avatar',
			'_sticky_mobile_name'
		];
		const columns: IColumnInstance[] = [];
		stickyColumns.concat(session.columns).forEach(id => {
			if (definedSchemas.columns && typeof definedSchemas.columns[id] !== 'undefined') {
				const column: IColumnInstance = definedSchemas.columns[id]({...context, id});
				if (!column.playerOnly || playerData) {
					columns.push(column);
					pushDemands(column.demands ?? []);
				}
			}
			else if (id.includes('_skill')) {
				DynamicSkillsColumns({...context, id}).forEach(column => {
					columns.push(column);
				})
			}
		});

		let sortField: ISortFieldInstance = session.sortField;
		if (definedSchemas.sorts && typeof definedSchemas.sorts[session.sortField.id] !== 'undefined') {
			sortField = definedSchemas.sorts[sortField.id]({...context, id: sortField.id});
			pushDemands(sortField.demands ?? []);
		}

		const filterControls: string[] = [];
		const filters: IFilterInstance[] = [];
		Object.keys(session.filters).forEach(id => {
			if (definedSchemas.filters && typeof definedSchemas.filters[id] !== 'undefined') {
				const filter: IFilterInstance = definedSchemas.filters[id]({...context, id});
				filters.push(filter);
				pushDemands(filter.demands ?? []);
			}
		});

		filters.forEach(filter => {
			if (filter.control) filterControls.push(filter.control);
		});

		const controls: IControlInstance[] = [];
		session.controls.concat(filterControls).forEach(id => {
			if (definedSchemas.controls && typeof definedSchemas.controls[id] !== 'undefined') {
				const control: IControlInstance = definedSchemas.controls[id]({...context, id});
				controls.push(control);
			}
		});

		return {
			instances: { columns, sortField, filters, controls },
			demands
		};
	}

	function processDemands(
		demands: IDeferredDemand[],
		context: ISchemaContext
	): Promise<IDemandResult> {
		return new Promise<IDemandResult>(resolve => {
			const pendingIds: Set<string> = new Set<string>();
			const pendingDemands: IDeferredDemand[] = [];
			const promises: Promise<TMarkupMethod>[] = [];

			demands.forEach(demand => {
				if (demand?.onDemand) {
					if (!fulfilledIds.has(demand.id) && !pendingIds.has(demand.id)) {
						pendingIds.add(demand.id);
						pendingDemands.push(demand);
						promises.push(demand.onDemand({...context, id: demand.id}));
					}
				}
			});

			let markups: TMarkupMethod[] = [];
			const failedIds: Set<string> = new Set<string>();

			if (promises.length === 0) {
				resolve({ markups, failedIds });
				return;
			}

			Promise.all(promises).then(allMarkups => {
				markups = allMarkups;
			}).catch(e => {
				if (e.id) failedIds.add(e.id);
			}).finally(() => {
				const satisfied: IDeferredDemand[] = pendingDemands.filter(d => !failedIds.has(d.id));
				setFulfilled(fulfilled.concat(satisfied));
				resolve({ markups, failedIds });
				if (options?.onProgress) options.onProgress(100);
			});
			if (options?.onProgress) options.onProgress(0);
		});
	}

	return prepareInstances;
}
